"""Estandes, cotas, reservas e propostas."""
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from .. import estoque, pagamento
from ..auditoria import diferencas, registrar
from ..comum import edicao_atual, mapa, pode_ver, rotulo_estandes, um
from ..database import get_db
from ..seguranca import exigir, usuario_atual
from ..util import agora, brl, dinheiro

router = APIRouter(tags=["vendas"])


def _meios(db) -> dict[str, str]:
    return {m["codigo"]: m["nome"] for m in db.table("meios_pagamento").select("*").eq("ativo", True).execute().data}


def _num(p: dict) -> str:
    return f"{p['numero']:04d} v{p['versao']}"


# ---------------------------------------------------------------- estandes e cotas
@router.get("/estandes")
def listar_estandes(u=Depends(usuario_atual), db=Depends(get_db)):
    e = edicao_atual(db)
    rows = db.table("estandes").select("*").eq("edicao_id", e["id"]).order("codigo").execute().data
    reservas = db.table("reservas").select("*").in_("status", list(estoque.RESERVA_VIVA)).execute().data
    propostas = db.table("propostas").select("*").in_("status", list(estoque.PROPOSTA_VIVA)).execute().data
    expos = mapa(db, "expositores", [p["expositor_id"] for p in propostas] + [r.get("expositor_id") for r in reservas])
    quem: dict[str, dict] = {}
    for r in reservas:
        quem[r["estande_id"]] = {"tipo": "reserva", "id": r["id"], "desde": r["criado_em"], "expira_em": r["expira_em"],
                                 "expositor": (expos.get(r.get("expositor_id")) or {}).get("razao_social")}
    for p in propostas:
        for i in estoque.estandes_da_proposta(p):
            quem[i] = {"tipo": "proposta", "id": p["id"], "numero": _num(p), "status": p["status"], "desde": p["criado_em"],
                       "expositor": (expos.get(p["expositor_id"]) or {}).get("razao_social")}
    for r in rows:
        r["detentor"] = quem.get(r["id"])
    return {"edicao": e, "estandes": rows}


class EstandeUpd(BaseModel):
    status: str | None = None
    observacoes: str | None = None
    poligono: list | None = None


@router.patch("/estandes/{sid}")
def editar_estande(sid: str, body: EstandeUpd, u=Depends(exigir("admin")), db=Depends(get_db)):
    est = um(db, "estandes", sid, "Estande não encontrado.")
    upd = body.model_dump(exclude_none=True)
    if "status" in upd:
        if upd["status"] not in ("disponivel", "bloqueado"):
            raise HTTPException(422, "Pelo painel só dá para bloquear ou liberar. Reservado e vendido mudam pelas reservas e propostas.")
        if upd["status"] == "disponivel" and estoque.detentores(db, sid):
            raise HTTPException(409, "Este estande tem reserva ou proposta. Cancele antes de liberar.")
        if upd["status"] == "bloqueado" and est["status"] not in ("disponivel", "bloqueado"):
            raise HTTPException(409, "Só dá para bloquear estande disponível.")
    if "poligono" in upd:
        upd["poligono_definido"] = bool(upd["poligono"])
    db.table("estandes").update(upd).eq("id", sid).execute()
    registrar(db, u, "editar", "estandes", sid, f"Editou o estande {est['codigo']}", {"alteracoes": diferencas(est, {**est, **upd}, [k for k in upd if k != "poligono"])})
    return {"ok": True}


@router.get("/cotas")
def listar_cotas(u=Depends(usuario_atual), db=Depends(get_db)):
    e = edicao_atual(db)
    return db.table("cotas").select("*").eq("edicao_id", e["id"]).order("ordem").execute().data


class CotaUpd(BaseModel):
    valor: float | str | None = None
    ativa: bool | None = None
    itens: list | None = None


