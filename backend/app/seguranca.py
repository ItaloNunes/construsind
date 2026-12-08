"""Login próprio: bcrypt + JWT. Bloqueio por tentativas e sessão por papel."""
from datetime import timedelta
from typing import Annotated

import bcrypt
import jwt
from fastapi import Depends, Header, HTTPException, Request

from .config import config
from .database import get_db
from .util import agora, para_dt


def gerar_hash(senha: str) -> str:
    return bcrypt.hashpw(senha.encode(), bcrypt.gensalt(rounds=11)).decode()


def confere(senha: str, h: str) -> bool:
    try:
        return bcrypt.checkpw(senha.encode(), h.encode())
    except ValueError:
        return False


def emitir_token(sub: str, papel: str, nome: str, tipo: str = "painel") -> str:
    minutos = config.sessao_min.get(papel, 120)
    payload = {"sub": sub, "papel": papel, "nome": nome, "tipo": tipo, "exp": agora() + timedelta(minutes=minutos)}
    return jwt.encode(payload, config.jwt_segredo, algorithm="HS256")


def _ler_token(authorization: str | None) -> dict:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(401, "Sua sessão terminou. Entre de novo.")
    try:
        return jwt.decode(authorization[7:], config.jwt_segredo, algorithms=["HS256"])
    except jwt.ExpiredSignatureError:
        raise HTTPException(401, "Sua sessão expirou por inatividade. Entre de novo.")
    except jwt.InvalidTokenError:
        raise HTTPException(401, "Sessão inválida. Entre de novo.")


# Rotas liberadas para quem ainda não trocou a senha inicial ou não completou o cadastro.
LIVRES = {"/auth/eu", "/auth/trocar-senha", "/auth/completar-cadastro", "/auth/renovar"}


def usuario_atual(request: Request, authorization: Annotated[str | None, Header()] = None, db=Depends(get_db)) -> dict:
    dados = _ler_token(authorization)
    if dados.get("tipo") != "painel":
        raise HTTPException(403, "Esta área é só para a equipe da feira.")
    r = db.table("usuarios").select("*").eq("id", dados["sub"]).limit(1).execute().data
    if not r or not r[0]["ativo"]:
        raise HTTPException(401, "Seu acesso foi desativado. Fale com o administrador.")
    u = r[0]
    if request.url.path not in LIVRES:
        if not u["senha_customizada"]:
            raise HTTPException(428, "Troque a senha inicial para continuar.")
        if u["papel"] == "corretor" and not cadastro_completo(u):
            raise HTTPException(428, "Complete seu cadastro para continuar.")
    return u


def cadastro_completo(u: dict) -> bool:
    return all(u.get(c) for c in ("nome", "cpf_cnpj", "telefone")) and bool(u.get("pix") or (u.get("banco") and u.get("conta")))


def exigir(*papeis: str):
    def dep(u: dict = Depends(usuario_atual)) -> dict:
        if u["papel"] == "developer" or u["papel"] in papeis:
            return u
        raise HTTPException(403, "Você não tem permissão para esta ação.")
    return dep


def expositor_atual(authorization: Annotated[str | None, Header()] = None, db=Depends(get_db)) -> dict:
    dados = _ler_token(authorization)
    if dados.get("tipo") != "expositor":
        raise HTTPException(403, "Esta área é do expositor.")
    r = db.table("expositor_acessos").select("*").eq("id", dados["sub"]).limit(1).execute().data
    if not r or not r[0]["ativo"]:
        raise HTTPException(401, "Acesso desativado. Fale com a organização da feira.")
    return r[0]


def verificar_bloqueio(registro: dict):
    if registro.get("bloqueado_ate") and para_dt(registro["bloqueado_ate"]) > agora():
        falta = int((para_dt(registro["bloqueado_ate"]) - agora()).total_seconds() // 60) + 1
        raise HTTPException(429, f"Muitas tentativas erradas. Tente de novo em {falta} min.")


def registrar_falha(db, tabela: str, registro: dict):
    n = (registro.get("tentativas_falhas") or 0) + 1
    upd = {"tentativas_falhas": n}
    if n >= config.tentativas_max:
        upd = {"tentativas_falhas": 0, "bloqueado_ate": (agora() + timedelta(minutes=config.bloqueio_min)).isoformat()}
    db.table(tabela).update(upd).eq("id", registro["id"]).execute()
