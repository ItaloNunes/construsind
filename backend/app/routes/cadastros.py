"""Usuários do painel, leads (CRM) e expositores."""
import secrets

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from ..auditoria import diferencas, registrar
from ..comum import mapa, pode_ver, so_leitura, um
from ..database import get_db
from ..seguranca import exigir, gerar_hash, usuario_atual
from ..util import cnpj_valido, cpf_valido, digitos, email_valido, nome_titulo, telefone_valido

router = APIRouter(tags=["cadastros"])
PAPEIS_API = ("corretor", "admin", "sinduscon")


def _usuario_publico(u: dict) -> dict:
    campos = ("id", "nome", "usuario", "papel", "ativo", "telefone", "email", "cpf_cnpj", "pix", "banco", "agencia", "conta",
              "senha_customizada", "ultimo_acesso_em", "criado_em")
    return {k: u.get(k) for k in campos}


# ---------------------------------------------------------------- usuários
class UsuarioIn(BaseModel):
    nome: str
    usuario: str
    papel: str = "corretor"
    telefone: str = ""
    email: str = ""
    senha_inicial: str = ""   # opcional: senão a senha inicial é o telefone


@router.get("/usuarios")
def listar_usuarios(u=Depends(exigir("admin")), db=Depends(get_db)):
    return [_usuario_publico(x) for x in db.table("usuarios").select("*").order("nome").execute().data]


def _criar_usuario(db, body: UsuarioIn, ator: dict) -> dict:
    if body.papel not in PAPEIS_API:
        raise HTTPException(422, "Papel inválido. Use corretor, admin ou sinduscon.")
    senha = body.senha_inicial.strip()
    if senha and len(senha) < 8:
        raise HTTPException(422, "A senha inicial precisa ter pelo menos 8 caracteres.")
    if body.telefone.strip() and not telefone_valido(body.telefone):
        raise HTTPException(422, f"Telefone de {body.nome} inválido: informe com DDD.")
    if not senha and not body.telefone.strip():
        raise HTTPException(422, f"Informe o celular de {body.nome} (vira a senha inicial) ou defina uma senha inicial.")
    login = body.usuario.strip().lower()
    if len(login) < 3 or " " in login:
        raise HTTPException(422, "O usuário de login precisa ter 3 letras ou mais e nenhum espaço.")
    if db.table("usuarios").select("*").eq("usuario", login).limit(1).execute().data:
        raise HTTPException(409, f"Já existe alguém com o usuário “{login}”.")
    novo = db.table("usuarios").insert({
        "nome": nome_titulo(body.nome), "usuario": login, "papel": body.papel, "telefone": body.telefone.strip() or None,
        "email": body.email.strip().lower() or None, "senha_hash": gerar_hash(senha or digitos(body.telefone)), "senha_customizada": False,
    }).execute().data[0]
    registrar(db, ator, "criar", "usuarios", novo["id"], f"Criou o acesso de {novo['nome']} ({novo['papel']})")
    return novo


@router.post("/usuarios")
def criar_usuario(body: UsuarioIn, u=Depends(exigir("admin")), db=Depends(get_db)):
    return _usuario_publico(_criar_usuario(db, body, u))


@router.post("/usuarios/importar")
def importar_usuarios(lista: list[UsuarioIn], u=Depends(exigir("admin")), db=Depends(get_db)):
    criados, erros = [], []
    for item in lista:
        try:
            criados.append(_criar_usuario(db, item, u)["nome"])
        except HTTPException as e:
            erros.append({"nome": item.nome, "erro": e.detail})
    return {"criados": criados, "erros": erros}


class UsuarioUpd(BaseModel):
    nome: str | None = None
    papel: str | None = None
    telefone: str | None = None
    email: str | None = None
    ativo: bool | None = None


@router.patch("/usuarios/{uid}")
def editar_usuario(uid: str, body: UsuarioUpd, u=Depends(exigir("admin")), db=Depends(get_db)):
    alvo = um(db, "usuarios", uid, "Usuário não encontrado.")
    upd = body.model_dump(exclude_none=True)
    if "papel" in upd and upd["papel"] not in PAPEIS_API:
        raise HTTPException(422, "Papel inválido.")
    if alvo["papel"] == "developer" and "papel" in upd:
        raise HTTPException(403, "O papel developer só muda direto no banco.")
    if uid == u["id"] and upd.get("ativo") is False:
        raise HTTPException(422, "Você não pode desativar o próprio acesso.")
    db.table("usuarios").update(upd).eq("id", uid).execute()
    registrar(db, u, "editar", "usuarios", uid, f"Editou o acesso de {alvo['nome']}", {"alteracoes": diferencas(alvo, {**alvo, **upd}, list(upd))})
    return {"ok": True}