@router.patch("/cotas/{cid}")
def editar_cota(cid: str, body: CotaUpd, u=Depends(exigir("admin")), db=Depends(get_db)):
    c = um(db, "cotas", cid, "Cota não encontrada.")
    upd = body.model_dump(exclude_none=True)
    if "valor" in upd:
        novo = dinheiro(upd["valor"])
        if novo <= 0:
            raise HTTPException(422, "O valor da cota precisa ser maior que zero.")
        upd["valor"] = float(novo)
        if novo != dinheiro(c["valor"]):
            db.table("cotas_precos_historico").insert({"cota_id": cid, "valor_anterior": c["valor"], "valor_novo": float(novo),
                                                       "vigencia_de": c["atualizado_em"], "origem": "manual", "alterado_por": u["id"]}).execute()
    db.table("cotas").update(upd).eq("id", cid).execute()
    registrar(db, u, "editar", "cotas", cid, f"Alterou a cota {c['nome']} ({c['perfil']})" + (f": {brl(c['valor'])} → {brl(upd['valor'])}" if "valor" in upd else ""))
    return {"ok": True}


@router.get("/meios-pagamento")
def meios(u=Depends(usuario_atual), db=Depends(get_db)):
    return db.table("meios_pagamento").select("*").order("ordem").execute().data


class MeioIn(BaseModel):
    codigo: str
    nome: str


@router.post("/meios-pagamento")
def novo_meio(body: MeioIn, u=Depends(exigir("admin")), db=Depends(get_db)):
    cod = body.codigo.strip().lower().replace(" ", "_")
    if not cod.isidentifier():
        raise HTTPException(422, "Use só letras, números e _ no código.")
    db.table("meios_pagamento").upsert({"codigo": cod, "nome": body.nome.strip(), "ativo": True, "ordem": 50}).execute()
    registrar(db, u, "criar", "meios_pagamento", cod, f"Cadastrou a forma de pagamento “{body.nome.strip()}”")
    return {"ok": True}


# ---------------------------------------------------------------- reservas
class ReservaIn(BaseModel):
    estande_id: str
    expositor_id: str | None = None
    lead_id: str | None = None
    cota_id: str | None = None


def _checar_vendas(u: dict, edicao: dict):
    if edicao["vendas_bloqueadas"] and u["papel"] not in ("admin", "developer"):
        raise HTTPException(423, "As vendas desta edição ainda não foram liberadas.")


def _congelar(db, cota_id: str | None) -> dict:
    if not cota_id:
        return {}
    c = um(db, "cotas", cota_id, "Cota não encontrada.")
    return {"cota_id": c["id"], "cota": f"{c['nome']} ({c['perfil']})", "valor": float(c["valor"]), "em": agora().isoformat()}


@router.post("/reservas")
def criar_reserva(body: ReservaIn, u=Depends(exigir("corretor", "admin")), db=Depends(get_db)):
    e = edicao_atual(db)
    _checar_vendas(u, e)
    est = estoque.carregar_estandes(db, [body.estande_id], e["id"])
    estoque.travar(db, est)
    try:
        r = db.table("reservas").insert({"edicao_id": e["id"], "estande_id": body.estande_id, "expositor_id": body.expositor_id,
                                         "lead_id": body.lead_id, "corretor_id": u["id"], "expira_em": estoque.nova_expiracao(),
                                         "preco_congelado": _congelar(db, body.cota_id)}).execute().data[0]
    except Exception:  # noqa: BLE001
        estoque.desfazer_trava(db, [body.estande_id])
        raise HTTPException(503, "A conexão falhou, tente de novo.")
    registrar(db, u, "criar", "reservas", r["id"], f"Reservou o estande {est[0]['codigo']} por 72 h")
    return r


@router.get("/reservas")
def listar_reservas(u=Depends(usuario_atual), db=Depends(get_db)):
    rows = db.table("reservas").select("*").in_("status", list(estoque.RESERVA_VIVA)).order("expira_em").execute().data
    rows = [r for r in rows if pode_ver(u, r.get("corretor_id"))]
    est = mapa(db, "estandes", [r["estande_id"] for r in rows])
    ex = mapa(db, "expositores", [r.get("expositor_id") for r in rows])
    us = mapa(db, "usuarios", [r.get("corretor_id") for r in rows])
    for r in rows:
        r["estande_codigo"] = est.get(r["estande_id"], {}).get("codigo")
        r["expositor_nome"] = ex.get(r.get("expositor_id"), {}).get("razao_social")
        r["corretor_nome"] = us.get(r.get("corretor_id"), {}).get("nome")
    return rows


