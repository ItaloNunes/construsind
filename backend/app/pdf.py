"""PDF da proposta (fpdf2). Quebra de linha automática e texto seguro para a fonte."""
from fpdf import FPDF

from .util import brl, data_br, doc_fmt, hoje, texto_seguro as T

MARINHO = (11, 31, 85)
LARANJA = (255, 122, 0)
CINZA = (100, 110, 130)


class _Pdf(FPDF):
    def __init__(self, titulo: str):
        super().__init__(format="A4")
        self.titulo = titulo
        self.set_auto_page_break(True, 18)
        self.set_margins(16, 16, 16)

    def header(self):
        self.set_fill_color(*MARINHO)
        self.rect(0, 0, 210, 26, "F")
        self.set_fill_color(*LARANJA)
        self.rect(0, 26, 210, 1.6, "F")
        self.set_xy(16, 8)
        self.set_text_color(255, 255, 255)
        self.set_font("Helvetica", "B", 15)
        self.cell(120, 7, "CONSTRUSIND 2027")
        self.set_font("Helvetica", "", 10)
        self.set_xy(110, 8)
        self.cell(84, 7, T(self.titulo), align="R")
        self.set_xy(16, 15)
        self.set_font("Helvetica", "", 8.5)
        self.cell(0, 5, T("Feira da Construção Civil - Sinduscon Oeste RN"))
        self.set_y(34)
        self.set_text_color(20, 26, 51)

    def footer(self):
        self.set_y(-12)
        self.set_font("Helvetica", "", 8)
        self.set_text_color(*CINZA)
        self.cell(0, 5, T(f"Emitido em {data_br(hoje())} - página {self.page_no()}/{{nb}}"), align="C")


def _secao(pdf: _Pdf, titulo: str):
    pdf.ln(3)
    pdf.set_font("Helvetica", "B", 11)
    pdf.set_text_color(*MARINHO)
    pdf.cell(0, 7, T(titulo), new_x="LMARGIN", new_y="NEXT")
    pdf.set_draw_color(*LARANJA)
    pdf.line(16, pdf.get_y(), 194, pdf.get_y())
    pdf.ln(2)
    pdf.set_text_color(20, 26, 51)


def _linha(pdf: _Pdf, rotulo: str, valor):
    pdf.set_font("Helvetica", "B", 9.5)
    pdf.cell(48, 6, T(rotulo))
    pdf.set_font("Helvetica", "", 9.5)
    pdf.multi_cell(0, 6, T(valor) or "-", new_x="LMARGIN", new_y="NEXT")


