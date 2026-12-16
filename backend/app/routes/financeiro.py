"""Financeiro: parcelas a receber, baixas, visão geral, logs, documentos e portal do expositor."""
import secrets
from datetime import date

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.responses import Response
from pydantic import BaseModel

from .. import estoque
from ..auditoria import registrar
from ..comum import edicao_atual, mapa, pode_ver, rotulo_estandes, um
from ..config import config
from ..database import get_db
from ..pdf import pdf_contrato, pdf_proposta, pdf_recibo
from ..seguranca import exigir, expositor_atual, usuario_atual
from ..util import brl, data_br, dinheiro, hoje

router = APIRouter(tags=["financeiro"])


def _enriquecer_parcelas(db, rows: list[dict]) -> list[dict]:
    props = mapa(db, "propostas", [r["proposta_id"] for r in rows])
    ex = mapa(db, "expositores", [p["expositor_id"] for p in props.values()])
    h = hoje().isoformat()
    for r in rows:
        p = props.get(r["proposta_id"], {})
        r["proposta_numero"] = f"{p.get('numero', 0):04d} v{p.get('versao', 1)}"
        r["expositor_nome"] = ex.get(p.get("expositor_id"), {}).get("razao_social")
        r["corretor_id"] = p.get("corretor_id")
        r["situacao"] = "paga" if r["status"] == "paga" else "cancelada" if r["status"] == "cancelada" else ("vencida" if r["vencimento"] < h else "a_vencer")
    return rows


@router.get("/parcelas")
def listar_parcelas(situacao: str | None = None, u=Depends(usuario_atual), db=Depends(get_db)):
    rows = _enriquecer_parcelas(db, db.table("parcelas").select("*").order("vencimento").execute().data)
    rows = [r for r in rows if pode_ver(u, r.get("corretor_id"))]
    if situacao:
        rows = [r for r in rows if r["situacao"] in situacao.split(",")]
    return rows


class BaixaIn(BaseModel):
    pago_em: str
    valor_pago: float | str
    observacao: str = ""


@router.post("/parcelas/{pid}/baixar")
def baixar(pid: str, body: BaixaIn, u=Depends(exigir("admin")), db=Depends(get_db)):
    p = um(db, "parcelas", pid, "Parcela não encontrada.")
    if p["status"] != "aberta":
        raise HTTPException(409, "Esta parcela não está em aberto.")
    try:
        d = date.fromisoformat(body.pago_em[:10])
    except ValueError:
        raise HTTPException(422, "Data de pagamento inválida.")
    if d > hoje():
        raise HTTPException(422, "A data de pagamento não pode ser no futuro.")
    v = dinheiro(body.valor_pago)
    if v <= 0:
        raise HTTPException(422, "Informe o valor recebido.")
    db.table("parcelas").update({"status": "paga", "pago_em": d.isoformat(), "valor_pago": float(v), "baixado_por": u["id"],
                                 "observacao": body.observacao.strip() or None}).eq("id", pid).execute()
    aviso = None if v == dinheiro(p["valor"]) else f"Recebido {brl(v)} numa parcela de {brl(p['valor'])}."
    registrar(db, u, "baixar", "parcelas", pid, f"Deu baixa em “{p['descricao']}” ({brl(v)} em {data_br(d)})")
    return {"ok": True, "aviso": aviso}


@router.post("/parcelas/{pid}/estornar")
def estornar(pid: str, motivo: str = "", u=Depends(exigir("admin")), db=Depends(get_db)):
    p = um(db, "parcelas", pid, "Parcela não encontrada.")
    if p["status"] != "paga":
        raise HTTPException(409, "Só dá para estornar parcela paga.")
    db.table("parcelas").update({"status": "aberta", "pago_em": None, "valor_pago": None, "baixado_por": None}).eq("id", pid).execute()
    registrar(db, u, "estornar", "parcelas", pid, f"Estornou a baixa de “{p['descricao']}”" + (f": {motivo}" if motivo else ""))
    return {"ok": True}


