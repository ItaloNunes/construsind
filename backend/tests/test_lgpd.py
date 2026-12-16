from datetime import datetime, timedelta, timezone

from app.routes import cadastros


class Q:
    def __init__(self, db, t): self.db, self.t, self.f, self.op, self.upd = db, t, [], None, None
    def select(self, *_): self.op = "sel"; return self
    def update(self, d): self.op = "upd"; self.upd = d; return self
    def eq(self, k, v): self.f.append(lambda r: r.get(k) == v); return self
    def lt(self, k, v): self.f.append(lambda r: r.get(k) < v); return self
    def execute(self):
        rows = [r for r in self.db.dados[self.t] if all(f(r) for f in self.f)]
        if self.op == "upd":
            for r in rows: r.update(self.upd)
        return type("R", (), {"data": rows})()


class DB:
    def __init__(self, dados): self.dados = dados
    def table(self, t): return Q(self, t)


def test_anonimizar_antigos(monkeypatch):
    monkeypatch.setattr(cadastros, "registrar", lambda *a, **k: None)
    velho = (datetime.now(timezone.utc) - timedelta(days=400)).isoformat()
    novo = datetime.now(timezone.utc).isoformat()
    db = DB({"leads": [
        {"id": "1", "nome": "Ana", "telefone": "84", "status": "novo", "criado_em": velho},
        {"id": "2", "nome": "Bia", "telefone": "84", "status": "convertido", "criado_em": velho},
        {"id": "3", "nome": "Cid", "telefone": "84", "status": "novo", "criado_em": novo},
    ], "logs_auditoria": [{"entidade": "leads", "entidade_id": "1", "descricao": "Novo interesse: Ana"}]})
    r = cadastros.anonimizar_antigos(u={"id": "x", "nome": "Adm", "papel": "admin"}, db=db)
    assert r["quantidade"] == 1
    assert db.dados["leads"][0]["nome"] == "Dados apagados (LGPD)" and db.dados["leads"][0]["telefone"] == ""
    assert db.dados["leads"][1]["nome"] == "Bia" and db.dados["leads"][2]["nome"] == "Cid"
    assert "Ana" not in db.dados["logs_auditoria"][0]["descricao"]


def test_mascaras():
    assert cadastros._mascarar("(84) 99876-5432") == "(84) •••••-32"
    assert cadastros._mascarar_email("joao@empresa.com") == "j•••@empresa.com"
    assert cadastros._mascarar("") == "" and cadastros._mascarar_email("") == ""
