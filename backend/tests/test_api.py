from tests.conftest import plano


def test_saude(cli):
    assert cli.get("/").json()["ok"]


def test_publico_e_lead(cli, db):
    f = cli.get("/publico/feira").json()
    assert f["estandes_disponiveis"] == 6 and len(f["cotas"]) == 3
    base = {"nome": "Maria Souza", "empresa": "Alfa", "telefone": "84999998888", "email": "m@alfa.com.br", "tempo_ms": 5000}
    r = cli.post("/publico/leads", json=base)
    assert r.status_code == 200 and r.json()["protocolo"].startswith("CS27-")
    assert cli.post("/publico/leads", json={**base, "tempo_ms": 500}).status_code == 422
    assert cli.post("/publico/leads", json={**base, "site": "spam"}).json()["protocolo"] == "—"
    assert cli.post("/publico/leads", json={**base, "email": "errado"}).status_code == 422
    for _ in range(5):
        cli.post("/publico/leads", json=base)
    assert cli.post("/publico/leads", json=base).status_code == 429
    assert len(db.tabelas["leads"]) == 4  # envio com erro também conta no limite


def test_login_bloqueio_e_troca_obrigatoria(cli, db, entrar):
    for _ in range(5):
        assert cli.post("/auth/login", json={"usuario": "joao", "senha": "errada"}).status_code == 401
    assert cli.post("/auth/login", json={"usuario": "joao", "senha": "Senha123"}).status_code == 429
    h = entrar("admin")
    novo = cli.post("/usuarios", headers=h, json={"nome": "pedro alves", "usuario": "pedro", "telefone": "(84) 98765-4321"}).json()
    assert novo["nome"] == "Pedro Alves" and novo["senha_customizada"] is False
    hp = entrar("pedro", "84987654321")
    assert cli.get("/expositores", headers=hp).status_code == 428
    assert cli.post("/auth/trocar-senha", headers=hp, json={"senha_atual": "84987654321", "nova_senha": "84987654321"}).status_code == 422
    assert cli.post("/auth/trocar-senha", headers=hp, json={"senha_atual": "84987654321", "nova_senha": "NovaSenha9"}).status_code == 200
    hp = entrar("pedro", "NovaSenha9")
    r = cli.get("/expositores", headers=hp)
    assert r.status_code == 428 and "cadastro" in r.json()["detail"]
    assert cli.post("/auth/completar-cadastro", headers=hp, json={"nome": "Pedro Alves", "cpf_cnpj": "529.982.247-25", "telefone": "84987654321", "pix": "pedro@pix", "aceite_sigilo": True}).status_code == 200
    assert cli.get("/expositores", headers=hp).status_code == 200


def test_papeis(cli, entrar):
    hc, hs = entrar("joao"), entrar("sind")
    assert cli.get("/usuarios", headers=hc).status_code == 403
    assert cli.get("/logs", headers=hs).status_code == 403
    assert cli.get("/visao-geral", headers=hs).status_code == 200
    assert cli.post("/expositores", headers=hs, json={"razao_social": "X Ltda"}).status_code == 403


def test_reserva_atomica(cli, db, entrar):
    s = db.semente
    a1 = s["estandes"]["A-01"]["id"]
    r = cli.post("/reservas", headers=entrar("joao"), json={"estande_id": a1, "cota_id": s["cotas"]["expositor-Ouro"]["id"]})
    assert r.status_code == 200 and r.json()["preco_congelado"]["valor"] == 15000
    r2 = cli.post("/reservas", headers=entrar("maria"), json={"estande_id": a1})
    assert r2.status_code == 409 and "outra pessoa" in r2.json()["detail"]
    # Maria não vê nem cancela a reserva do João
    assert cli.get("/reservas", headers=entrar("maria")).json() == []
    assert cli.post(f"/reservas/{r.json()['id']}/cancelar", headers=entrar("maria")).status_code == 403
    assert cli.post(f"/reservas/{r.json()['id']}/cancelar", headers=entrar("joao")).status_code == 200
    assert next(e for e in db.tabelas["estandes"] if e["id"] == a1)["status"] == "disponivel"


