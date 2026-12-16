"""Rotas abertas: dados da feira, mapa de estandes (sem preço por estande) e formulário de interesse."""
import hashlib
import secrets
import time
from collections import defaultdict, deque

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel

from ..auditoria import registrar
from ..comum import edicao_atual
from ..database import get_db
from ..util import email_valido, nome_titulo, telefone_valido

router = APIRouter(prefix="/publico", tags=["público"])

_janela: dict[str, deque] = defaultdict(deque)
LIMITE_IP = 5          # envios
JANELA_S = 3600        # por hora


def _limitar(ip: str):
    agora_ = time.time()
    q = _janela[ip]
    while q and agora_ - q[0] > JANELA_S:
        q.popleft()
    if len(q) >= LIMITE_IP:
        raise HTTPException(429, "Recebemos vários envios deste endereço. Tente de novo mais tarde ou fale com a equipe.")
    q.append(agora_)


@router.get("/feira")
def feira(db=Depends(get_db)):
    e = edicao_atual(db)
    cotas = db.table("cotas").select("*").eq("edicao_id", e["id"]).eq("ativa", True).order("ordem").execute().data
    est = db.table("estandes").select("*").eq("edicao_id", e["id"]).execute().data
    return {
        "nome": e["nome"], "data_inicio": e["data_inicio"], "data_fim": e["data_fim"], "local": e["local"], "cidade": e["cidade"],
        "cotas": [{"perfil": c["perfil"], "nome": c["nome"], "valor": float(c["valor"]), "itens": c["itens"]} for c in cotas],
        "estandes_total": len(est), "estandes_disponiveis": sum(1 for x in est if x["status"] == "disponivel"),
    }


@router.get("/estandes")
def estandes(db=Depends(get_db)):
    e = edicao_atual(db)
    rows = db.table("estandes").select("*").eq("edicao_id", e["id"]).order("codigo").execute().data
    return [{"codigo": r["codigo"], "piso": r["piso"], "setor": r["setor"], "area_m2": float(r["area_m2"]), "status": "disponivel" if r["status"] == "disponivel" else "ocupado"} for r in rows]


class LeadIn(BaseModel):
    nome: str
    empresa: str
    telefone: str
    email: str
    perfil: str = "expositor"
    cota: str = "indefinida"
    mensagem: str = ""
    site: str = ""          # honeypot
    tempo_ms: int = 0


@router.post("/leads")
def criar_lead(body: LeadIn, request: Request, db=Depends(get_db)):
    if body.site:
        return {"protocolo": "—"}
    if body.tempo_ms < 3000:
        raise HTTPException(422, "Foi rápido demais. Confira os dados e envie de novo.")
    ip = (request.headers.get("x-forwarded-for") or (request.client.host if request.client else "")).split(",")[0].strip()
    _limitar(ip)
    if len(body.nome.split()) < 2:
        raise HTTPException(422, "Escreva seu nome e sobrenome.")
    if len(body.empresa.strip()) < 2:
        raise HTTPException(422, "Diga o nome da empresa ou instituição.")
    if not telefone_valido(body.telefone):
        raise HTTPException(422, "Informe o celular com DDD, por exemplo (84) 99999-9999.")
    if not email_valido(body.email):
        raise HTTPException(422, "Confira o e-mail: ele precisa ter @ e domínio.")
    perfil = body.perfil if body.perfil in ("expositor", "instituicao") else "expositor"
    cota = body.cota if body.cota in ("ouro", "prata", "indefinida") else "indefinida"
    e = edicao_atual(db)
    protocolo = "CS27-" + secrets.token_hex(3).upper()
    lead = db.table("leads").insert({
        "protocolo": protocolo, "edicao_id": e["id"], "nome": nome_titulo(body.nome), "empresa": body.empresa.strip()[:160],
        "telefone": body.telefone.strip(), "email": body.email.strip().lower(), "perfil": perfil, "cota_interesse": cota,
        "mensagem": body.mensagem.strip()[:2000], "ip_hash": hashlib.sha256(ip.encode()).hexdigest()[:24],
        "user_agent": (request.headers.get("user-agent") or "")[:300],
    }).execute().data[0]
    registrar(db, {"nome": "Site (formulário)"}, "criar", "leads", lead["id"], f"Novo interesse pelo site: {lead['empresa']} ({lead['nome']}), cota {cota}")
    return {"protocolo": protocolo}


# ---------------------------------------------------------------- reserva pela planta (vai para o WhatsApp)
MARCA_PLANTA = "[Reserva pela planta]"


