"""Cliente do Supabase (service role). O navegador nunca fala direto com o banco.

Um cliente por thread: o FastAPI atende rotas síncronas em várias threads ao mesmo tempo,
e um único cliente HTTP/2 compartilhado entre elas derruba a conexão ("Server disconnected")."""
import threading

from .config import config

_local = threading.local()


def _cliente():
    c = getattr(_local, "cliente", None)
    if c is None:
        from supabase import create_client
        if not config.supabase_url or not config.supabase_key:
            raise RuntimeError("Configure SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no ambiente.")
        c = _local.cliente = create_client(config.supabase_url, config.supabase_key)
    return c


def get_db():
    """Dependência do FastAPI. Nos testes é trocada pelo Supabase falso."""
    return _cliente()
