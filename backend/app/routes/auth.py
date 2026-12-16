from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from ..auditoria import registrar
from ..database import get_db
from ..seguranca import (cadastro_completo, confere, emitir_token, expositor_atual, gerar_hash, registrar_falha,
                         usuario_atual, verificar_bloqueio)
from ..util import agora, cnpj_valido, cpf_valido, digitos, telefone_valido

router = APIRouter(tags=["acesso"])


class LoginIn(BaseModel):
    usuario: str
    senha: str


def _publico(u: dict) -> dict:
    campos = ("id", "nome", "usuario", "papel", "telefone", "email", "cpf_cnpj", "banco", "agencia", "conta", "pix", "senha_customizada")
    d = {k: u.get(k) for k in campos}
    d["cadastro_completo"] = u["papel"] != "corretor" or cadastro_completo(u)
    return d


@router.post("/auth/login")
def login(body: LoginIn, db=Depends(get_db)):
    r = db.table("usuarios").select("*").eq("usuario", body.usuario.strip().lower()).limit(1).execute().data
    if not r:
        raise HTTPException(401, "Usuário ou senha incorretos.")
    u = r[0]
    verificar_bloqueio(u)
    if not u["ativo"]:
        raise HTTPException(403, "Seu acesso está desativado. Fale com o administrador.")
    if not confere(body.senha, u["senha_hash"]):
        registrar_falha(db, "usuarios", u)
        raise HTTPException(401, "Usuário ou senha incorretos.")
    db.table("usuarios").update({"tentativas_falhas": 0, "bloqueado_ate": None, "ultimo_acesso_em": agora().isoformat()}).eq("id", u["id"]).execute()
    registrar(db, u, "login", "usuarios", u["id"], f"{u['nome']} entrou no painel")
    return {"token": emitir_token(u["id"], u["papel"], u["nome"]), "usuario": _publico(u)}


@router.get("/auth/eu")
def eu(u=Depends(usuario_atual)):
    return _publico(u)


@router.post("/auth/renovar")
def renovar(u=Depends(usuario_atual)):
    return {"token": emitir_token(u["id"], u["papel"], u["nome"])}


class TrocaIn(BaseModel):
    senha_atual: str
    nova_senha: str


def _senha_forte(s: str, telefone: str | None):
    if len(s) < 8:
        raise HTTPException(422, "A nova senha precisa ter pelo menos 8 caracteres.")
    if not any(c.isdigit() for c in s) or not any(c.isalpha() for c in s):
        raise HTTPException(422, "Use letras e números na nova senha.")
    if telefone and digitos(s) == digitos(telefone):
        raise HTTPException(422, "A nova senha não pode ser o seu telefone.")


@router.post("/auth/trocar-senha")
def trocar_senha(body: TrocaIn, u=Depends(usuario_atual), db=Depends(get_db)):
    if not confere(body.senha_atual, u["senha_hash"]):
        raise HTTPException(422, "A senha atual não confere.")
    _senha_forte(body.nova_senha, u.get("telefone"))
    db.table("usuarios").update({"senha_hash": gerar_hash(body.nova_senha), "senha_customizada": True}).eq("id", u["id"]).execute()
    registrar(db, u, "editar", "usuarios", u["id"], f"{u['nome']} trocou a própria senha")
    return {"ok": True}


class CadastroIn(BaseModel):
    nome: str
    cpf_cnpj: str
    telefone: str
    email: str = ""
    banco: str = ""
    agencia: str = ""
    conta: str = ""
    pix: str = ""
    aceite_sigilo: bool = False


@router.post("/auth/completar-cadastro")
def completar(body: CadastroIn, u=Depends(usuario_atual), db=Depends(get_db)):
    doc = digitos(body.cpf_cnpj)
    if not (cpf_valido(doc) or cnpj_valido(doc)):
        raise HTTPException(422, "CPF ou CNPJ inválido. Confira os números.")
    if not telefone_valido(body.telefone):
        raise HTTPException(422, "Informe o celular com DDD.")
    if not body.pix.strip() and not (body.banco.strip() and body.conta.strip()):
        raise HTTPException(422, "Informe a chave PIX ou banco e conta para receber a comissão.")
    if not body.aceite_sigilo:
        raise HTTPException(422, "Para usar o painel, aceite o termo de sigilo dos dados.")
    upd = {k: v.strip() for k, v in body.model_dump(exclude={"aceite_sigilo"}).items()}
    upd["cpf_cnpj"] = doc
    db.table("usuarios").update(upd).eq("id", u["id"]).execute()
    registrar(db, u, "editar", "usuarios", u["id"], f"{u['nome']} completou o cadastro e aceitou o termo de sigilo dos dados (LGPD)")
    return {"ok": True}


# ---------------------------------------------------------------- portal do expositor
@router.post("/portal/login")
def portal_login(body: LoginIn, db=Depends(get_db)):
    login_ = body.usuario.strip().lower()
    r = db.table("expositor_acessos").select("*").eq("login", login_).limit(1).execute().data
    if not r and digitos(login_):
        r = db.table("expositor_acessos").select("*").eq("login", digitos(login_)).limit(1).execute().data
    if not r:
        raise HTTPException(401, "Login ou senha incorretos.")
    a = r[0]
    verificar_bloqueio(a)
    if not a["ativo"]:
        raise HTTPException(403, "Acesso desativado. Fale com a organização da feira.")
    if not confere(body.senha, a["senha_hash"]):
        registrar_falha(db, "expositor_acessos", a)
        raise HTTPException(401, "Login ou senha incorretos.")
    db.table("expositor_acessos").update({"tentativas_falhas": 0, "bloqueado_ate": None, "ultimo_acesso_em": agora().isoformat()}).eq("id", a["id"]).execute()
    ex = db.table("expositores").select("*").eq("id", a["expositor_id"]).limit(1).execute().data[0]
    return {"token": emitir_token(a["id"], "expositor", ex["razao_social"], tipo="expositor"),
            "expositor": {"razao_social": ex["razao_social"], "senha_customizada": a["senha_customizada"]}}


@router.post("/portal/trocar-senha")
def portal_trocar(body: TrocaIn, a=Depends(expositor_atual), db=Depends(get_db)):
    if not confere(body.senha_atual, a["senha_hash"]):
        raise HTTPException(422, "A senha atual não confere.")
    _senha_forte(body.nova_senha, None)
    db.table("expositor_acessos").update({"senha_hash": gerar_hash(body.nova_senha), "senha_customizada": True}).eq("id", a["id"]).execute()
    return {"ok": True}