class ParcelaUpd(BaseModel):
    vencimento: str | None = None
    meio: str | None = None
    valor: float | str | None = None


@router.patch("/parcelas/{pid}")
def editar_parcela(pid: str, body: ParcelaUpd, u=Depends(exigir("admin")), db=Depends(get_db)):
    p = um(db, "parcelas", pid, "Parcela não encontrada.")
    if p["status"] != "aberta":
        raise HTTPException(409, "Só parcela em aberto pode ser alterada.")
    upd = body.model_dump(exclude_none=True)
    if "valor" in upd:
        upd["valor"] = float(dinheiro(upd["valor"]))
    db.table("parcelas").update(upd).eq("id", pid).execute()
    registrar(db, u, "editar", "parcelas", pid, f"Alterou a parcela “{p['descricao']}”", {"antes": {k: p.get(k) for k in upd}, "depois": upd})
    return {"ok": True}


# ---------------------------------------------------------------- visão geral
@router.get("/visao-geral")
def visao_geral(u=Depends(usuario_atual), db=Depends(get_db)):
    e = edicao_atual(db)
    est = db.table("estandes").select("*").eq("edicao_id", e["id"]).execute().data
    props = db.table("propostas").select("*").eq("edicao_id", e["id"]).execute().data
    if u["papel"] == "corretor":
        props_vis = [p for p in props if p.get("corretor_id") == u["id"]]
    else:
        props_vis = props
    vendas = [p for p in props_vis if p["status"] in estoque.PROPOSTA_VENDA]
    ids_vendas = [p["id"] for p in vendas]
    parcelas = db.table("parcelas").select("*").in_("proposta_id", ids_vendas).execute().data if ids_vendas else []
    h = hoje().isoformat()
    abertas = [x for x in parcelas if x["status"] == "aberta"]
    leads = db.table("leads").select("*").execute().data
    reservas = db.table("reservas").select("*").in_("status", ["pendente", "em_atendimento"]).execute().data
    cont = {s: sum(1 for x in est if x["status"] == s) for s in ("disponivel", "reservado", "vendido", "bloqueado")}
    por_cota: dict[str, dict] = {}
    cotas = mapa(db, "cotas", [p.get("cota_id") for p in vendas])
    for p in vendas:
        c = cotas.get(p.get("cota_id"), {})
        k = f"{c.get('nome', '—')} · {'Instituição' if c.get('perfil') == 'instituicao' else 'Expositor'}"
        por_cota.setdefault(k, {"qtd": 0, "valor": 0.0})
        por_cota[k]["qtd"] += 1
        por_cota[k]["valor"] += float(p["valor_proposto"])
    return {
        "edicao": {"nome": e["nome"], "data_inicio": e["data_inicio"]},
        "estandes": {"total": len(est), **cont},
        "vendido_total": sum(float(p["valor_proposto"]) for p in vendas),
        "recebido": sum(float(x["valor_pago"] or 0) for x in parcelas if x["status"] == "paga"),
        "a_receber": sum(float(x["valor"]) for x in abertas),
        "vencido": sum(float(x["valor"]) for x in abertas if x["vencimento"] < h),
        "propostas": {s: sum(1 for p in props_vis if p["status"] == s) for s in ("rascunho", "aguardando_aprovacao", "aprovada", "aceita")},
        "leads_novos": sum(1 for x in leads if x["status"] == "novo" and (u["papel"] != "corretor" or x.get("corretor_id") in (None, u["id"]))),
        "reservas_ativas": len([r for r in reservas if pode_ver(u, r.get("corretor_id"))]),
        "por_cota": [{"cota": k, **v} for k, v in sorted(por_cota.items())],
        "proximos_vencimentos": sorted([x for x in abertas if x["vencimento"] >= h], key=lambda x: x["vencimento"])[:8],
    }


