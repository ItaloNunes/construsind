import pytest
from fastapi.testclient import TestClient

from app.database import get_db
from app.main import app
from app.routes import publico
from app.seguranca import gerar_hash
from tests.fake_supabase import FakeSupabase


def semear(db: FakeSupabase) -> dict:
    e = db.table("edicoes").insert({"slug": "construsind-2027", "nome": "Construsind 2027", "ano": 2027, "data_inicio": "2027-03-18",
                                    "data_fim": "2027-03-20", "local": "Requinte Buffet", "cidade": "Mossoró/RN"}).execute().data[0]
    for c, n in [("pix", "PIX"), ("ted", "TED"), ("boleto", "Boleto"), ("permuta", "Permuta")]:
        db.table("meios_pagamento").insert({"codigo": c, "nome": n}).execute()
    cotas = {}
    for perfil, nome, valor in [("expositor", "Ouro", 15000), ("expositor", "Prata", 10000), ("instituicao", "Ouro", 35000)]:
        cotas[f"{perfil}-{nome}"] = db.table("cotas").insert({"edicao_id": e["id"], "perfil": perfil, "nome": nome, "valor": valor,
                                                              "itens": [{"texto": "Estande de 9 m²", "incluso": True}]}).execute().data[0]
    est = {}
    for i in range(1, 7):
        cod = f"A-{i:02d}"
        est[cod] = db.table("estandes").insert({"edicao_id": e["id"], "codigo": cod, "setor": "Bloco A"}).execute().data[0]
    users = {}
    for login, papel, nome in [("admin", "admin", "Ana Admin"), ("joao", "corretor", "João Corretor"), ("maria", "corretor", "Maria Corretora"), ("sind", "sinduscon", "Sinduscon")]:
        users[login] = db.table("usuarios").insert({"nome": nome, "usuario": login, "papel": papel, "senha_hash": gerar_hash("Senha123"),
                                                    "senha_customizada": True, "telefone": "84999990000", "cpf_cnpj": "52998224725", "pix": "x@y.com"}).execute().data[0]
    return {"edicao": e, "cotas": cotas, "estandes": est, "usuarios": users}


@pytest.fixture
def db():
    d = FakeSupabase()
    d.semente = semear(d)
    return d


@pytest.fixture
def cli(db):
    app.dependency_overrides[get_db] = lambda: db
    publico._janela.clear()
    yield TestClient(app)
    app.dependency_overrides.clear()


@pytest.fixture
def entrar(cli):
    def f(usuario, senha="Senha123"):
        r = cli.post("/auth/login", json={"usuario": usuario, "senha": senha})
        assert r.status_code == 200, r.text
        return {"Authorization": f"Bearer {r.json()['token']}"}
    return f


@pytest.fixture
def expositor(cli, entrar):
    h = entrar("joao")
    r = cli.post("/expositores", headers=h, json={"razao_social": "Construtora Alfa Ltda", "documento": "11.222.333/0001-81",
                                                 "email": "contato@alfa.com.br", "telefone": "84988887777"})
    assert r.status_code == 200, r.text
    return r.json()


def plano(total, **kw):
    """Forma de pagamento simples: entrada PIX + parcelas no boleto."""
    entrada = kw.get("entrada", round(total * 0.3, 2))
    resto = round(total - entrada, 2)
    comps = [{"tipo": "entrada", "meio": "pix", "qtd": 1, "valor_total": entrada, "primeiro_vencimento": "2026-12-20"}]
    if resto:
        comps.append({"tipo": "parcelas", "meio": "boleto", "qtd": kw.get("qtd", 3), "valor_total": resto, "primeiro_vencimento": "2027-01-10"})
    return {"componentes": comps}