class ReservaPlantaIn(BaseModel):
    nome: str
    telefone: str
    empresa: str = ""
    estandes: list[str]
    site: str = ""          # honeypot
    tempo_ms: int = 0


@router.post("/reserva-planta")
def reserva_planta(body: ReservaPlantaIn, request: Request, db=Depends(get_db)):
    """Visitante escolheu estandes na planta e vai seguir pelo WhatsApp. O contato fica registrado no painel."""
    if body.site:
        return {"protocolo": "—"}
    if body.tempo_ms < 1500:
        raise HTTPException(422, "Foi rápido demais. Confira os dados e tente de novo.")
    ip = (request.headers.get("x-forwarded-for") or (request.client.host if request.client else "")).split(",")[0].strip()
    _limitar(ip)
    if len(body.nome.strip()) < 3:
        raise HTTPException(422, "Escreva seu nome.")
    if not telefone_valido(body.telefone):
        raise HTTPException(422, "Informe o WhatsApp com DDD, por exemplo (84) 99999-9999.")
    estandes = [e.strip()[:6] for e in body.estandes if e.strip()][:10]
    if not estandes:
        raise HTTPException(422, "Escolha pelo menos um estande na planta.")
    e = edicao_atual(db)
    protocolo = "CS27-" + secrets.token_hex(3).upper()
    lista = ", ".join(estandes)
    lead = db.table("leads").insert({
        "protocolo": protocolo, "edicao_id": e["id"], "nome": nome_titulo(body.nome), "empresa": (body.empresa.strip() or "Não informada")[:160],
        "telefone": body.telefone.strip(), "email": "", "perfil": "expositor", "cota_interesse": "indefinida",
        "mensagem": f"{MARCA_PLANTA} Quer reservar: estande{'s' if len(estandes) > 1 else ''} {lista}. Seguiu para o WhatsApp.",
        "ip_hash": hashlib.sha256(ip.encode()).hexdigest()[:24], "user_agent": (request.headers.get("user-agent") or "")[:300],
    }).execute().data[0]
    registrar(db, {"nome": "Site (planta)"}, "criar", "leads", lead["id"], f"Pedido de reserva pela planta: {lead['nome']}, estandes {lista}")
    return {"protocolo": protocolo}


MARCA_WHATS = "[WhatsApp]"
ORIGENS_WHATS = {"botao": "botão flutuante", "rodape": "rodapé", "associado": "aba Associado"}


class WhatsIn(BaseModel):
    nome: str
    telefone: str
    empresa: str = ""
    origem: str = "botao"
    site: str = ""          # honeypot
    tempo_ms: int = 0


@router.post("/whatsapp")
def contato_whatsapp(body: WhatsIn, request: Request, db=Depends(get_db)):
    """Visitante clicou para falar no WhatsApp: o contato fica no painel mesmo que ele não chegue a mandar a mensagem."""
    if body.site:
        return {"protocolo": "—"}
    if body.tempo_ms < 1500:
        raise HTTPException(422, "Foi rápido demais. Confira os dados e tente de novo.")
    ip = (request.headers.get("x-forwarded-for") or (request.client.host if request.client else "")).split(",")[0].strip()
    _limitar(ip)
    if len(body.nome.strip()) < 3:
        raise HTTPException(422, "Escreva seu nome.")
    if not telefone_valido(body.telefone):
        raise HTTPException(422, "Informe o WhatsApp com DDD, por exemplo (84) 99999-9999.")
    origem = ORIGENS_WHATS.get(body.origem, "botão flutuante")
    e = edicao_atual(db)
    protocolo = "CS27-" + secrets.token_hex(3).upper()
    lead = db.table("leads").insert({
        "protocolo": protocolo, "edicao_id": e["id"], "nome": nome_titulo(body.nome), "empresa": (body.empresa.strip() or "Não informada")[:160],
        "telefone": body.telefone.strip(), "email": "", "perfil": "expositor", "cota_interesse": "indefinida",
        "mensagem": f"{MARCA_WHATS} Clicou para falar no WhatsApp ({origem})" + (" como associado do Sinduscon" if body.origem == "associado" else "") + ".",
        "ip_hash": hashlib.sha256(ip.encode()).hexdigest()[:24], "user_agent": (request.headers.get("user-agent") or "")[:300],
    }).execute().data[0]
    registrar(db, {"nome": "Site (WhatsApp)"}, "criar", "leads", lead["id"], f"Contato pelo WhatsApp: {lead['nome']} ({origem})")
    return {"protocolo": protocolo}