@router.post("/usuarios/{uid}/redefinir-senha")
def redefinir_senha(uid: str, u=Depends(exigir("admin")), db=Depends(get_db)):
    alvo = um(db, "usuarios", uid, "Usuário não encontrado.")
    if not alvo.get("telefone"):
        raise HTTPException(422, "Cadastre o telefone antes: a senha volta a ser o telefone.")
    db.table("usuarios").update({"senha_hash": gerar_hash(digitos(alvo["telefone"])), "senha_customizada": False,
                                 "tentativas_falhas": 0, "bloqueado_ate": None}).eq("id", uid).execute()
    registrar(db, u, "editar", "usuarios", uid, f"Redefiniu a senha de {alvo['nome']} para o telefone")
    return {"ok": True, "mensagem": f"A senha de {alvo['nome']} voltou a ser o telefone (só números). Ele vai trocar no próximo acesso."}


# ---------------------------------------------------------------- leads
def _mascarar(t: str) -> str:
    d = "".join(c for c in (t or "") if c.isdigit())
    return f"({d[:2]}) •••••-{d[-2:]}" if len(d) >= 6 else ""


def _mascarar_email(e: str) -> str:
    if "@" not in (e or ""):
        return ""
    nome, dom = e.split("@", 1)
    return f"{nome[:1]}•••@{dom}"


@router.get("/leads")
def listar_leads(status: str | None = None, u=Depends(usuario_atual), db=Depends(get_db)):
    q = db.table("leads").select("*").order("criado_em", desc=True)
    if status:
        q = q.eq("status", status)
    rows = q.execute().data
    if u["papel"] == "corretor":
        rows = [r for r in rows if r.get("corretor_id") in (None, u["id"])]
        for r in rows:  # LGPD (minimização): contato livre aparece mascarado até o corretor assumir
            if not r.get("corretor_id"):
                r["telefone"] = _mascarar(r.get("telefone", ""))
                r["email"] = _mascarar_email(r.get("email", ""))
                r["mascarado"] = True
    nomes = {k: v["nome"] for k, v in mapa(db, "usuarios", [r.get("corretor_id") for r in rows]).items()}
    for r in rows:
        r["corretor_nome"] = nomes.get(r.get("corretor_id"))
    return rows


class LeadUpd(BaseModel):
    status: str | None = None
    corretor_id: str | None = None
    whatsapp_conversou: bool | None = None


@router.post("/leads/{lid}/assumir")
def assumir_lead(lid: str, u=Depends(exigir("corretor", "admin")), db=Depends(get_db)):
    lead = um(db, "leads", lid, "Contato não encontrado.")
    if lead.get("corretor_id") and lead["corretor_id"] != u["id"] and u["papel"] == "corretor":
        raise HTTPException(409, "Outro corretor já está atendendo este contato.")
    db.table("leads").update({"corretor_id": u["id"], "status": "em_contato" if lead["status"] == "novo" else lead["status"]}).eq("id", lid).execute()
    registrar(db, u, "editar", "leads", lid, f"{u['nome']} assumiu o contato de {lead['empresa']}")
    return {"ok": True}


ANONIMO = {"nome": "Dados apagados (LGPD)", "empresa": "Dados apagados (LGPD)", "telefone": "", "email": "", "mensagem": "",
           "ip_hash": None, "user_agent": ""}


def _apagar_lead(db, lid: str):
    db.table("leads").update(ANONIMO).eq("id", lid).execute()
    try:  # o histórico também citava nome e empresa
        db.table("logs_auditoria").update({"descricao": "Contato do site (dados pessoais apagados - LGPD)", "detalhes": {}}) \
            .eq("entidade", "leads").eq("entidade_id", lid).execute()
    except Exception:
        pass


@router.post("/leads/{lid}/anonimizar")
def anonimizar_lead(lid: str, u=Depends(exigir("admin")), db=Depends(get_db)):
    """Pedido do titular (LGPD art. 18): apaga os dados pessoais do contato e mantém só o registro sem identificação."""
    lead = um(db, "leads", lid, "Contato não encontrado.")
    _apagar_lead(db, lid)
    registrar(db, u, "editar", "leads", lid, f"Apagou os dados pessoais do contato {lead['protocolo']} (LGPD)")
    return {"ok": True}


