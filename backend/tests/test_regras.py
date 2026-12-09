from decimal import Decimal

import pytest
from fastapi import HTTPException

from app import pagamento
from app.util import brl, cnpj_valido, cpf_valido, dinheiro, nome_titulo, texto_seguro

MEIOS = {"pix", "boleto", "ted", "permuta"}


@pytest.mark.parametrize("entrada,esperado", [("8.999", "8999.00"), ("8.999,00", "8999.00"), ("R$ 8.999", "8999.00"), (8999.5, "8999.50"), ("1.234,56", "1234.56")])
def test_dinheiro_br(entrada, esperado):
    assert dinheiro(entrada) == Decimal(esperado)


def test_brl():
    assert brl(1234.5) == "R$ 1.234,50"
    assert brl(6944357.74) == "R$ 6.944.357,74"


def test_documentos():
    assert cpf_valido("529.982.247-25") and not cpf_valido("111.111.111-11")
    assert cnpj_valido("11.222.333/0001-81") and not cnpj_valido("11.222.333/0001-80")


def test_texto():
    assert nome_titulo("MARIA DA SILVA") == "Maria da Silva"
    assert texto_seguro("Ação — “ok” 🚧") == 'Ação - "ok" '


def test_dividir_fecha_no_centavo():
    v = pagamento.dividir(Decimal("10000"), 3)
    assert sum(v) == Decimal("10000") and v[0] == Decimal("3333.34") and v[1] == Decimal("3333.33")


def test_plano_fecha():
    fp = {"componentes": [{"tipo": "entrada", "meio": "pix", "qtd": 1, "valor_total": "4.500,00", "primeiro_vencimento": "2026-12-20"},
                          {"tipo": "parcelas", "meio": "boleto", "qtd": 3, "valor_total": 10500, "primeiro_vencimento": "2027-01-10"}]}
    n = pagamento.normalizar(fp, 15000, MEIOS)
    parc = pagamento.gerar_parcelas(n)
    assert len(parc) == 4 and sum(Decimal(str(p["valor"])) for p in parc) == Decimal("15000")
    assert [p["vencimento"] for p in parc[1:]] == ["2027-01-10", "2027-02-10", "2027-03-10"]
    assert pagamento.resumo(n, {"pix": "PIX", "boleto": "Boleto"}) == "Entrada R$ 4.500,00 (PIX) + 3x de R$ 3.500,00 (Boleto)"


def test_plano_nao_fecha_explica_quanto_falta():
    fp = {"componentes": [{"tipo": "avista", "meio": "pix", "qtd": 1, "valor_total": 14000, "primeiro_vencimento": "2026-12-20"}]}
    with pytest.raises(HTTPException) as e:
        pagamento.normalizar(fp, 15000, MEIOS)
    assert "faltam R$ 1.000,00" in e.value.detail


def test_plano_bloqueia_ano_errado_e_meio_desconhecido():
    with pytest.raises(HTTPException, match="ano"):
        pagamento.normalizar({"componentes": [{"tipo": "avista", "meio": "pix", "qtd": 1, "valor_total": 1, "primeiro_vencimento": "0206-01-01"}]}, 1, MEIOS)
    with pytest.raises(HTTPException, match="como será pago"):
        pagamento.normalizar({"componentes": [{"tipo": "avista", "meio": "bitcoin", "qtd": 1, "valor_total": 1, "primeiro_vencimento": "2027-01-01"}]}, 1, MEIOS)


def test_valor_fora_da_tabela():
    with pytest.raises(HTTPException, match="dígito"):
        pagamento.checar_valor(1500, 15000, True)
    with pytest.raises(HTTPException, match="confirmo valor diferente"):
        pagamento.checar_valor(14000, 15000, False)
    pagamento.checar_valor(14000, 15000, True)


def test_somar_meses_fim_de_mes():
    from datetime import date
    assert pagamento.somar_meses(date(2027, 1, 31), 1) == date(2027, 2, 28)


def test_extenso():
    from app.util import extenso_reais
    assert extenso_reais(15000) == "quinze mil reais"
    assert extenso_reais(3500) == "três mil e quinhentos reais"
    assert extenso_reais(10000.5) == "dez mil reais e cinquenta centavos"
    assert extenso_reais(1) == "um real"
