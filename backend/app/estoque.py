"""Regras de estoque de estandes. Todo fluxo (reserva, proposta, aprovação, cancelamento) passa por aqui."""
from datetime import timedelta

from fastapi import HTTPException

from .auditoria import registrar
from .config import config
from .util import agora, para_dt

RESERVA_VIVA = ("pendente", "em_atendimento", "confirmada")
PROPOSTA_VIVA = ("rascunho", "aguardando_aprovacao", "aprovada", "enviada", "aceita")
PROPOSTA_VENDA = ("aprovada", "enviada", "aceita")


def estandes_da_proposta(p: dict) -> list[str]:
    ids = [p["estande_id"]] if p.get("estande_id") else []
    return ids + [x for x in (p.get("estandes_adicionais") or []) if x not in ids]


def detentores(db, estande_id: str) -> list[dict]:
    """Quem segura o estande: reservas e propostas vivas (inclusive como estande adicional)."""
    out = []
    for r in db.table("reservas").select("*").eq("estande_id", estande_id).in_("status", list(RESERVA_VIVA)).execute().data:
        out.append({"tipo": "reserva", "id": r["id"], "status": r["status"], "desde": r["criado_em"], "corretor_id": r.get("corretor_id")})
    principais = db.table("propostas").select("*").eq("estande_id", estande_id).in_("status", list(PROPOSTA_VIVA)).execute().data
    adicionais = db.table("propostas").select("*").contains("estandes_adicionais", [estande_id]).in_("status", list(PROPOSTA_VIVA)).execute().data
    vistos = set()
    for p in principais + adicionais:
        if p["id"] in vistos:
            continue
        vistos.add(p["id"])
        out.append({"tipo": "proposta", "id": p["id"], "status": p["status"], "desde": p["criado_em"], "numero": p["numero"], "versao": p["versao"]})
    return out


def carregar_estandes(db, ids: list[str], edicao_id: str) -> list[dict]:
    if not ids:
        return []
    if len(set(ids)) != len(ids):
        raise HTTPException(422, "O mesmo estande foi escolhido duas vezes.")
    rows = db.table("estandes").select("*").in_("id", ids).execute().data
    if len(rows) != len(ids):
        raise HTTPException(404, "Algum estande escolhido não existe mais. Atualize a página.")
    for r in rows:
        if r["edicao_id"] != edicao_id:
            raise HTTPException(422, f"O estande {r['codigo']} é de outra edição da feira.")
    ordem = {i: n for n, i in enumerate(ids)}
    return sorted(rows, key=lambda r: ordem[r["id"]])


def travar(db, estandes: list[dict]):
    """Muda todos para 'reservado' de uma vez; se um já foi pego, nenhum muda (função no banco)."""
    ocupados = [e["codigo"] for e in estandes if e["status"] != "disponivel"]
    if ocupados:
        raise HTTPException(409, f"O estande {', '.join(ocupados)} acabou de ser reservado por outra pessoa. Atualize a página.")
    try:
        db.rpc("travar_estandes", {"p_ids": [e["id"] for e in estandes]}).execute()
    except Exception as e:  # noqa: BLE001
        if "ESTANDE_INDISPONIVEL" in str(e):
            raise HTTPException(409, "Um dos estandes acabou de ser reservado por outra pessoa. Atualize a página.")
        raise HTTPException(503, "A conexão com o banco falhou. Tente de novo.")


def liberar_se_livre(db, estande_id: str) -> bool:
    try:
        r = db.rpc("liberar_estande_se_livre", {"p_id": estande_id}).execute()
        return bool(r.data)
    except Exception:  # noqa: BLE001
        return False


def desfazer_trava(db, ids: list[str], tentativas: int = 3):
    """Se algo falhou depois de travar, devolve os estandes que ficaram sem dono."""
    for i in ids:
        for _ in range(tentativas):
            try:
                db.rpc("liberar_estande_se_livre", {"p_id": i}).execute()
                break
            except Exception:  # noqa: BLE001
                continue


def marcar_vendidos(db, ids: list[str]):
    if ids:
        db.table("estandes").update({"status": "vendido"}).in_("id", ids).execute()


def desfazer_venda(db, ids: list[str]):
    """Cancelar/recusar uma venda: volta a 'reservado' e libera se ninguém mais segura."""
    if ids:
        db.table("estandes").update({"status": "reservado"}).in_("id", ids).eq("status", "vendido").execute()
        for i in ids:
            liberar_se_livre(db, i)


def nova_expiracao():
    return (agora() + timedelta(hours=config.reserva_horas)).isoformat()


def expirar_reservas(db) -> int:
    """Reserva sem proposta (ou com rascunho abandonado) expira em 72 h. Proposta aguardando aprovação nunca expira."""
    n = 0
    vivas = db.table("reservas").select("*").in_("status", ["pendente", "em_atendimento"]).execute().data
    for r in vivas:
        if para_dt(r["expira_em"]) > agora():
            continue
        if r.get("proposta_id"):
            p = db.table("propostas").select("*").eq("id", r["proposta_id"]).limit(1).execute().data
            if p and p[0]["status"] != "rascunho":
                continue
            if p:
                db.table("propostas").update({"status": "cancelada", "motivo_recusa": "Rascunho expirou junto com a reserva"}).eq("id", p[0]["id"]).execute()
                ids = estandes_da_proposta(p[0])
            else:
                ids = [r["estande_id"]]
        else:
            ids = [r["estande_id"]]
        db.table("reservas").update({"status": "expirada"}).eq("id", r["id"]).execute()
        for i in ids:
            liberar_se_livre(db, i)
        registrar(db, None, "expirar", "reservas", r["id"], "Reserva expirou após 72 h sem proposta enviada")
        n += 1
    return n


def conferencia(db, edicao_id: str) -> list[dict]:
    """Nenhum estande 'reservado'/'vendido' sem alguém segurando."""
    problemas = []
    for e in db.table("estandes").select("*").eq("edicao_id", edicao_id).in_("status", ["reservado", "vendido"]).execute().data:
        if not detentores(db, e["id"]):
            problemas.append({"estande": e["codigo"], "status": e["status"], "problema": "sem reserva ou proposta por trás"})
    return problemas
