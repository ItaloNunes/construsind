"""Supabase falso em memória: imita table().select().eq().in_().contains().update().insert().execute() e rpc()."""
import copy
import itertools
import uuid
from datetime import datetime, timedelta, timezone


def _agora():
    return datetime.now(timezone.utc).isoformat()


DEFAULTS = {
    "usuarios": lambda: {"ativo": True, "senha_customizada": False, "tentativas_falhas": 0, "bloqueado_ate": None},
    "expositores": lambda: {"tipo": "expositor", "tipo_pessoa": "pj", "endereco": {}, "representante": {}, "corretor_id": None},
    "expositor_acessos": lambda: {"ativo": True, "senha_customizada": False, "tentativas_falhas": 0, "bloqueado_ate": None},
    "leads": lambda: {"status": "novo", "corretor_id": None, "expositor_id": None},
    "estandes": lambda: {"status": "disponivel", "piso": "inferior", "area_m2": 9, "poligono": None, "poligono_definido": False},
    "reservas": lambda: {"status": "pendente", "proposta_id": None, "preco_congelado": {},
                         "expira_em": (datetime.now(timezone.utc) + timedelta(hours=72)).isoformat()},
    "propostas": lambda: {"versao": 1, "status": "rascunho", "estandes_adicionais": [], "numero_contrato": None, "desconto_motivo": None,
                          "dados_cadastro": {}, "contrato_externo": False},
    "parcelas": lambda: {"status": "aberta", "pago_em": None, "valor_pago": None},
    "cotas": lambda: {"ativa": True, "inclui_estande": True, "itens": [], "ordem": 0},
    "edicoes": lambda: {"vendas_bloqueadas": False, "planta": {}, "ativa": True},
    "meios_pagamento": lambda: {"ativo": True, "ordem": 0},
}
PK = {"meios_pagamento": "codigo", "contrato_numeracao": "edicao_id"}


class _Res:
    def __init__(self, data, count=None):
        self.data, self.count = data, count


class _Query:
    def __init__(self, db, tabela):
        self.db, self.t, self.filtros, self.acao, self.payload = db, tabela, [], "select", None
        self._ordem, self._limite, self._count = [], None, None

    # --- construção
    def select(self, *_a, count=None):
        self.acao, self._count = "select", count
        return self

    def insert(self, d):
        self.acao, self.payload = "insert", d
        return self

    def upsert(self, d):
        self.acao, self.payload = "upsert", d
        return self

    def update(self, d):
        self.acao, self.payload = "update", d
        return self

    def delete(self):
        self.acao = "delete"
        return self

    def _f(self, fn):
        self.filtros.append(fn)
        return self

    def eq(self, c, v): return self._f(lambda r: r.get(c) == v)
    def neq(self, c, v): return self._f(lambda r: r.get(c) != v)
    def in_(self, c, vs): return self._f(lambda r: r.get(c) in list(vs))
    def contains(self, c, vs): return self._f(lambda r: all(x in (r.get(c) or []) for x in vs))
    def gte(self, c, v): return self._f(lambda r: r.get(c) is not None and r.get(c) >= v)
    def lte(self, c, v): return self._f(lambda r: r.get(c) is not None and r.get(c) <= v)
    def lt(self, c, v): return self._f(lambda r: r.get(c) is not None and r.get(c) < v)
    def is_(self, c, v): return self._f(lambda r: r.get(c) is None if v in (None, "null") else r.get(c) == v)

    def order(self, c, desc=False):
        self._ordem.append((c, desc))
        return self

    def limit(self, n):
        self._limite = n
        return self

    # --- execução
    def _linhas(self):
        return [r for r in self.db.tabelas.setdefault(self.t, []) if all(f(r) for f in self.filtros)]

    def execute(self):
        if self.db.falhar_em == (self.t, self.acao):
            self.db.falhar_em = None
            raise ConnectionError("queda simulada")
        tab = self.db.tabelas.setdefault(self.t, [])
        if self.acao == "select":
            rows = self._linhas()
            for c, d in reversed(self._ordem):
                rows.sort(key=lambda r: (r.get(c) is None, r.get(c) if r.get(c) is not None else ""), reverse=d)
            total = len(rows)
            if self._limite is not None:
                rows = rows[: self._limite]
            return _Res(copy.deepcopy(rows), total if self._count else None)
        if self.acao in ("insert", "upsert"):
            itens = self.payload if isinstance(self.payload, list) else [self.payload]
            out = []
            pk = PK.get(self.t, "id")
            for d in itens:
                if self.acao == "upsert" and d.get(pk) is not None:
                    ex = [r for r in tab if r.get(pk) == d[pk]]
                    if ex:
                        ex[0].update(copy.deepcopy(d))
                        out.append(copy.deepcopy(ex[0]))
                        continue
                novo = {"id": str(uuid.uuid4()), "criado_em": _agora(), "atualizado_em": _agora(), **DEFAULTS.get(self.t, dict)(), **copy.deepcopy(d)}
                if self.t == "propostas" and "numero" not in d:
                    novo["numero"] = next(self.db.seq)
                for col, (tabela_unica) in self.db.unicos.get(self.t, {}).items():
                    if novo.get(col) is not None and any(r.get(col) == novo[col] for r in tab):
                        raise Exception(f"duplicate key value violates unique constraint {tabela_unica}")
                tab.append(novo)
                out.append(copy.deepcopy(novo))
            return _Res(out)
        if self.acao == "update":
            rows = self._linhas()
            for r in rows:
                r.update(copy.deepcopy(self.payload))
                r["atualizado_em"] = _agora()
            return _Res(copy.deepcopy(rows))
        if self.acao == "delete":
            rows = self._linhas()
            self.db.tabelas[self.t] = [r for r in tab if r not in rows]
            return _Res(copy.deepcopy(rows))
        raise ValueError(self.acao)