@router.post("/reservas/{rid}/cancelar")
def cancelar_reserva(rid: str, motivo: str = "", u=Depends(exigir("corretor", "admin")), db=Depends(get_db)):
    r = um(db, "reservas", rid, "Reserva não encontrada.")
    if not pode_ver(u, r.get("corretor_id")):
        raise HTTPException(403, "Esta reserva é de outro corretor.")
    if r["status"] not in estoque.RESERVA_VIVA:
        raise HTTPException(409, "Esta reserva já foi encerrada.")
    if r.get("proposta_id"):
        p = um(db, "propostas", r["proposta_id"])
        if p["status"] != "rascunho":
            raise HTTPException(409, f"A reserva já virou a proposta {_num(p)}. Cancele pela proposta.")
        db.table("propostas").update({"status": "cancelada", "motivo_recusa": "Reserva cancelada"}).eq("id", p["id"]).execute()
        ids = estoque.estandes_da_proposta(p)
    else:
        ids = [r["estande_id"]]
    db.table("reservas").update({"status": "cancelada", "motivo_cancelamento": motivo[:300] or None}).eq("id", rid).execute()
    for i in ids:
        estoque.liberar_se_livre(db, i)
    registrar(db, u, "cancelar", "reservas", rid, "Cancelou a reserva" + (f": {motivo}" if motivo else ""))
    return {"ok": True}


# ---------------------------------------------------------------- propostas
class PropostaIn(BaseModel):
    expositor_id: str
    cota_id: str
    estande_id: str | None = None
    estandes_adicionais: list[str] = []
    reserva_id: str | None = None
    valor_proposto: float | str
    confirmo_valor_diferente: bool = False
    forma_pagamento: dict
    dados_cadastro: dict = {}
    enviar: bool = False
    confirmacao_final: bool = False


def _valor_tabela(db, cota: dict, reserva: dict | None, adicionais: int) -> float:
    base = float(cota["valor"])
    if reserva and (reserva.get("preco_congelado") or {}).get("cota_id") == cota["id"]:
        base = float(reserva["preco_congelado"]["valor"])
    # cada estande adicional entra pelo valor da mesma cota
    return round(base * (1 + adicionais), 2)


def _preparar(db, body: PropostaIn, u: dict, e: dict, reserva: dict | None) -> dict:
    cota = um(db, "cotas", body.cota_id, "Cota não encontrada.")
    if cota["edicao_id"] != e["id"]:
        raise HTTPException(422, "Esta cota é de outra edição.")
    ex = um(db, "expositores", body.expositor_id, "Expositor não encontrado.")
    if not pode_ver(u, ex.get("corretor_id")) and ex.get("corretor_id"):
        raise HTTPException(403, "Este expositor é de outro corretor.")
    if cota["inclui_estande"] and not body.estande_id:
        raise HTTPException(422, "Escolha o estande na planta.")
    vt = _valor_tabela(db, cota, reserva, len(body.estandes_adicionais))
    pagamento.checar_valor(body.valor_proposto, vt, body.confirmo_valor_diferente)
    fp = pagamento.normalizar({**body.forma_pagamento, "valor_tabela": vt}, body.valor_proposto, set(_meios(db)))
    return {"cota": cota, "expositor": ex, "valor_tabela": vt, "fp": fp}