@router.get("/logs")
def logs(entidade: str | None = None, busca: str | None = None, limite: int = 300, u=Depends(exigir("admin")), db=Depends(get_db)):
    q = db.table("logs_auditoria").select("*").order("criado_em", desc=True).limit(min(limite, 1000))
    if entidade:
        q = q.eq("entidade", entidade)
    rows = q.execute().data
    if busca:
        b = busca.lower()
        rows = [r for r in rows if b in (r["descricao"] or "").lower() or b in (r["ator_nome"] or "").lower()]
    return rows


@router.post("/manutencao/expirar-reservas")
def expirar(u=Depends(exigir("admin")), db=Depends(get_db)):
    return {"expiradas": estoque.expirar_reservas(db)}


@router.get("/manutencao/conferencia")
def conferir(u=Depends(exigir("admin")), db=Depends(get_db)):
    return {"problemas": estoque.conferencia(db, edicao_atual(db)["id"])}


# ---------------------------------------------------------------- documentos (Storage privado)
TIPOS_DOC = {"contrato_social", "cartao_cnpj", "rg", "cpf", "comprovante_endereco", "procuracao", "comprovante_pagamento", "contrato_assinado", "logo", "outro"}
MAX_MB = 15


@router.post("/propostas/{pid}/documentos")
async def anexar(pid: str, tipo: str = Form(...), arquivo: UploadFile = File(...), u=Depends(exigir("corretor", "admin")), db=Depends(get_db)):
    p = um(db, "propostas", pid, "Proposta não encontrada.")
    if not pode_ver(u, p.get("corretor_id")):
        raise HTTPException(403, "Esta proposta é de outro corretor.")
    if tipo not in TIPOS_DOC:
        raise HTTPException(422, "Tipo de documento inválido.")
    if tipo == "comprovante_pagamento" and p["status"] not in estoque.PROPOSTA_VENDA:
        raise HTTPException(409, "Comprovante de pagamento só depois da proposta aprovada.")
    conteudo = await arquivo.read()
    if len(conteudo) > MAX_MB * 1024 * 1024:
        raise HTTPException(413, f"Arquivo maior que {MAX_MB} MB. Envie uma versão menor.")
    nome = (arquivo.filename or "arquivo").replace("/", "_")[-120:]
    caminho = f"propostas/{pid}/{secrets.token_hex(6)}-{nome}"
    db.storage.from_(config.bucket).upload(caminho, conteudo, {"content-type": arquivo.content_type or "application/octet-stream"})
    d = db.table("documentos").insert({"proposta_id": pid, "expositor_id": p["expositor_id"], "tipo": tipo, "nome_arquivo": nome,
                                       "caminho": caminho, "tamanho_bytes": len(conteudo), "enviado_por": u["nome"]}).execute().data[0]
    registrar(db, u, "anexar", "propostas", pid, f"Anexou {tipo.replace('_', ' ')} ({nome})")
    return d


@router.get("/documentos/{did}/link")
def link_documento(did: str, u=Depends(usuario_atual), db=Depends(get_db)):
    d = um(db, "documentos", did, "Documento não encontrado.")
    if d.get("proposta_id"):
        p = um(db, "propostas", d["proposta_id"])
        if not pode_ver(u, p.get("corretor_id")):
            raise HTTPException(403, "Documento de outro corretor.")
    r = db.storage.from_(config.bucket).create_signed_url(d["caminho"], 600)
    return {"url": r.get("signedURL") or r.get("signedUrl")}


# ---------------------------------------------------------------- PDF da proposta
@router.get("/propostas/{pid}/pdf")
def baixar_pdf(pid: str, u=Depends(usuario_atual), db=Depends(get_db)):
    from .vendas import ver_proposta
    p = ver_proposta(pid, u, db)
    nomes = {m["codigo"]: m["nome"] for m in db.table("meios_pagamento").select("*").execute().data}
    pdf = pdf_proposta(p, edicao_atual(db), nomes)
    return Response(pdf, media_type="application/pdf", headers={"Content-Disposition": f'inline; filename="proposta-{p["numero"]:04d}-v{p["versao"]}.pdf"'})