def pdf_proposta(p: dict, edicao: dict, meios: dict) -> bytes:
    pdf = _Pdf(f"Proposta {p['numero_exibicao']}")
    pdf.alias_nb_pages()
    pdf.add_page()
    ex = p["expositor"]
    _secao(pdf, "Evento")
    _linha(pdf, "Feira", f"{edicao['nome']} - {data_br(edicao['data_inicio'])} a {data_br(edicao['data_fim'])}")
    _linha(pdf, "Local", f"{edicao.get('local') or ''}, {edicao.get('cidade') or ''}")

    _secao(pdf, "Contratante")
    _linha(pdf, "Razão social" if ex["tipo_pessoa"] == "pj" else "Nome", ex["razao_social"])
    if ex.get("nome_fantasia"):
        _linha(pdf, "Nome fantasia", ex["nome_fantasia"])
    _linha(pdf, "CNPJ" if ex["tipo_pessoa"] == "pj" else "CPF", doc_fmt(ex.get("documento")))
    end = ex.get("endereco") or {}
    _linha(pdf, "Endereço", ", ".join(x for x in [end.get("logradouro"), end.get("numero"), end.get("bairro"), end.get("cidade"), end.get("uf"), end.get("cep")] if x))
    _linha(pdf, "Contato", " - ".join(x for x in [ex.get("contato_nome"), ex.get("telefone"), ex.get("email")] if x))
    rep = ex.get("representante") or {}
    if rep.get("nome"):
        _linha(pdf, "Representante legal", f"{rep.get('nome')} - CPF {rep.get('cpf', '')} - {rep.get('cargo', '')}")

    _secao(pdf, "Participação")
    c = p.get("cota") or {}
    _linha(pdf, "Cota", f"{c.get('nome', '')} - {'Instituição parceira' if c.get('perfil') == 'instituicao' else 'Empresa expositora'}")
    if p.get("estandes"):
        pdf.set_font("Helvetica", "B", 9)
        pdf.set_fill_color(240, 242, 248)
        for txt, w in (("Estande", 50), ("Local", 70), ("Área", 58)):
            pdf.cell(w, 7, T(txt), border=0, fill=True)
        pdf.ln()
        pdf.set_font("Helvetica", "", 9)
        for e in p["estandes"]:
            pdf.cell(50, 6, T(e["codigo"]))
            pdf.cell(70, 6, T(f"{e.get('setor') or ''} - piso {e['piso']}"))
            pdf.cell(58, 6, T(f"{float(e['area_m2']):.2f} m²".replace(".", ",")), new_x="LMARGIN", new_y="NEXT")
        pdf.set_font("Helvetica", "B", 9)
        pdf.cell(120, 6, T(f"Total: {len(p['estandes'])} estande(s)"))
        pdf.cell(58, 6, T(f"{sum(float(e['area_m2']) for e in p['estandes']):.2f} m²".replace(".", ",")), new_x="LMARGIN", new_y="NEXT")
    if c.get("itens"):
        pdf.ln(1)
        pdf.set_font("Helvetica", "", 9)
        incl = [i["texto"] for i in c["itens"] if i.get("incluso")]
        pdf.multi_cell(0, 5, T("Inclui: " + "; ".join(incl) + "."), new_x="LMARGIN", new_y="NEXT")

    _secao(pdf, "Valores e forma de pagamento")
    _linha(pdf, "Valor de tabela", brl(p["valor_tabela"]))
    _linha(pdf, "Valor proposto", brl(p["valor_proposto"]))
    if p.get("desconto_motivo"):
        _linha(pdf, "Desconto", f"{brl(p.get('desconto_valor') or 0)} - {p['desconto_motivo']}")
    _linha(pdf, "Resumo", p.get("resumo_pagamento") or "")
    for comp in (p.get("forma_pagamento") or {}).get("componentes", []):
        _linha(pdf, f"  {comp['tipo'].capitalize()}", f"{comp['qtd']}x - total {brl(comp['valor_total'])} - {meios.get(comp['meio'], comp['meio'])} - 1º vencimento {data_br(comp['primeiro_vencimento'])}")
    obs = (p.get("forma_pagamento") or {}).get("observacoes")
    if obs:
        _linha(pdf, "Observações", obs)

    _secao(pdf, "Responsável comercial")
    _linha(pdf, "Corretor", p.get("corretor_nome") or "")

    pdf.ln(16)
    y = pdf.get_y()
    for x, rot in ((16, "Contratante"), (112, "Construsind / Sinduscon Oeste RN")):
        pdf.line(x, y, x + 82, y)
        pdf.set_xy(x, y + 1)
        pdf.set_font("Helvetica", "", 8.5)
        pdf.cell(82, 5, T(rot), align="C")
    return bytes(pdf.output())


MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"]


def _data_extenso(d) -> str:
    return f"{d.day} de {MESES[d.month - 1]} de {d.year}"


def _clausula(pdf: _Pdf, titulo: str, texto: str):
    pdf.ln(2)
    pdf.set_font("Helvetica", "B", 10)
    pdf.set_text_color(*MARINHO)
    pdf.multi_cell(0, 6, T(titulo), new_x="LMARGIN", new_y="NEXT")
    pdf.set_text_color(20, 26, 51)
    pdf.set_font("Helvetica", "", 9.5)
    pdf.multi_cell(0, 5.2, T(texto), align="J", new_x="LMARGIN", new_y="NEXT")


def _assinatura(pdf: _Pdf, x: float, y: float, linha1: str, linha2: str = ""):
    pdf.line(x, y, x + 82, y)
    pdf.set_xy(x, y + 1)
    pdf.set_font("Helvetica", "B", 8.5)
    pdf.cell(82, 4.5, T(linha1), align="C", new_x="LEFT", new_y="NEXT")
    if linha2:
        pdf.set_font("Helvetica", "", 8)
        pdf.cell(82, 4.5, T(linha2), align="C")