@router.post("/propostas")
def criar_proposta(body: PropostaIn, u=Depends(exigir("corretor", "admin")), db=Depends(get_db)):
    e = edicao_atual(db)
    _checar_vendas(u, e)
    reserva = um(db, "reservas", body.reserva_id, "Reserva não encontrada.") if body.reserva_id else None
    if reserva:
        if reserva["status"] not in estoque.RESERVA_VIVA or reserva.get("proposta_id"):
            raise HTTPException(409, "Esta reserva já foi usada ou expirou.")
        if not pode_ver(u, reserva.get("corretor_id")):
            raise HTTPException(403, "Esta reserva é de outro corretor.")
        if body.estande_id != reserva["estande_id"]:
            raise HTTPException(422, "O estande principal precisa ser o da reserva.")
    prep = _preparar(db, body, u, e, reserva)
    if body.enviar and not body.confirmacao_final:
        raise HTTPException(422, "Confirme que conferiu todos os dados antes de enviar para o financeiro.")

    # estandes a travar: adicionais sempre; o principal só se não veio de reserva
    novos = list(body.estandes_adicionais) + ([body.estande_id] if body.estande_id and not reserva else [])
    est_novos = estoque.carregar_estandes(db, novos, e["id"])
    estoque.travar(db, est_novos)
    try:
        p = db.table("propostas").insert({
            "edicao_id": e["id"], "estande_id": body.estande_id, "estandes_adicionais": body.estandes_adicionais,
            "expositor_id": body.expositor_id, "corretor_id": u["id"] if u["papel"] == "corretor" else (prep["expositor"].get("corretor_id") or u["id"]),
            "cota_id": body.cota_id, "valor_tabela": prep["valor_tabela"], "valor_proposto": float(dinheiro(body.valor_proposto)),
            "status": "aguardando_aprovacao" if body.enviar else "rascunho", "forma_pagamento": prep["fp"],
            "resumo_pagamento": pagamento.resumo(prep["fp"], _meios(db)), "dados_cadastro": body.dados_cadastro,
        }).execute().data[0]
        if reserva:
            db.table("reservas").update({"proposta_id": p["id"], "status": "em_atendimento"}).eq("id", reserva["id"]).execute()
        elif body.estande_id:
            db.table("reservas").insert({"edicao_id": e["id"], "estande_id": body.estande_id, "expositor_id": body.expositor_id,
                                         "corretor_id": u["id"], "status": "em_atendimento", "proposta_id": p["id"],
                                         "expira_em": estoque.nova_expiracao(), "preco_congelado": _congelar(db, body.cota_id)}).execute()
    except HTTPException:
        raise
    except Exception:  # noqa: BLE001
        estoque.desfazer_trava(db, [x["id"] for x in est_novos])
        raise HTTPException(503, "A conexão falhou, tente de novo.")
    todos = estoque.carregar_estandes(db, estoque.estandes_da_proposta(p), e["id"])
    registrar(db, u, "criar", "propostas", p["id"], f"Criou a proposta {_num(p)} de {prep['expositor']['razao_social']} ({rotulo_estandes(todos)}) por {brl(p['valor_proposto'])}")
    return p


def _detalhar(db, p: dict) -> dict:
    e = edicao_atual(db)
    p["estandes"] = estoque.carregar_estandes(db, estoque.estandes_da_proposta(p), e["id"]) if p.get("estande_id") else []
    p["rotulo"] = rotulo_estandes(p["estandes"])
    p["numero_exibicao"] = _num(p)
    p["expositor"] = um(db, "expositores", p["expositor_id"])
    p["cota"] = um(db, "cotas", p["cota_id"]) if p.get("cota_id") else None
    p["corretor_nome"] = (mapa(db, "usuarios", [p.get("corretor_id")]).get(p.get("corretor_id")) or {}).get("nome")
    p["parcelas"] = db.table("parcelas").select("*").eq("proposta_id", p["id"]).order("numero").execute().data
    p["documentos"] = db.table("documentos").select("*").eq("proposta_id", p["id"]).order("criado_em").execute().data
    p["versoes"] = db.table("propostas_versoes").select("*").eq("proposta_id", p["id"]).order("versao").execute().data
    p["pendencias"] = pendencias(p)
    return p


