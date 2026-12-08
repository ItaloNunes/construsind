"""Plano de pagamento estruturado: componentes que precisam fechar no centavo com o valor proposto.

forma_pagamento = {
  "componentes": [
    {"tipo": "entrada"|"parcelas"|"avista"|"permuta"|"outro", "meio": "pix", "qtd": 1,
     "valor_total": 3000.00, "primeiro_vencimento": "2027-01-10", "descricao": "opcional"}
  ],
  "observacoes": "...",
  "valor_tabela": 15000.00
}
"""
from datetime import date
from decimal import Decimal

from fastapi import HTTPException

from .util import brl, data_br, dinheiro

TIPOS = {"entrada": "Entrada", "parcelas": "Parcelas", "avista": "À vista", "permuta": "Permuta", "outro": "Outro"}
MAX_PARCELAS = 48


def _data(v, rotulo: str) -> date:
    try:
        d = date.fromisoformat(str(v)[:10])
    except ValueError:
        raise HTTPException(422, f"A data de {rotulo} não é válida. Use DD/MM/AAAA.")
    if not 2025 <= d.year <= 2030:
        raise HTTPException(422, f"Confira o ano da data de {rotulo} ({data_br(d)}).")
    return d


def somar_meses(d: date, n: int) -> date:
    m = d.month - 1 + n
    a, m = d.year + m // 12, m % 12 + 1
    dias = [31, 29 if a % 4 == 0 and (a % 100 or a % 400 == 0) else 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]
    return date(a, m, min(d.day, dias))


def dividir(total: Decimal, qtd: int) -> list[Decimal]:
    """Divide em parcelas iguais; os centavos que sobram vão para a primeira."""
    cent = int(total * 100)
    base, resto = divmod(cent, qtd)
    return [Decimal(base + (resto if i == 0 else 0)) / 100 for i in range(qtd)]


def normalizar(fp: dict, valor_proposto, meios_validos: set[str]) -> dict:
    comps = fp.get("componentes") or []
    if not comps:
        raise HTTPException(422, "Monte a forma de pagamento: adicione pelo menos uma linha (à vista, entrada, parcelas…).")
    if len(comps) > 12:
        raise HTTPException(422, "No máximo 12 linhas na forma de pagamento.")
    total = Decimal("0")
    saida = []
    for i, c in enumerate(comps, 1):
        tipo = c.get("tipo")
        if tipo not in TIPOS:
            raise HTTPException(422, f"Linha {i}: escolha o tipo (entrada, parcelas, à vista, permuta ou outro).")
        meio = c.get("meio")
        if meio not in meios_validos:
            raise HTTPException(422, f"Linha {i}: escolha como será pago (PIX, boleto, TED…).")
        qtd = int(c.get("qtd") or 1)
        if not 1 <= qtd <= MAX_PARCELAS:
            raise HTTPException(422, f"Linha {i}: a quantidade de parcelas vai de 1 a {MAX_PARCELAS}.")
        valor = dinheiro(c.get("valor_total"))
        if valor <= 0:
            raise HTTPException(422, f"Linha {i}: o valor precisa ser maior que zero.")
        venc = _data(c.get("primeiro_vencimento"), f"vencimento da linha {i}")
        total += valor
        saida.append({"tipo": tipo, "meio": meio, "qtd": qtd, "valor_total": float(valor),
                      "primeiro_vencimento": venc.isoformat(), "descricao": (c.get("descricao") or "").strip()[:120]})
    alvo = dinheiro(valor_proposto)
    if total != alvo:
        dif = alvo - total
        falta = f"faltam {brl(dif)}" if dif > 0 else f"sobram {brl(-dif)}"
        raise HTTPException(422, f"A forma de pagamento soma {brl(total)} e o valor proposto é {brl(alvo)}: {falta}. Ajuste para fechar no centavo.")
    return {"componentes": saida, "observacoes": (fp.get("observacoes") or "").strip()[:1000], "valor_tabela": fp.get("valor_tabela")}


def resumo(fp: dict, nomes_meios: dict[str, str] | None = None) -> str:
    nomes_meios = nomes_meios or {}
    partes = []
    for c in fp.get("componentes", []):
        meio = nomes_meios.get(c["meio"], c["meio"].upper())
        v = Decimal(str(c["valor_total"]))
        rot = TIPOS[c["tipo"]] if c["tipo"] != "parcelas" else ""
        if c["qtd"] == 1:
            partes.append(f"{rot or 'Parcela'} {brl(v)} ({meio})")
        else:
            valores = dividir(v, c["qtd"])
            txt = f"{c['qtd']}x de {brl(valores[-1])}" + (f" (1ª de {brl(valores[0])})" if valores[0] != valores[-1] else "")
            partes.append(f"{rot + ' ' if rot else ''}{txt} ({meio})".strip())
    return " + ".join(partes)


def gerar_parcelas(fp: dict) -> list[dict]:
    out, n = [], 0
    for c in fp.get("componentes", []):
        valores = dividir(Decimal(str(c["valor_total"])), c["qtd"])
        inicio = date.fromisoformat(c["primeiro_vencimento"])
        for i, v in enumerate(valores):
            n += 1
            base = c["descricao"] or ("Parcela" if c["tipo"] == "parcelas" else TIPOS[c["tipo"]])
            desc = base if c["qtd"] == 1 else f"{base} {i + 1}/{c['qtd']}"
            out.append({"numero": n, "descricao": desc, "meio": c["meio"], "valor": float(v), "vencimento": somar_meses(inicio, i).isoformat()})
    return out


def checar_valor(valor_proposto, valor_tabela, confirmou: bool):
    vp, vt = dinheiro(valor_proposto), dinheiro(valor_tabela)
    if vt > 0:
        if vp < vt * Decimal("0.5") or vp > vt * Decimal("1.5"):
            raise HTTPException(422, f"O valor {brl(vp)} está muito longe da tabela ({brl(vt)}). Confira se não sobrou ou faltou um dígito.")
        if vp != vt and not confirmou:
            raise HTTPException(422, f"O valor é diferente da tabela ({brl(vt)}). Marque “confirmo valor diferente da tabela”.")