# ---------------------------------------------------------------- portal do expositor
@router.get("/portal/minhas")
def portal(a=Depends(expositor_atual), db=Depends(get_db)):
    ex = um(db, "expositores", a["expositor_id"])
    props = [p for p in db.table("propostas").select("*").eq("expositor_id", ex["id"]).order("numero", desc=True).execute().data
             if p["status"] in estoque.PROPOSTA_VENDA]
    est = mapa(db, "estandes", [i for p in props for i in estoque.estandes_da_proposta(p)])
    saida = []
    for p in props:
        parc = db.table("parcelas").select("*").eq("proposta_id", p["id"]).order("numero").execute().data
        saida.append({"id": p["id"], "numero": f"{p['numero']:04d}", "estandes": rotulo_estandes([est[i] for i in estoque.estandes_da_proposta(p) if i in est]),
                      "valor": float(p["valor_proposto"]), "resumo": p["resumo_pagamento"], "status": p["status"], "numero_contrato": p.get("numero_contrato"),
                      "parcelas": [{"id": x["id"], "descricao": x["descricao"], "valor": float(x["valor"]), "vencimento": x["vencimento"], "status": x["status"]} for x in parc]})
    return {"expositor": {"razao_social": ex["razao_social"], "documento": ex.get("documento")}, "senha_customizada": a["senha_customizada"], "contratacoes": saida}


# ---------------------------------------------------------------- contrato e recibo
@router.post("/propostas/{pid}/contrato")
def gerar_contrato(pid: str, u=Depends(exigir("admin")), db=Depends(get_db)):
    """Gera o contrato em PDF. A 1ª emissão recebe o próximo número da edição; reemitir mantém o número e cria nova versão."""
    from .vendas import ver_proposta
    p = ver_proposta(pid, u, db)
    if p["status"] not in estoque.PROPOSTA_VENDA:
        raise HTTPException(409, "Aprove a proposta antes de gerar o contrato.")
    if any("forma de pagamento" in x.lower() for x in p["pendencias"]):
        raise HTTPException(422, "A forma de pagamento não fecha com o valor. Corrija antes de gerar o contrato.")
    numero = db.rpc("atribuir_numero_contrato", {"p_proposta": pid}).execute().data
    versao = len(db.table("contratos_emissoes").select("*").eq("proposta_id", pid).execute().data) + 1
    nomes = {m["codigo"]: m["nome"] for m in db.table("meios_pagamento").select("*").execute().data}
    pdf = pdf_contrato(p, edicao_atual(db), nomes, p["parcelas"], numero, versao)
    caminho = f"contratos/{pid}/contrato-{numero}-v{versao}.pdf"
    try:
        db.storage.from_(config.bucket).upload(caminho, pdf, {"content-type": "application/pdf"})
    except Exception:  # noqa: BLE001
        caminho = ""
    db.table("contratos_emissoes").insert({"proposta_id": pid, "numero": numero, "versao": versao, "caminho_pdf": caminho or "-", "emitido_por": u["id"]}).execute()
    registrar(db, u, "contrato", "propostas", pid, f"Gerou o contrato nº {numero} (versão {versao}) da proposta {p['numero_exibicao']}")
    return Response(pdf, media_type="application/pdf", headers={"Content-Disposition": f'inline; filename="contrato-{numero}-v{versao}.pdf"'})