def pendencias(p: dict) -> list[str]:
    """Conferência automática para o financeiro."""
    out = []
    ex = p.get("expositor") or {}
    if not ex.get("documento"):
        out.append("Expositor sem CNPJ/CPF cadastrado")
    if not ex.get("email"):
        out.append("Expositor sem e-mail")
    if not (ex.get("endereco") or {}).get("logradouro"):
        out.append("Endereço do expositor incompleto")
    if ex.get("tipo_pessoa") == "pj" and not (ex.get("representante") or {}).get("nome"):
        out.append("Falta o representante legal da empresa")
    tipos = {d["tipo"] for d in p.get("documentos", [])}
    if ex.get("tipo_pessoa") == "pj" and not tipos & {"contrato_social", "cartao_cnpj"}:
        out.append("Falta anexar contrato social ou cartão CNPJ")
    if dinheiro(p["valor_proposto"]) != dinheiro(p["valor_tabela"]) and not p.get("desconto_motivo"):
        out.append(f"Valor diferente da tabela ({brl(p['valor_tabela'])}) sem motivo de desconto registrado")
    try:
        total = sum(dinheiro(c["valor_total"]) for c in p["forma_pagamento"]["componentes"])
        if total != dinheiro(p["valor_proposto"]):
            out.append("A forma de pagamento não fecha com o valor")
    except (KeyError, TypeError):
        out.append("Forma de pagamento não preenchida")
    return out


@router.get("/propostas")
def listar_propostas(status: str | None = None, u=Depends(usuario_atual), db=Depends(get_db)):
    q = db.table("propostas").select("*").order("numero", desc=True)
    if status:
        q = q.in_("status", status.split(","))
    rows = [p for p in q.execute().data if pode_ver(u, p.get("corretor_id"))]
    est = mapa(db, "estandes", [i for p in rows for i in estoque.estandes_da_proposta(p)])
    ex = mapa(db, "expositores", [p["expositor_id"] for p in rows])
    us = mapa(db, "usuarios", [p.get("corretor_id") for p in rows])
    for p in rows:
        p["numero_exibicao"] = _num(p)
        p["rotulo"] = rotulo_estandes([est[i] for i in estoque.estandes_da_proposta(p) if i in est])
        p["expositor_nome"] = ex.get(p["expositor_id"], {}).get("razao_social")
        p["corretor_nome"] = us.get(p.get("corretor_id"), {}).get("nome")
    return rows


@router.get("/propostas/{pid}")
def ver_proposta(pid: str, u=Depends(usuario_atual), db=Depends(get_db)):
    p = um(db, "propostas", pid, "Proposta não encontrada.")
    if not pode_ver(u, p.get("corretor_id")):
        raise HTTPException(403, "Esta proposta é de outro corretor.")
    return _detalhar(db, p)


@router.post("/propostas/{pid}/enviar")
def enviar_proposta(pid: str, u=Depends(exigir("corretor", "admin")), db=Depends(get_db)):
    p = um(db, "propostas", pid, "Proposta não encontrada.")
    if not pode_ver(u, p.get("corretor_id")):
        raise HTTPException(403, "Esta proposta é de outro corretor.")
    if p["status"] != "rascunho":
        raise HTTPException(409, "Só rascunho pode ser enviado.")
    db.table("propostas").update({"status": "aguardando_aprovacao"}).eq("id", pid).execute()
    registrar(db, u, "enviar", "propostas", pid, f"Enviou a proposta {_num(p)} para aprovação do financeiro")
    return {"ok": True}


class CorrecaoIn(BaseModel):
    motivo: str
    valor_proposto: float | str | None = None
    forma_pagamento: dict | None = None
    dados_cadastro: dict | None = None
    confirmo_valor_diferente: bool = True


