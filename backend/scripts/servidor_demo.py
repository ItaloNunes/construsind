"""Sobe a API com o banco em memória (sem Supabase) para testar o painel localmente.
Uso: python -m scripts.servidor_demo   → http://localhost:8000  (login admin / Senha123)"""
import uvicorn

from app.database import get_db
from app.main import app
from tests.conftest import semear
from tests.fake_supabase import FakeSupabase

db = FakeSupabase()
semear(db)
app.dependency_overrides[get_db] = lambda: db

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