def test_queda_depois_de_travar_desfaz(cli, db, entrar):
    a2 = db.semente["estandes"]["A-02"]["id"]
    db.falhar_em = ("reservas", "insert")
    r = cli.post("/reservas", headers=entrar("joao"), json={"estande_id": a2})
    assert r.status_code == 503
    assert next(e for e in db.tabelas["estandes"] if e["id"] == a2)["status"] == "disponivel"


def _proposta(cli, db, h, expositor, extra=None, **kw):
    s = db.semente
    corpo = {"expositor_id": expositor["id"], "cota_id": s["cotas"]["expositor-Ouro"]["id"], "estande_id": s["estandes"]["A-03"]["id"],
             "valor_proposto": 15000, "forma_pagamento": plano(15000), **kw}
    if extra:
        corpo["estandes_adicionais"] = extra
    return cli.post("/propostas", headers=h, json=corpo)


def test_proposta_fluxo_completo(cli, db, entrar, expositor):
    s = db.semente
    hj, ha = entrar("joao"), entrar("admin")
    a4 = s["estandes"]["A-04"]["id"]
    # valor de tabela soma o adicional; plano precisa fechar com 30.000
    r = _proposta(cli, db, hj, expositor, extra=[a4], valor_proposto=14000, forma_pagamento=plano(14000))
    assert r.status_code == 422 and "longe da tabela" in r.json()["detail"]
    r = _proposta(cli, db, hj, expositor, extra=[a4], valor_proposto=30000, forma_pagamento=plano(29000))
    assert r.status_code == 422 and "faltam R$ 1.000,00" in r.json()["detail"]
    r = _proposta(cli, db, hj, expositor, extra=[a4], valor_proposto=30000, forma_pagamento=plano(30000), enviar=True)
    assert r.status_code == 422 and "Confirme" in r.json()["detail"]
    r = _proposta(cli, db, hj, expositor, extra=[a4], valor_proposto=30000, forma_pagamento=plano(30000), enviar=True, confirmacao_final=True)
    assert r.status_code == 200, r.text
    p = r.json()
    assert p["status"] == "aguardando_aprovacao" and p["valor_tabela"] == 30000
    status = {e["codigo"]: e["status"] for e in db.tabelas["estandes"]}
    assert status["A-03"] == status["A-04"] == "reservado"

    det = cli.get(f"/propostas/{p['id']}", headers=ha).json()
    assert det["rotulo"] == "ESTANDE A-03 + ESTANDE A-04"
    assert "Falta o representante legal da empresa" in det["pendencias"]
    assert cli.get(f"/propostas/{p['id']}", headers=entrar("maria")).status_code == 403

    # correção pelo financeiro cria v2 e registra antes/depois
    novo_plano = {"componentes": [{"tipo": "avista", "meio": "pix", "qtd": 1, "valor_total": 30000, "primeiro_vencimento": "2027-01-05"}]}
    r = cli.post(f"/propostas/{p['id']}/corrigir", headers=ha, json={"motivo": "Cliente pediu à vista", "forma_pagamento": novo_plano})
    assert r.json()["versao"] == 2
    assert db.tabelas["propostas_versoes"][0]["versao"] == 1

    assert cli.post(f"/propostas/{p['id']}/aprovar", headers=hj).status_code == 403
    assert cli.post(f"/propostas/{p['id']}/aprovar", headers=ha).status_code == 200
    status = {e["codigo"]: e["status"] for e in db.tabelas["estandes"]}
    assert status["A-03"] == status["A-04"] == "vendido"
    parc = cli.get("/parcelas", headers=ha).json()
    assert len(parc) == 1 and parc[0]["valor"] == 30000

    # baixa, visão geral e contrato numerado uma vez só
    assert cli.post(f"/parcelas/{parc[0]['id']}/baixar", headers=ha, json={"pago_em": "2026-12-01", "valor_pago": "30.000,00"}).status_code == 200
    vg = cli.get("/visao-geral", headers=ha).json()
    assert vg["recebido"] == 30000 and vg["estandes"]["vendido"] == 2
    n1 = cli.post(f"/propostas/{p['id']}/aceite", headers=ha).json()["numero_contrato"]
    assert n1 == 1
    # cancelar venda com parcela paga é barrado; depois do estorno libera os dois estandes
    assert cli.post(f"/propostas/{p['id']}/cancelar", headers=ha, json={"motivo": "desistiu"}).status_code == 409
    cli.post(f"/parcelas/{parc[0]['id']}/estornar", headers=ha)
    assert cli.post(f"/propostas/{p['id']}/cancelar", headers=ha, json={"motivo": "desistiu"}).status_code == 200
    status = {e["codigo"]: e["status"] for e in db.tabelas["estandes"]}
    assert status["A-03"] == status["A-04"] == "disponivel"
    assert any("Aprovou a proposta" in l["descricao"] for l in db.tabelas["logs_auditoria"])


