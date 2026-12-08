from fastapi import HTTPException

from .config import config


def edicao_atual(db) -> dict:
    r = db.table("edicoes").select("*").eq("slug", config.edicao_slug).limit(1).execute().data
    if not r:
        raise HTTPException(500, "Edição da feira não cadastrada no banco.")
    return r[0]


def um(db, tabela: str, id_: str, msg: str = "Registro não encontrado.") -> dict:
    r = db.table(tabela).select("*").eq("id", id_).limit(1).execute().data
    if not r:
        raise HTTPException(404, msg)
    return r[0]


def mapa(db, tabela: str, ids, campo: str = "id") -> dict:
    ids = [i for i in set(ids) if i]
    if not ids:
        return {}
    return {r[campo]: r for r in db.table(tabela).select("*").in_(campo, ids).execute().data}


def pode_ver(u: dict, dono_id: str | None) -> bool:
    return u["papel"] in ("admin", "developer", "sinduscon") or dono_id == u["id"]


def so_leitura(u: dict):
    if u["papel"] == "sinduscon":
        raise HTTPException(403, "Seu acesso é só de consulta.")


def rotulo_estandes(estandes: list[dict]) -> str:
    return " + ".join(f"ESTANDE {e['codigo']}" for e in estandes) or "Sem estande"
