"""PDF da proposta (fpdf2). Quebra de linha automática e texto seguro para a fonte."""
from datetime import date, timedelta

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


def para_data(v) -> date:
    return v if isinstance(v, date) else date.fromisoformat(str(v)[:10])


def _data_extenso(d) -> str:
    return f"{d.day} de {MESES[d.month - 1]} de {d.year}"


def _clausula(pdf: _Pdf, titulo: str, texto: str):
    pdf.ln(2)
    pdf.set_font("Helvetica", "B", 10)
    pdf.set_text_color(*MARINHO)
    if titulo:
        pdf.multi_cell(0, 6, T(titulo), new_x="LMARGIN", new_y="NEXT")
    pdf.set_text_color(20, 26, 51)
    pdf.set_font("Helvetica", "", 9.5)
    if texto:
        pdf.multi_cell(0, 5.2, T(texto), align="J", new_x="LMARGIN", new_y="NEXT")


def _assinatura(pdf: _Pdf, x: float, y: float, linha1: str, linha2: str = ""):
    pdf.line(x, y, x + 82, y)
    pdf.set_xy(x, y + 1)
    pdf.set_font("Helvetica", "B", 8.5)
    pdf.cell(82, 4.5, T(linha1), align="C", new_x="LEFT", new_y="NEXT")
    if linha2:
        pdf.set_font("Helvetica", "", 8)
        pdf.cell(82, 4.5, T(linha2), align="C")


def _num_planta(codigo: str) -> str:
    """No banco os estandes são A-01..A-54 e B-01..B-36; na planta e no contrato, 01 a 90."""
    try:
        bloco, n = codigo.split("-")
        return f"{int(n) + (54 if bloco.upper() == 'B' else 0):02d}"
    except ValueError:
        return codigo