@router.post("/propostas/{pid}/corrigir")
def corrigir(pid: str, body: CorrecaoIn, u=Depends(exigir("admin")), db=Depends(get_db)):
    p = um(db, "propostas", pid, "Proposta não encontrada.")
    if p["status"] in ("cancelada", "recusada"):
        raise HTTPException(409, "Proposta encerrada não pode ser corrigida.")
    if len(body.motivo.strip()) < 5:
        raise HTTPException(422, "Escreva o motivo da correção.")
    novo = {}
    vp = body.valor_proposto if body.valor_proposto is not None else p["valor_proposto"]
    if body.valor_proposto is not None:
        pagamento.checar_valor(vp, p["valor_tabela"], body.confirmo_valor_diferente)  # compara com a tabela da época
        novo["valor_proposto"] = float(dinheiro(vp))
    fp = body.forma_pagamento or p["forma_pagamento"]
    fp = pagamento.normalizar({**fp, "valor_tabela": p["valor_tabela"]}, vp, set(_meios(db)))
    novo["forma_pagamento"], novo["resumo_pagamento"] = fp, pagamento.resumo(fp, _meios(db))
    if body.dados_cadastro is not None:
        novo["dados_cadastro"] = body.dados_cadastro
    alter = diferencas(p, {**p, **novo}, list(novo))
    if not alter:
        raise HTTPException(422, "Nada mudou na correção.")
    db.table("propostas_versoes").insert({"proposta_id": pid, "versao": p["versao"], "dados": {k: v for k, v in p.items()},
                                          "alteracoes": alter, "motivo": body.motivo.strip(), "criado_por": u["id"]}).execute()
    novo["versao"] = p["versao"] + 1
    db.table("propostas").update(novo).eq("id", pid).execute()
    if p["status"] in estoque.PROPOSTA_VENDA:
        _refazer_parcelas(db, pid, fp)
    registrar(db, u, "corrigir", "propostas", pid, f"Corrigiu a proposta {p['numero']:04d} (agora v{novo['versao']}): {body.motivo.strip()}", {"alteracoes": alter})
    return {"ok": True, "versao": novo["versao"]}


class DescontoIn(BaseModel):
    valor_proposto: float | str
    motivo: str
    forma_pagamento: dict


@router.post("/propostas/{pid}/desconto")
def desconto(pid: str, body: DescontoIn, u=Depends(exigir("admin")), db=Depends(get_db)):
    p = um(db, "propostas", pid, "Proposta não encontrada.")
    if len(body.motivo.strip()) < 5:
        raise HTTPException(422, "Escreva o motivo do desconto.")
    vp = dinheiro(body.valor_proposto)
    fp = pagamento.normalizar({**body.forma_pagamento, "valor_tabela": p["valor_tabela"]}, vp, set(_meios(db)))
    db.table("propostas").update({"valor_proposto": float(vp), "desconto_valor": float(dinheiro(p["valor_tabela"]) - vp),
                                  "desconto_motivo": body.motivo.strip(), "desconto_aprovado_por": u["id"],
                                  "desconto_aprovado_em": agora().isoformat(), "forma_pagamento": fp,
                                  "resumo_pagamento": pagamento.resumo(fp, _meios(db))}).eq("id", pid).execute()
    registrar(db, u, "desconto", "propostas", pid, f"Aprovou desconto na proposta {_num(p)}: {brl(p['valor_tabela'])} → {brl(vp)} ({body.motivo.strip()})")
    return {"ok": True}


def _refazer_parcelas(db, pid: str, fp: dict):
    pagas = db.table("parcelas").select("*").eq("proposta_id", pid).eq("status", "paga").execute().data
    if pagas:
        raise HTTPException(409, "Já existem parcelas pagas. Ajuste as parcelas em aberto pelo financeiro.")
    db.table("parcelas").delete().eq("proposta_id", pid).execute()
    db.table("parcelas").insert([{**x, "proposta_id": pid} for x in pagamento.gerar_parcelas(fp)]).execute()