@router.post("/leads/anonimizar-antigos")
def anonimizar_antigos(u=Depends(exigir("admin")), db=Depends(get_db)):
    """Política de retenção: contatos que não viraram expositor são apagados 12 meses depois de chegarem."""
    from datetime import datetime, timedelta, timezone
    limite = (datetime.now(timezone.utc) - timedelta(days=365)).isoformat()
    rows = db.table("leads").select("id,status,nome").lt("criado_em", limite).execute().data
    alvo = [r["id"] for r in rows if r["status"] != "convertido" and r["nome"] != ANONIMO["nome"]]
    for lid in alvo:
        _apagar_lead(db, lid)
    if alvo:
        registrar(db, u, "editar", "leads", None, f"Apagou os dados de {len(alvo)} contato(s) com mais de 12 meses (LGPD)")
    return {"ok": True, "quantidade": len(alvo)}


@router.patch("/leads/{lid}")
def editar_lead(lid: str, body: LeadUpd, u=Depends(usuario_atual), db=Depends(get_db)):
    so_leitura(u)
    lead = um(db, "leads", lid, "Contato não encontrado.")
    if u["papel"] == "corretor" and lead.get("corretor_id") != u["id"]:
        raise HTTPException(403, "Assuma o contato antes de mudar.")
    upd = body.model_dump(exclude_none=True)
    if "status" in upd and upd["status"] not in ("novo", "em_contato", "convertido", "descartado"):
        raise HTTPException(422, "Situação inválida.")
    if "corretor_id" in upd and u["papel"] == "corretor":
        raise HTTPException(403, "Só o admin redistribui contatos.")
    if "whatsapp_conversou" in upd and upd["whatsapp_conversou"] and lead.get("status") == "novo" and "status" not in upd:
        upd["status"] = "em_contato"   # falou no WhatsApp: já está em contato
    db.table("leads").update(upd).eq("id", lid).execute()
    registrar(db, u, "editar", "leads", lid, f"Atualizou o contato de {lead['empresa']}", {"alteracoes": diferencas(lead, {**lead, **upd}, list(upd))})
    return {"ok": True}


# ---------------------------------------------------------------- expositores
class ExpositorIn(BaseModel):
    tipo: str = "expositor"
    tipo_pessoa: str = "pj"
    razao_social: str
    nome_fantasia: str = ""
    documento: str = ""
    segmento: str = ""
    contato_nome: str = ""
    contato_cargo: str = ""
    telefone: str = ""
    email: str = ""
    endereco: dict = {}
    representante: dict = {}
    origem: str = ""
    observacoes: str = ""
    lead_id: str | None = None


def _validar_expositor(b: ExpositorIn) -> dict:
    d = b.model_dump(exclude={"lead_id"})
    if b.tipo not in ("expositor", "instituicao") or b.tipo_pessoa not in ("pf", "pj"):
        raise HTTPException(422, "Tipo inválido.")
    if len(b.razao_social.strip()) < 2:
        raise HTTPException(422, "Informe a razão social (ou o nome completo, se for pessoa física).")
    doc = digitos(b.documento)
    if doc:
        if b.tipo_pessoa == "pj" and not cnpj_valido(doc):
            raise HTTPException(422, "CNPJ inválido. Confira os 14 números.")
        if b.tipo_pessoa == "pf" and not cpf_valido(doc):
            raise HTTPException(422, "CPF inválido. Confira os 11 números.")
    if b.telefone and not telefone_valido(b.telefone):
        raise HTTPException(422, "Telefone inválido: informe com DDD.")
    if b.email and not email_valido(b.email):
        raise HTTPException(422, "E-mail inválido.")
    rep = b.representante or {}
    if rep.get("cpf") and not cpf_valido(rep["cpf"]):
        raise HTTPException(422, "CPF do representante legal inválido.")
    d.update(documento=doc or None, razao_social=b.razao_social.strip().upper() if b.tipo_pessoa == "pj" else nome_titulo(b.razao_social),
             email=b.email.strip().lower() or None)
    return d


@router.get("/expositores")
def listar_expositores(u=Depends(usuario_atual), db=Depends(get_db)):
    rows = db.table("expositores").select("*").order("razao_social").execute().data
    return [r for r in rows if pode_ver(u, r.get("corretor_id"))]