def test_estande_ocupado_na_proposta(cli, db, entrar, expositor):
    hj = entrar("joao")
    assert _proposta(cli, db, hj, expositor).status_code == 200
    r = _proposta(cli, db, entrar("admin"), expositor)
    assert r.status_code == 409


def test_valor_diferente_exige_confirmacao(cli, db, entrar, expositor):
    hj = entrar("joao")
    r = _proposta(cli, db, hj, expositor, valor_proposto=14000, forma_pagamento=plano(14000))
    assert r.status_code == 422 and "confirmo" in r.json()["detail"]
    r = _proposta(cli, db, hj, expositor, valor_proposto=14000, forma_pagamento=plano(14000), confirmo_valor_diferente=True)
    assert r.status_code == 200


def test_expiracao_libera_rascunho(cli, db, entrar, expositor):
    p = _proposta(cli, db, entrar("joao"), expositor).json()
    for r in db.tabelas["reservas"]:
        r["expira_em"] = "2020-01-01T00:00:00+00:00"
    assert cli.post("/manutencao/expirar-reservas", headers=entrar("admin")).json()["expiradas"] == 1
    assert next(x for x in db.tabelas["propostas"] if x["id"] == p["id"])["status"] == "cancelada"
    assert all(e["status"] == "disponivel" for e in db.tabelas["estandes"])


def test_aguardando_aprovacao_nao_expira(cli, db, entrar, expositor):
    _proposta(cli, db, entrar("joao"), expositor, enviar=True, confirmacao_final=True)
    for r in db.tabelas["reservas"]:
        r["expira_em"] = "2020-01-01T00:00:00+00:00"
    assert cli.post("/manutencao/expirar-reservas", headers=entrar("admin")).json()["expiradas"] == 0


def test_documento_e_pdf(cli, db, entrar, expositor):
    hj = entrar("joao")
    p = _proposta(cli, db, hj, expositor).json()
    r = cli.post(f"/propostas/{p['id']}/documentos", headers=hj, data={"tipo": "cartao_cnpj"}, files={"arquivo": ("cnpj.pdf", b"%PDF-1.4 teste", "application/pdf")})
    assert r.status_code == 200
    r = cli.post(f"/propostas/{p['id']}/documentos", headers=hj, data={"tipo": "comprovante_pagamento"}, files={"arquivo": ("c.pdf", b"x", "application/pdf")})
    assert r.status_code == 409
    pdf = cli.get(f"/propostas/{p['id']}/pdf", headers=hj)
    assert pdf.status_code == 200 and pdf.content[:4] == b"%PDF"


def test_portal_expositor(cli, db, entrar, expositor):
    ha = entrar("admin")
    p = _proposta(cli, db, ha, expositor).json()
    cli.post(f"/propostas/{p['id']}/aprovar", headers=ha)
    ac = cli.post(f"/expositores/{expositor['id']}/acesso-portal", headers=ha).json()
    t = cli.post("/portal/login", json={"usuario": ac["login"], "senha": ac["senha_provisoria"]}).json()["token"]
    m = cli.get("/portal/minhas", headers={"Authorization": f"Bearer {t}"}).json()
    assert m["contratacoes"][0]["estandes"] == "ESTANDE A-03" and len(m["contratacoes"][0]["parcelas"]) == 4
    # token do portal não abre o painel
    assert cli.get("/visao-geral", headers={"Authorization": f"Bearer {t}"}).status_code == 403


def test_novo_meio_pagamento(cli, entrar):
    ha = entrar("admin")
    assert cli.post("/meios-pagamento", headers=ha, json={"codigo": "cartao credito", "nome": "Cartão de crédito"}).status_code == 200
    assert any(m["codigo"] == "cartao_credito" for m in cli.get("/meios-pagamento", headers=ha).json())


