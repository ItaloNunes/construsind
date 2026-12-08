"""Cliente do Supabase (service role). O navegador nunca fala direto com o banco."""
from functools import lru_cache

from .config import config


@lru_cache
def _cliente():
    from supabase import create_client
    if not config.supabase_url or not config.supabase_key:
        raise RuntimeError("Configure SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no ambiente.")
    return create_client(config.supabase_url, config.supabase_key)


def get_db():
    """Dependência do FastAPI. Nos testes é trocada pelo Supabase falso."""
    return _cliente()