def pdf_contrato(p: dict, edicao: dict, meios: dict, parcelas: list[dict], numero: int, versao: int) -> bytes:
    """MODELO PROVISÓRIO: troque o texto das cláusulas pelo modelo jurídico oficial do Sinduscon Oeste RN."""
    from .util import brl, data_br, extenso_reais
    ex, c = p["expositor"], p.get("cota") or {}
    rep = ex.get("representante") or {}
    end = ex.get("endereco") or {}
    endereco = ", ".join(x for x in [end.get("logradouro"), end.get("numero"), end.get("bairro"), end.get("cidade"), end.get("uf"), end.get("cep")] if x)
    pdf = _Pdf(f"Contrato nº {numero} - versão {versao}")
    pdf.alias_nb_pages()
    pdf.add_page()
    pdf.set_font("Helvetica", "B", 13)
    pdf.set_text_color(*MARINHO)
    pdf.multi_cell(0, 7, T(f"CONTRATO Nº {numero:03d}/{edicao['ano']} DE PARTICIPAÇÃO NA {edicao['nome'].upper()}"), align="C", new_x="LMARGIN", new_y="NEXT")
    pdf.set_font("Helvetica", "I", 8)
    pdf.set_text_color(200, 90, 0)
    pdf.cell(0, 5, T("Modelo provisório - sujeito à revisão jurídica do Sinduscon Oeste RN"), align="C", new_x="LMARGIN", new_y="NEXT")
    pdf.set_text_color(20, 26, 51)

    estandes = ", ".join(e["codigo"] for e in p.get("estandes", [])) or "conforme cota contratada"
    area = sum(float(e["area_m2"]) for e in p.get("estandes", []))
    incl = "; ".join(i["texto"] for i in c.get("itens", []) if i.get("incluso"))
    parc_txt = "\n".join(f"  - {x['descricao']}: {brl(x['valor'])}, vencimento em {data_br(x['vencimento'])}, via {meios.get(x['meio'], x['meio'])}" for x in parcelas)

    _clausula(pdf, "PARTES", (
        "CONTRATADA: SINDICATO DAS INDÚSTRIAS DA CONSTRUÇÃO CIVIL DE MOSSORÓ (SINDUSCON OESTE RN), realizador da Construsind, inscrito no CNPJ sob o nº 40.772.410/0001-75, "
        "com sede em ______________________________, Mossoró/RN, neste ato representado na forma de seu estatuto.\n"
        f"CONTRATANTE: {ex['razao_social']}, inscrita no {'CNPJ' if ex['tipo_pessoa'] == 'pj' else 'CPF'} sob o nº {doc_fmt(ex.get('documento')) or '____________'}, "
        f"com endereço em {endereco or '______________________________'}"
        + (f", neste ato representada por {rep.get('nome')}, CPF {rep.get('cpf', '')}, {rep.get('cargo', '')}" if rep.get("nome") else "") + "."))
    _clausula(pdf, "CLÁUSULA 1ª - DO OBJETO", (
        f"O presente contrato tem por objeto a participação da CONTRATANTE na {edicao['nome']}, a realizar-se de "
        f"{data_br(edicao['data_inicio'])} a {data_br(edicao['data_fim'])}, no {edicao.get('local') or ''}, {edicao.get('cidade') or ''}, "
        f"na cota {c.get('nome', '')} ({'instituição parceira' if c.get('perfil') == 'instituicao' else 'empresa expositora'}), "
        f"com direito a: {incl or 'itens da cota contratada'}. Estande(s): {estandes}"
        + (f", com área total de {area:.2f} m²".replace(".", ",") if area else "") + "."))
    _clausula(pdf, "CLÁUSULA 2ª - DO VALOR E DA FORMA DE PAGAMENTO", (
        f"Pela participação, a CONTRATANTE pagará o valor total de {brl(p['valor_proposto'])} ({extenso_reais(p['valor_proposto'])}), "
        f"da seguinte forma: {p.get('resumo_pagamento') or ''}.\n{parc_txt}"))
    _clausula(pdf, "CLÁUSULA 3ª - DAS OBRIGAÇÕES DA CONTRATADA", (
        "Disponibilizar o(s) estande(s) e os itens da cota contratada; divulgar a feira e a marca da CONTRATANTE conforme a cota; "
        "zelar pela organização, limpeza e segurança das áreas comuns durante o evento."))
    _clausula(pdf, "CLÁUSULA 4ª - DAS OBRIGAÇÕES DA CONTRATANTE", (
        "Efetuar os pagamentos nas datas acordadas; ocupar o estande nos horários de funcionamento da feira; respeitar o regulamento "
        "do evento e as normas de segurança; responder por seus produtos, equipe, decoração e por eventuais danos causados ao espaço."))
    _clausula(pdf, "CLÁUSULA 5ª - DO ATRASO", (
        "O atraso no pagamento de qualquer parcela sujeitará a CONTRATANTE a multa de 2% (dois por cento) sobre o valor em atraso e "
        "juros de 1% (um por cento) ao mês, podendo a CONTRATADA suspender a liberação do estande até a regularização."))
    _clausula(pdf, "CLÁUSULA 6ª - DA DESISTÊNCIA", (
        "A desistência deverá ser comunicada por escrito. As condições de devolução de valores pagos seguirão o regulamento da "
        f"{edicao['nome']}."))
    _clausula(pdf, "CLÁUSULA 7ª - DO FORO", "Fica eleito o foro da Comarca de Mossoró/RN para dirimir quaisquer dúvidas oriundas deste contrato.")

    pdf.ln(4)
    pdf.set_font("Helvetica", "", 9.5)
    pdf.cell(0, 6, T(f"{edicao.get('cidade') or 'Mossoró/RN'}, {_data_extenso(hoje())}."), new_x="LMARGIN", new_y="NEXT")
    if pdf.get_y() > 220:
        pdf.add_page()
    y = pdf.get_y() + 18
    _assinatura(pdf, 16, y, "SINDUSCON OESTE RN", "CONTRATADA")
    _assinatura(pdf, 112, y, ex["razao_social"][:45], (rep.get("nome") or "CONTRATANTE")[:45])
    y += 26
    _assinatura(pdf, 16, y, "Testemunha 1", "Nome / CPF")
    _assinatura(pdf, 112, y, "Testemunha 2", "Nome / CPF")
    return bytes(pdf.output())