@router.post("/propostas/{pid}/aprovar")
def aprovar(pid: str, u=Depends(exigir("admin")), db=Depends(get_db)):
    p = um(db, "propostas", pid, "Proposta não encontrada.")
    if p["status"] not in ("aguardando_aprovacao", "rascunho"):
        raise HTTPException(409, "Esta proposta não está aguardando aprovação.")
    det = _detalhar(db, dict(p))
    if any("forma de pagamento" in x.lower() for x in det["pendencias"]):
        raise HTTPException(422, "A forma de pagamento não fecha. Corrija antes de aprovar.")
    ids = estoque.estandes_da_proposta(p)
    estoque.marcar_vendidos(db, ids)
    db.table("propostas").update({"status": "aprovada", "aprovada_por": u["id"], "aprovada_em": agora().isoformat()}).eq("id", pid).execute()
    db.table("reservas").update({"status": "confirmada"}).eq("proposta_id", pid).execute()
    _refazer_parcelas(db, pid, p["forma_pagamento"])
    registrar(db, u, "aprovar", "propostas", pid, f"Aprovou a proposta {_num(p)} de {det['expositor']['razao_social']} ({det['rotulo']})")
    return {"ok": True, "pendencias": det["pendencias"]}


class MotivoIn(BaseModel):
    motivo: str = ""


def _encerrar(db, p: dict, status: str, motivo: str):
    era_venda = p["status"] in estoque.PROPOSTA_VENDA
    db.table("propostas").update({"status": status, "motivo_recusa": motivo[:500] or None}).eq("id", p["id"]).execute()
    db.table("reservas").update({"status": "cancelada", "motivo_cancelamento": motivo[:300] or status}).eq("proposta_id", p["id"]).execute()
    db.table("parcelas").update({"status": "cancelada"}).eq("proposta_id", p["id"]).eq("status", "aberta").execute()
    ids = estoque.estandes_da_proposta(p)
    if era_venda:
        estoque.desfazer_venda(db, ids)
    else:
        for i in ids:
            estoque.liberar_se_livre(db, i)


@router.post("/propostas/{pid}/recusar")
def recusar(pid: str, body: MotivoIn, u=Depends(exigir("admin")), db=Depends(get_db)):
    p = um(db, "propostas", pid, "Proposta não encontrada.")
    if p["status"] not in ("aguardando_aprovacao", "rascunho"):
        raise HTTPException(409, "Só dá para recusar proposta aguardando aprovação.")
    if len(body.motivo.strip()) < 5:
        raise HTTPException(422, "Explique o motivo da recusa para o corretor.")
    _encerrar(db, p, "recusada", body.motivo)
    registrar(db, u, "recusar", "propostas", pid, f"Recusou a proposta {_num(p)}: {body.motivo.strip()}")
    return {"ok": True}


@router.post("/propostas/{pid}/cancelar")
def cancelar(pid: str, body: MotivoIn, u=Depends(exigir("corretor", "admin")), db=Depends(get_db)):
    p = um(db, "propostas", pid, "Proposta não encontrada.")
    if u["papel"] == "corretor" and (p.get("corretor_id") != u["id"] or p["status"] != "rascunho"):
        raise HTTPException(403, "O corretor só cancela o próprio rascunho. Peça ao financeiro.")
    if p["status"] in ("cancelada", "recusada"):
        raise HTTPException(409, "Esta proposta já está encerrada.")
    if p["status"] in estoque.PROPOSTA_VENDA and db.table("parcelas").select("*").eq("proposta_id", pid).eq("status", "paga").execute().data:
        raise HTTPException(409, "Há parcelas pagas. Estorne no financeiro antes de cancelar a venda.")
    _encerrar(db, p, "cancelada", body.motivo)
    registrar(db, u, "cancelar", "propostas", pid, f"Cancelou a proposta {_num(p)}" + (f": {body.motivo.strip()}" if body.motivo.strip() else ""))
    return {"ok": True}


@router.post("/propostas/{pid}/aceite")
def marcar_aceite(pid: str, u=Depends(exigir("admin")), db=Depends(get_db)):
    """Contrato assinado: proposta vira 'aceita' e ganha número de contrato."""
    p = um(db, "propostas", pid, "Proposta não encontrada.")
    if p["status"] not in ("aprovada", "enviada"):
        raise HTTPException(409, "Aprove a proposta antes de registrar o contrato.")
    num = db.rpc("atribuir_numero_contrato", {"p_proposta": pid}).execute().data
    db.table("propostas").update({"status": "aceita"}).eq("id", pid).execute()
    registrar(db, u, "contrato", "propostas", pid, f"Registrou o contrato nº {num} da proposta {_num(p)}")
    return {"ok": True, "numero_contrato": num}


