"""Toda ação relevante vira uma linha legível em logs_auditoria."""


def registrar(db, ator: dict | None, acao: str, entidade: str, entidade_id, descricao: str, detalhes: dict | None = None):
    ator = ator or {}
    try:
        db.table("logs_auditoria").insert({
            "ator_id": ator.get("id"),
            "ator_nome": ator.get("nome") or "Sistema",
            "ator_papel": ator.get("papel"),
            "acao": acao,
            "entidade": entidade,
            "entidade_id": str(entidade_id) if entidade_id else None,
            "descricao": descricao,
            "detalhes": detalhes or {},
        }).execute()
    except Exception:  # o log nunca derruba a operação principal
        pass


def diferencas(antes: dict, depois: dict, campos: list[str] | None = None) -> list[dict]:
    chaves = campos or sorted(set(antes) | set(depois))
    return [{"campo": k, "antes": antes.get(k), "depois": depois.get(k)} for k in chaves if antes.get(k) != depois.get(k)]