def pdf_recibo(parcela: dict, p: dict, edicao: dict, meios: dict) -> bytes:
    from .util import brl, data_br, extenso_reais
    ex = p["expositor"]
    valor = parcela.get("valor_pago") or parcela["valor"]
    pdf = _Pdf(f"Recibo - proposta {p['numero_exibicao']}")
    pdf.alias_nb_pages()
    pdf.add_page()
    pdf.set_font("Helvetica", "B", 18)
    pdf.set_text_color(*MARINHO)
    pdf.cell(120, 10, "RECIBO")
    pdf.set_text_color(*LARANJA)
    pdf.cell(0, 10, T(brl(valor)), align="R", new_x="LMARGIN", new_y="NEXT")
    pdf.set_text_color(20, 26, 51)
    pdf.ln(6)
    pdf.set_font("Helvetica", "", 11)
    texto = (f"Recebemos de {ex['razao_social']}, {'CNPJ' if ex['tipo_pessoa'] == 'pj' else 'CPF'} nº {doc_fmt(ex.get('documento')) or '____________'}, "
             f"a importância de {brl(valor)} ({extenso_reais(valor)}), referente a {parcela['descricao']} da participação na "
             f"{edicao['nome']} ({p.get('rotulo') or ''}, proposta nº {p['numero_exibicao']}), paga em {data_br(parcela.get('pago_em'))} "
             f"via {meios.get(parcela['meio'], parcela['meio'])}.")
    pdf.multi_cell(0, 7, T(texto), align="J", new_x="LMARGIN", new_y="NEXT")
    pdf.ln(4)
    pdf.cell(0, 7, T("Para clareza, firmamos o presente recibo."), new_x="LMARGIN", new_y="NEXT")
    pdf.ln(2)
    pdf.cell(0, 7, T(f"{edicao.get('cidade') or 'Mossoró/RN'}, {_data_extenso(hoje())}."), new_x="LMARGIN", new_y="NEXT")
    _assinatura(pdf, 64, pdf.get_y() + 30, "SINDUSCON OESTE RN", "Construsind - Financeiro")
    return bytes(pdf.output())