@router.get("/propostas/{pid}/historico")
def historico(pid: str, u=Depends(usuario_atual), db=Depends(get_db)):
    p = um(db, "propostas", pid, "Proposta não encontrada.")
    if not pode_ver(u, p.get("corretor_id")):
        raise HTTPException(403, "Esta proposta é de outro corretor.")
    return db.table("logs_auditoria").select("*").eq("entidade", "propostas").eq("entidade_id", pid).order("criado_em").execute().data



# ---------------------------------------------------------------- venda express (dia do lançamento)
class VendaExpressIn(BaseModel):
    expositor_id: str | None = None
    expositor: dict = {}
    cota_id: str
    estandes: list[str] = []
    valor_proposto: float | str
    motivo_desconto: str = ""
    forma_pagamento: dict


@router.post("/venda-express")
def venda_express(body: VendaExpressIn, u=Depends(exigir("admin")), db=Depends(get_db)):
    """Num passo só: cadastra (ou reaproveita) o expositor, cria a proposta, aprova, marca os estandes como vendidos e gera o contrato."""
    from .cadastros import ExpositorIn, _validar_expositor, criar_expositor
    from .financeiro import gerar_contrato

    if body.expositor_id:
        ex = um(db, "expositores", body.expositor_id, "Expositor não encontrado.")
    else:
        dados = ExpositorIn(**{**body.expositor, "origem": body.expositor.get("origem") or "Venda express"})
        d = _validar_expositor(dados)
        dup = db.table("expositores").select("*").eq("documento", d["documento"]).limit(1).execute().data if d["documento"] else []
        if dup:  # já cadastrado: atualiza com o que veio preenchido
            novos = {k: v for k, v in d.items() if v not in ("", {}, None)}
            ex = db.table("expositores").update(novos).eq("id", dup[0]["id"]).execute().data[0]
        else:
            ex = criar_expositor(dados, u, db)

    cota = um(db, "cotas", body.cota_id, "Cota não encontrada.")
    if cota["inclui_estande"] and not body.estandes:
        raise HTTPException(422, "Escolha pelo menos um estande na planta.")
    valor = dinheiro(body.valor_proposto)
    tabela = dinheiro(_valor_tabela(db, cota, None, max(len(body.estandes) - 1, 0)))
    if valor != tabela and len(body.motivo_desconto.strip()) < 5:
        raise HTTPException(422, "O valor está diferente da tabela: escreva o motivo da condição especial.")

    p = criar_proposta(PropostaIn(
        expositor_id=ex["id"], cota_id=body.cota_id, estande_id=(body.estandes[0] if body.estandes else None),
        estandes_adicionais=body.estandes[1:], valor_proposto=float(valor), confirmo_valor_diferente=True,
        forma_pagamento=body.forma_pagamento, enviar=True, confirmacao_final=True), u, db)
    if valor != tabela:
        db.table("propostas").update({"desconto_valor": float(tabela - valor), "desconto_motivo": body.motivo_desconto.strip()[:300],
                                      "desconto_aprovado_por": u["id"], "desconto_aprovado_em": agora().isoformat()}).eq("id", p["id"]).execute()
    aprovar(p["id"], u, db)
    numero = None
    try:
        gerar_contrato(p["id"], u, db)
        numero = (um(db, "propostas", p["id"]) or {}).get("numero_contrato")
    except HTTPException:
        pass  # a venda fica registrada; o contrato pode ser gerado pela proposta
    registrar(db, u, "criar", "propostas", p["id"], f"Venda express: proposta {_num(p)} de {ex['razao_social']} aprovada na hora")
    return {"ok": True, "proposta_id": p["id"], "numero": _num(p), "numero_contrato": numero, "contrato": numero is not None}