@router.get("/propostas/{pid}/contrato/ultimo")
def contrato_ultimo(pid: str, u=Depends(exigir("admin")), db=Depends(get_db)):
    """Reimprime a última versão emitida, sem gerar número nem versão nova."""
    from .vendas import ver_proposta
    em = db.table("contratos_emissoes").select("*").eq("proposta_id", pid).execute().data
    if not em:
        raise HTTPException(404, "O contrato ainda não foi emitido.")
    ult = max(em, key=lambda e: e["versao"])
    p = ver_proposta(pid, u, db)
    nomes = {m["codigo"]: m["nome"] for m in db.table("meios_pagamento").select("*").execute().data}
    pdf = pdf_contrato(p, edicao_atual(db), nomes, p["parcelas"], ult["numero"], ult["versao"])
    return Response(pdf, media_type="application/pdf", headers={"Content-Disposition": f'inline; filename="contrato-{ult["numero"]}.pdf"'})


@router.get("/parcelas/{pid}/recibo")
def recibo(pid: str, u=Depends(exigir("admin")), db=Depends(get_db)):
    parc = um(db, "parcelas", pid, "Parcela não encontrada.")
    if parc["status"] != "paga":
        raise HTTPException(409, "Só dá para emitir recibo de parcela paga.")
    from .vendas import ver_proposta
    p = ver_proposta(parc["proposta_id"], u, db)
    nomes = {m["codigo"]: m["nome"] for m in db.table("meios_pagamento").select("*").execute().data}
    pdf = pdf_recibo(parc, p, edicao_atual(db), nomes)
    registrar(db, u, "recibo", "parcelas", pid, f"Emitiu recibo de “{parc['descricao']}” da proposta {p['numero_exibicao']}")
    return Response(pdf, media_type="application/pdf", headers={"Content-Disposition": f'inline; filename="recibo-{p["numero"]:04d}-{parc["numero"]}.pdf"'})


# ---------------------------------------------------------------- documentos no portal do expositor
_LEITOR = {"id": None, "papel": "admin"}


def _proposta_do_expositor(pid: str, a: dict, db) -> dict:
    p = um(db, "propostas", pid, "Contratação não encontrada.")
    if p["expositor_id"] != a["expositor_id"] or p["status"] not in estoque.PROPOSTA_VENDA:
        raise HTTPException(404, "Contratação não encontrada.")
    return p


@router.get("/portal/propostas/{pid}/contrato")
def portal_contrato(pid: str, a=Depends(expositor_atual), db=Depends(get_db)):
    """O expositor baixa a última versão emitida do contrato (não gera número novo nem nova versão)."""
    p = _proposta_do_expositor(pid, a, db)
    em = db.table("contratos_emissoes").select("*").eq("proposta_id", pid).execute().data
    if not em:
        raise HTTPException(404, "O contrato ainda não foi emitido.")
    ult = max(em, key=lambda e: e["versao"])
    from .vendas import ver_proposta
    det = ver_proposta(pid, _LEITOR, db)
    nomes = {m["codigo"]: m["nome"] for m in db.table("meios_pagamento").select("*").execute().data}
    pdf = pdf_contrato(det, edicao_atual(db), nomes, det["parcelas"], ult["numero"], ult["versao"])
    return Response(pdf, media_type="application/pdf", headers={"Content-Disposition": f'inline; filename="contrato-{ult["numero"]}.pdf"'})


@router.get("/portal/parcelas/{parc_id}/recibo")
def portal_recibo(parc_id: str, a=Depends(expositor_atual), db=Depends(get_db)):
    parc = um(db, "parcelas", parc_id, "Parcela não encontrada.")
    _proposta_do_expositor(parc["proposta_id"], a, db)
    if parc["status"] != "paga":
        raise HTTPException(409, "O recibo sai depois que o pagamento é confirmado.")
    from .vendas import ver_proposta
    det = ver_proposta(parc["proposta_id"], _LEITOR, db)
    nomes = {m["codigo"]: m["nome"] for m in db.table("meios_pagamento").select("*").execute().data}
    return Response(pdf_recibo(parc, det, edicao_atual(db), nomes), media_type="application/pdf", headers={"Content-Disposition": 'inline; filename="recibo.pdf"'})