def pdf_contrato(p: dict, edicao: dict, meios: dict, parcelas: list[dict], numero: int, versao: int) -> bytes:
    """Modelo oficial do Sinduscon (contrato da Construsind 2026), preenchido com os dados da proposta."""
    from .util import _ate_mil, brl, data_br, extenso_reais
    ex, c = p["expositor"], p.get("cota") or {}
    rep = ex.get("representante") or {}
    end = ex.get("endereco") or {}
    endereco = ", ".join(x for x in [end.get("logradouro"), end.get("numero"), end.get("complemento"), end.get("bairro")] if x)
    cidade = " - ".join(x for x in [end.get("cidade"), end.get("uf")] if x)
    pj = ex.get("tipo_pessoa") == "pj"
    nome_feira = edicao["nome"].upper()

    pdf = _Pdf(f"Contrato nº {numero:03d}/{edicao['ano']} - versão {versao}")
    pdf.alias_nb_pages()
    pdf.add_page()
    pdf.set_font("Helvetica", "B", 12)
    pdf.set_text_color(*MARINHO)
    pdf.multi_cell(0, 6.5, T(f"CONTRATO PARTICULAR DE LOCAÇÃO DE ESTANDE DA FEIRA DA CONSTRUÇÃO CIVIL - {nome_feira}"), align="C", new_x="LMARGIN", new_y="NEXT")
    pdf.set_font("Helvetica", "", 8)
    pdf.set_text_color(110, 116, 140)
    pdf.cell(0, 5, T(f"Contrato nº {numero:03d}/{edicao['ano']} - proposta nº {p.get('numero_exibicao', '')}"), align="C", new_x="LMARGIN", new_y="NEXT")
    pdf.set_text_color(20, 26, 51)

    # Partes
    if pj:
        expositor = (f"{ex['razao_social'].upper()}, inscrita no CNPJ sob o nº {doc_fmt(ex.get('documento')) or '____________'}, "
                     f"estabelecida à {endereco or '______________________________'}, na cidade de {cidade or '____________'}")
        if rep.get("nome"):
            expositor += f", por seu representante legal abaixo assinado, {rep['nome'].upper()}" + (f", inscrito no CPF {doc_fmt(rep.get('cpf'))}" if rep.get("cpf") else "")
    else:
        expositor = (f"{ex['razao_social'].upper()}, inscrito(a) no CPF sob o nº {doc_fmt(ex.get('documento')) or '____________'}, "
                     f"residente à {endereco or '______________________________'}, na cidade de {cidade or '____________'}")
    pdf.ln(3)
    pdf.set_font("Helvetica", "", 9.5)
    pdf.multi_cell(0, 5.2, T(
        "Instrumento particular de Contrato, que entre si fazem de um lado o SINDICATO DAS INDÚSTRIAS DA CONSTRUÇÃO CIVIL DE MOSSORÓ - SINDUSCON, "
        "pessoa jurídica de direito privado, inscrita no CNPJ sob o nº 40.772.410/0001-75, com endereço à Av. João da Escóssia, nº 3375, sala 4, "
        f"bairro Nova Betânia, Mossoró/RN, doravante denominada de ORGANIZADORA e, do outro lado, {expositor}, "
        "doravante denominado de EXPOSITOR, tem justo e contratado entre si:"), align="J", new_x="LMARGIN", new_y="NEXT")

    # 1. Objeto
    est = p.get("estandes", [])
    area = sum(float(e["area_m2"]) for e in est)
    nums = ", ".join(_num_planta(e["codigo"]) for e in est)
    d1, d2 = para_data(edicao["data_inicio"]), para_data(edicao["data_fim"])
    dias = [d1 + timedelta(days=k) for k in range((d2 - d1).days + 1)]
    periodo = (", ".join(str(d.day) for d in dias[:-1]) + f" e {dias[-1].day}" if len(dias) > 1 else str(d1.day)) + f" de {MESES[d2.month - 1]} de {d2.year}"
    local = ", ".join(x for x in [edicao.get("local"), edicao.get("cidade")] if x) or "Requinte Buffet, em Mossoró-RN"
    if est:
        a = int(area) if area == int(area) else area
        area_txt = f"{a} m² ({_ate_mil(int(area)).title()} Metros Quadrados)" if a == int(area) else f"{area:.2f} m²".replace(".", ",")
        obj = f"uma área de {area_txt} representados pelo(s) estande(s) nº {nums}"
    else:
        obj = f"a participação na cota {c.get('nome', '')}"
    extras = [i["texto"] for i in c.get("itens", []) if i.get("incluso") and "estande" not in i["texto"].lower()]
    texto1 = (f"A ORGANIZADORA cede ao EXPOSITOR acima qualificado, {obj}, para expor seus produtos e serviços na FEIRA DA CONSTRUÇÃO CIVIL - "
              f"{nome_feira}, que se realizará no período de {periodo}, no {local}.")
    if extras:
        texto1 += f" Integram ainda a participação, conforme a cota {c.get('nome', '')}: " + "; ".join(extras) + "."
    _clausula(pdf, "", "1. " + texto1)

    # 2. Valor e pagamento
    total = p["valor_proposto"]
    n = len(parcelas)
    meios_txt = " e ".join(dict.fromkeys(meios.get(x["meio"], x["meio"]) for x in parcelas)) or "forma combinada"
    venc = ", ".join(data_br(x["vencimento"]) for x in parcelas)
    if n <= 1:
        forma = f"pagamento em parcela única através de {meios_txt}" + (f", com vencimento para {venc}" if venc else "")
    else:
        iguais = len({str(x["valor"]) for x in parcelas}) == 1
        forma = (f"parcelamento em {n} ({_ate_mil(n).upper()}) PARCELAS {'iguais ' if iguais else ''}através de {meios_txt}, com vencimento para {venc}")
        if not iguais:
            forma += " (" + "; ".join(f"{x['descricao']}: {brl(x['valor'])}" for x in parcelas) + ")"
    _clausula(pdf, "", f"2. A ORGANIZADORA receberá pela locação desse(s) estande(s) a importância de {brl(total)} ({extenso_reais(total).upper()}), "
                          f"utilizando como forma de pagamento, {forma}.")

    _clausula(pdf, "3. DAS OBRIGAÇÕES", "")
    _clausula(pdf, "3.1. DA ORGANIZADORA:", (
        "a) Disponibilizar para o EXPOSITOR, durante o período do evento, o estande descrito na cláusula 1, conforme localização específica na planta "
        "do local e que será montado por empresa contratada pela ORGANIZADORA, na área da exposição da feira, para a promoção dos produtos e/ou serviços do EXPOSITOR.\n"
        "b) Disponibilizar para o EXPOSITOR, no dia anterior ao início da feira, o espaço do estande para decoração e arrumação, a ser efetuada pelo "
        "EXPOSITOR, assumindo todos os custos daí decorrentes.\n"
        "c) Manter o local da feira sob vigilância antes e após o encerramento das atividades do dia, mediante segurança terceirizada.\n"
        "d) Promover ampla divulgação da feira em mídia local, redes sociais e etc."))
    _clausula(pdf, "3.2. DO EXPOSITOR:", (
        "a) Efetuar o pagamento do espaço do estande no prazo e na forma estabelecida neste instrumento de contrato.\n"
        "b) Cumprir com as orientações repassadas pela ORGANIZADORA durante o evento, acatando-as.\n"
        "c) Assumir toda e qualquer responsabilidade sobre danos causados por si ou seus prepostos, para outros expositores e para o local do evento, "
        "incluídos os danos decorrentes de construções efetivadas e ou por equipamentos ou materiais expostos."))
    _clausula(pdf, "4. DA VIGÊNCIA, CESSÃO E CANCELAMENTO:", (
        "a) O presente contrato é celebrado em caráter irrevogável, não se admitindo rescisão unilateral pelo EXPOSITOR, razão pela qual sua desistência, "
        "por qualquer motivo, não implicará na devolução das importâncias pagas, e não encerrará a obrigação de pagamento das parcelas ainda não "
        "adimplidas, que continuarão devidas à ORGANIZADORA.\n"
        "b) É vedado ao EXPOSITOR ceder ou transferir, de forma onerosa ou gratuita, os direitos e obrigações decorrentes deste contrato.\n"
        "c) Na hipótese de a feira, por qualquer motivo, não se realizar, a ORGANIZADORA promoverá a devolução dos valores pagos, sem qualquer reajuste "
        "e ou incidência de multa, no prazo de 30 (trinta) dias, contados da comunicação do cancelamento do evento."))
    _clausula(pdf, "5. DAS DISPOSIÇÕES GERAIS:", (
        "a) Todas as cláusulas deste contrato somente poderão ser alteradas por aditivo contratual.\n"
        "b) É proibida a apresentação de bandas nos estandes locados.\n"
        "c) É permitida ao EXPOSITOR a utilização de som ambiente desde que a prática não venha a prejudicar os demais, ou o som ambiente central da ORGANIZADORA.\n"
        "d) É vedada pelo EXPOSITOR a divulgação de produtos e ou serviços de terceiros, que não estejam participando do evento na condição de expositores.\n"
        "e) Logomarcas, placas e qualquer material alusivo do EXPOSITOR não podem ultrapassar as dimensões do estande.\n"
        "f) Será de responsabilidade única do EXPOSITOR, o ressarcimento de qualquer dano que venha a causar ao público, no local do evento devido à "
        "construção do estande, material em exposição ou demonstração de máquinas e equipamentos.\n"
        "g) É expressamente proibida a utilização de motores de combustão, bem como a utilização de produtos inflamáveis, dentro do local da feira."))
    _clausula(pdf, "6. DO FORO:", "As partes de comum acordo elegem para dirimir quaisquer litígios decorrentes deste contrato, o foro da comarca de Mossoró-RN.")

    pdf.ln(2)
    pdf.set_font("Helvetica", "", 9.5)
    pdf.multi_cell(0, 5.2, T("E por assim estarem justos e contratados, assinam as partes, o presente instrumento em duas vias de igual teor."), align="J", new_x="LMARGIN", new_y="NEXT")
    pdf.ln(2)
    pdf.cell(0, 6, T(f"Mossoró-RN, {_data_extenso(hoje())}."), new_x="LMARGIN", new_y="NEXT")
    if pdf.get_y() > 215:
        pdf.add_page()
    y = pdf.get_y() + 18
    _assinatura(pdf, 16, y, "SINDUSCON - CNPJ 40.772.410/0001-75", "ORGANIZADORA")
    _assinatura(pdf, 112, y, ex["razao_social"].upper()[:45], f"EXPOSITOR - {'CNPJ' if pj else 'CPF'} {doc_fmt(ex.get('documento'))}"[:48])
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