def test_contrato_e_recibo(cli, db, entrar, expositor):
    ha = entrar("admin")
    p = _proposta(cli, db, ha, expositor).json()
    assert cli.post(f"/propostas/{p['id']}/contrato", headers=ha).status_code == 409   # ainda não aprovada
    cli.post(f"/propostas/{p['id']}/aprovar", headers=ha)
    r1 = cli.post(f"/propostas/{p['id']}/contrato", headers=ha)
    r2 = cli.post(f"/propostas/{p['id']}/contrato", headers=ha)
    assert r1.status_code == 200 and r1.content[:4] == b"%PDF"
    em = db.tabelas["contratos_emissoes"]
    assert [(e["numero"], e["versao"]) for e in em] == [(1, 1), (1, 2)]   # mesmo número, nova versão
    parc = sorted(db.tabelas["parcelas"], key=lambda x: x["numero"])[0]
    assert cli.get(f"/parcelas/{parc['id']}/recibo", headers=ha).status_code == 409   # não paga
    cli.post(f"/parcelas/{parc['id']}/baixar", headers=ha, json={"pago_em": "2026-12-01", "valor_pago": parc["valor"]})
    rec = cli.get(f"/parcelas/{parc['id']}/recibo", headers=ha)
    assert rec.status_code == 200 and rec.content[:4] == b"%PDF"
    assert cli.post(f"/propostas/{p['id']}/contrato", headers=entrar("joao")).status_code == 403
    open("/tmp/contrato_teste.pdf", "wb").write(r1.content); open("/tmp/recibo_teste.pdf", "wb").write(rec.content)


def test_portal_baixa_contrato_e_recibo(cli, db, entrar, expositor):
    ha = entrar("admin")
    p = _proposta(cli, db, ha, expositor).json()
    cli.post(f"/propostas/{p['id']}/aprovar", headers=ha)
    r0 = cli.post(f"/expositores/{expositor["id"]}/acesso-portal", headers=ha)
    assert r0.status_code == 200, r0.text
    senha, login = r0.json()["senha_provisoria"], r0.json()["login"]
    hp = {"Authorization": "Bearer " + cli.post("/portal/login", json={"usuario": login, "senha": senha}).json()["token"]}
    assert cli.get(f"/portal/propostas/{p['id']}/contrato", headers=hp).status_code == 404   # ainda não emitido
    cli.post(f"/propostas/{p['id']}/contrato", headers=ha)
    r = cli.get(f"/portal/propostas/{p['id']}/contrato", headers=hp)
    assert r.status_code == 200 and r.content[:4] == b"%PDF"
    assert len(db.tabelas["contratos_emissoes"]) == 1                                        # baixar não cria versão
    parc = sorted(db.tabelas["parcelas"], key=lambda x: x["numero"])[0]
    assert cli.get(f"/portal/parcelas/{parc['id']}/recibo", headers=hp).status_code == 409
    cli.post(f"/parcelas/{parc['id']}/baixar", headers=ha, json={"pago_em": "2026-12-01", "valor_pago": parc["valor"]})
    assert cli.get(f"/portal/parcelas/{parc['id']}/recibo", headers=hp).content[:4] == b"%PDF"
    assert cli.get(f"/portal/propostas/{p['id']}/contrato", headers=ha).status_code in (401, 403)  # token de equipe não serve


def test_reserva_pela_planta_vira_contato(cli, db):
    from app.routes import publico
    publico._janela.clear()
    r = cli.post("/publico/reserva-planta", json={"nome": "Ana", "telefone": "84999990000", "estandes": ["05", "06"], "tempo_ms": 4000})
    assert r.status_code == 200, r.text
    lead = db.tabelas["leads"][-1]
    assert lead["mensagem"].startswith("[Reserva pela planta]") and "05, 06" in lead["mensagem"]
    assert cli.post("/publico/reserva-planta", json={"nome": "Ana", "telefone": "84999990000", "estandes": [], "tempo_ms": 4000}).status_code == 422


