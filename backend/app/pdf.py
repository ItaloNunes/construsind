"""PDF da proposta (fpdf2). Quebra de linha automática e texto seguro para a fonte."""
from fpdf import FPDF

from .util import brl, data_br, hoje, texto_seguro as T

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
    _linha(pdf, "CNPJ" if ex["tipo_pessoa"] == "pj" else "CPF", ex.get("documento") or "")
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