@router.get("/expositores/{eid}")
def ver_expositor(eid: str, u=Depends(usuario_atual), db=Depends(get_db)):
    ex = um(db, "expositores", eid, "Expositor não encontrado.")
    if not pode_ver(u, ex.get("corretor_id")):
        raise HTTPException(403, "Este expositor é de outro corretor.")
    ex["propostas"] = db.table("propostas").select("*").eq("expositor_id", eid).order("criado_em", desc=True).execute().data
    ex["acesso_portal"] = bool(db.table("expositor_acessos").select("*").eq("expositor_id", eid).limit(1).execute().data)
    return ex


@router.post("/expositores/{eid}/anonimizar")
def anonimizar_expositor(eid: str, u=Depends(exigir("admin")), db=Depends(get_db)):
    """Pedido do titular. Quem tem proposta ou contrato fica guardado pelo prazo legal (fiscal e civil)."""
    ex = um(db, "expositores", eid, "Expositor não encontrado.")
    if db.table("propostas").select("id").eq("expositor_id", eid).limit(1).execute().data:
        raise HTTPException(409, "Este expositor tem proposta ou contrato: os dados precisam ficar guardados pelo prazo legal.")
    db.table("expositores").update({"razao_social": "Dados apagados (LGPD)", "nome_fantasia": "", "documento": "", "contato_nome": "",
                                    "contato_cargo": "", "telefone": "", "email": "", "endereco": {}, "representante": {},
                                    "observacoes": ""}).eq("id", eid).execute()
    db.table("expositor_acessos").delete().eq("expositor_id", eid).execute()
    try:
        db.table("logs_auditoria").update({"descricao": "Expositor (dados pessoais apagados - LGPD)", "detalhes": {}}) \
            .eq("entidade", "expositores").eq("entidade_id", eid).execute()
    except Exception:
        pass
    registrar(db, u, "editar", "expositores", eid, "Apagou os dados de um expositor sem proposta (LGPD)")
    return {"ok": True}


@router.post("/expositores")
def criar_expositor(body: ExpositorIn, u=Depends(exigir("corretor", "admin")), db=Depends(get_db)):
    d = _validar_expositor(body)
    if d["documento"]:
        dup = db.table("expositores").select("*").eq("documento", d["documento"]).limit(1).execute().data
        if dup:
            raise HTTPException(409, f"Este documento já está cadastrado ({dup[0]['razao_social']}).")
    d["corretor_id"] = u["id"] if u["papel"] == "corretor" else None
    ex = db.table("expositores").insert(d).execute().data[0]
    if body.lead_id:
        db.table("leads").update({"expositor_id": ex["id"], "status": "convertido"}).eq("id", body.lead_id).execute()
    registrar(db, u, "criar", "expositores", ex["id"], f"Cadastrou o expositor {ex['razao_social']}")
    return ex


@router.patch("/expositores/{eid}")
def editar_expositor(eid: str, body: ExpositorIn, u=Depends(exigir("corretor", "admin")), db=Depends(get_db)):
    ex = um(db, "expositores", eid, "Expositor não encontrado.")
    if not pode_ver(u, ex.get("corretor_id")):
        raise HTTPException(403, "Este expositor é de outro corretor.")
    d = _validar_expositor(body)
    db.table("expositores").update(d).eq("id", eid).execute()
    registrar(db, u, "editar", "expositores", eid, f"Editou o cadastro de {ex['razao_social']}",
              {"alteracoes": diferencas(ex, {**ex, **d}, [k for k in d if k not in ("endereco", "representante")])})
    return {"ok": True}


@router.post("/expositores/{eid}/acesso-portal")
def criar_acesso_portal(eid: str, u=Depends(exigir("admin")), db=Depends(get_db)):
    ex = um(db, "expositores", eid, "Expositor não encontrado.")
    if not ex.get("email"):
        raise HTTPException(422, "Cadastre o e-mail do expositor: ele é o login do portal.")
    senha = secrets.token_urlsafe(6)
    exist = db.table("expositor_acessos").select("*").eq("expositor_id", eid).limit(1).execute().data
    dados = {"login": ex["email"], "senha_hash": gerar_hash(senha), "senha_customizada": False, "ativo": True}
    if exist:
        db.table("expositor_acessos").update(dados).eq("id", exist[0]["id"]).execute()
    else:
        db.table("expositor_acessos").insert({**dados, "expositor_id": eid}).execute()
    registrar(db, u, "editar", "expositor_acessos", eid, f"Gerou acesso ao portal para {ex['razao_social']}")
    return {"login": ex["email"], "senha_provisoria": senha, "mensagem": "Passe estes dados ao expositor. Ele troca a senha no primeiro acesso."}