def test_venda_express(cli, db, entrar):
    s, ha = db.semente, entrar("admin")
    a5, a6 = s["estandes"]["A-05"]["id"], s["estandes"]["A-06"]["id"]
    cota = s["cotas"]["expositor-Ouro"]["id"]
    novo = {"tipo_pessoa": "pj", "razao_social": "Construtora Lançamento Ltda", "documento": "11222333000181", "telefone": "84999998888",
            "email": "contato@lancamento.com", "endereco": {"logradouro": "Rua A", "numero": "1", "bairro": "Centro", "cidade": "Mossoró", "uf": "RN"},
            "representante": {"nome": "Ana Souza", "cpf": "52998224725"}}
    corpo = {"expositor": novo, "cota_id": cota, "estandes": [a5, a6], "valor_proposto": 30000, "forma_pagamento": plano(30000)}
    assert cli.post("/venda-express", headers=entrar("joao"), json=corpo).status_code == 403   # só admin
    r = cli.post("/venda-express", headers=ha, json={**corpo, "valor_proposto": 28000, "forma_pagamento": plano(28000)})
    assert r.status_code == 422 and "motivo" in r.json()["detail"]
    r = cli.post("/venda-express", headers=ha, json=corpo)
    assert r.status_code == 200, r.text
    out = r.json()
    assert out["contrato"] is True
    p = next(x for x in db.tabelas["propostas"] if x["id"] == out["proposta_id"])
    assert p["status"] == "aprovada"
    status = {e["codigo"]: e["status"] for e in db.tabelas["estandes"]}
    assert status["A-05"] == status["A-06"] == "vendido"
    assert len(db.tabelas["contratos_emissoes"]) == 1
    pdf = cli.get(f"/propostas/{out['proposta_id']}/contrato/ultimo", headers=ha)
    assert pdf.status_code == 200 and pdf.content[:4] == b"%PDF" and len(db.tabelas["contratos_emissoes"]) == 1
    # mesmo CNPJ de novo: reaproveita o cadastro em vez de duplicar
    r = cli.post("/venda-express", headers=ha, json={**corpo, "estandes": [s["estandes"]["A-01"]["id"]], "valor_proposto": 15000, "forma_pagamento": plano(15000)})
    assert r.status_code == 200, r.text
    assert sum(1 for x in db.tabelas["expositores"] if x["documento"] == "11222333000181") == 1


def test_contato_whatsapp_vira_lead(cli, db):
    corpo = {"nome": "carla dias", "telefone": "(84) 99876-5432", "empresa": "", "origem": "associado", "tempo_ms": 3000}
    assert cli.post("/publico/whatsapp", json={**corpo, "tempo_ms": 200}).status_code == 422
    assert cli.post("/publico/whatsapp", json={**corpo, "telefone": "123"}).status_code == 422
    r = cli.post("/publico/whatsapp", json=corpo)
    assert r.status_code == 200, r.text
    lead = db.tabelas["leads"][-1]
    assert lead["nome"] == "Carla Dias" and lead["empresa"] == "Não informada"
    assert lead["mensagem"].startswith("[WhatsApp]") and "associado" in lead["mensagem"]


def test_marcar_se_conversou_no_whatsapp(cli, db, entrar):
    cli.post("/publico/whatsapp", json={"nome": "Davi Lima", "telefone": "(84) 99876-5432", "origem": "rodape", "tempo_ms": 3000})
    lead = db.tabelas["leads"][-1]
    assert lead["status"] == "novo"
    r = cli.patch(f"/leads/{lead['id']}", headers=entrar("admin"), json={"whatsapp_conversou": True})
    assert r.status_code == 200, r.text
    assert lead["whatsapp_conversou"] is True and lead["status"] == "em_contato"
    cli.patch(f"/leads/{lead['id']}", headers=entrar("admin"), json={"whatsapp_conversou": False})
    assert lead["whatsapp_conversou"] is False


def test_criar_usuario_com_senha_inicial(cli, db, entrar):
    ha = entrar("admin")
    r = cli.post("/usuarios", headers=ha, json={"nome": "gabriela vilela", "usuario": "gabriela.vilela", "papel": "admin", "senha_inicial": "1234567"})
    assert r.status_code == 422
    r = cli.post("/usuarios", headers=ha, json={"nome": "gabriela vilela", "usuario": "gabriela.vilela", "papel": "admin", "senha_inicial": "12345678"})
    assert r.status_code == 200, r.text
    login = cli.post("/auth/login", json={"usuario": "gabriela.vilela", "senha": "12345678"})
    assert login.status_code == 200, login.text
    assert cli.post("/usuarios", headers=ha, json={"nome": "Sem Nada", "usuario": "sem.nada", "papel": "admin"}).status_code == 422