class _Rpc:
    def __init__(self, fn):
        self.fn = fn

    def execute(self):
        return _Res(self.fn())


class _Bucket:
    def __init__(self, db, nome):
        self.db, self.nome = db, nome

    def upload(self, caminho, conteudo, _opts=None):
        self.db.arquivos[f"{self.nome}/{caminho}"] = conteudo
        return {"path": caminho}

    def create_signed_url(self, caminho, segundos):
        return {"signedURL": f"https://falso/{self.nome}/{caminho}?exp={segundos}"}


class _Storage:
    def __init__(self, db):
        self.db = db

    def from_(self, nome):
        return _Bucket(self.db, nome)


class FakeSupabase:
    def __init__(self):
        self.tabelas: dict[str, list] = {}
        self.seq = itertools.count(1)
        self.arquivos: dict[str, bytes] = {}
        self.storage = _Storage(self)
        self.falhar_em = None
        self.unicos = {"usuarios": {"usuario": "usuarios_usuario_key"}, "leads": {"protocolo": "leads_protocolo_key"}}

    def table(self, nome):
        return _Query(self, nome)

    # funções do banco (mesma regra do SQL)
    def rpc(self, nome, p):
        est = self.tabelas.setdefault("estandes", [])
        if nome == "travar_estandes":
            def f():
                alvo = [e for e in est if e["id"] in p["p_ids"] and e["status"] == "disponivel"]
                if len(alvo) != len(p["p_ids"]):
                    raise Exception("ESTANDE_INDISPONIVEL")
                for e in alvo:
                    e["status"] = "reservado"
                return True
            return _Rpc(f)
        if nome == "liberar_estande_se_livre":
            def f():
                i = p["p_id"]
                if any(r["estande_id"] == i and r["status"] in ("pendente", "em_atendimento", "confirmada") for r in self.tabelas.get("reservas", [])):
                    return False
                if any(x["status"] in ("rascunho", "aguardando_aprovacao", "aprovada", "enviada", "aceita") and (x.get("estande_id") == i or i in (x.get("estandes_adicionais") or []))
                       for x in self.tabelas.get("propostas", [])):
                    return False
                for e in est:
                    if e["id"] == i and e["status"] in ("reservado", "vendido"):
                        e["status"] = "disponivel"
                return True
            return _Rpc(f)
        if nome == "atribuir_numero_contrato":
            def f():
                pr = next(x for x in self.tabelas["propostas"] if x["id"] == p["p_proposta"])
                if pr.get("numero_contrato"):
                    return pr["numero_contrato"]
                nums = self.tabelas.setdefault("contrato_numeracao", [])
                linha = next((n for n in nums if n["edicao_id"] == pr["edicao_id"]), None)
                if not linha:
                    linha = {"edicao_id": pr["edicao_id"], "ultimo_numero": 0}
                    nums.append(linha)
                linha["ultimo_numero"] += 1
                pr["numero_contrato"] = linha["ultimo_numero"]
                return linha["ultimo_numero"]
            return _Rpc(f)
        raise ValueError(nome)
