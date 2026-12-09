"""Formatação e validação no padrão brasileiro."""
import re
import unicodedata
from datetime import date, datetime, timezone
from decimal import Decimal, ROUND_HALF_UP, InvalidOperation
from zoneinfo import ZoneInfo

from fastapi import HTTPException

FUSO = ZoneInfo("America/Sao_Paulo")


def agora() -> datetime:
    return datetime.now(timezone.utc)


def hoje() -> date:
    return datetime.now(FUSO).date()


def iso(d: datetime) -> str:
    return d.astimezone(timezone.utc).isoformat()


def para_dt(v) -> datetime:
    if isinstance(v, datetime):
        return v if v.tzinfo else v.replace(tzinfo=timezone.utc)
    return datetime.fromisoformat(str(v).replace("Z", "+00:00"))


def digitos(v: str | None) -> str:
    return re.sub(r"\D", "", v or "")


def dinheiro(v) -> Decimal:
    """Aceita 8999 / '8.999' / '8.999,00' / 'R$ 8.999' / 8999.5."""
    if isinstance(v, (int, float, Decimal)):
        return Decimal(str(v)).quantize(Decimal("0.01"), ROUND_HALF_UP)
    s = str(v or "").replace("R$", "").replace(" ", "").strip()
    if not s:
        raise HTTPException(422, "Informe um valor em reais.")
    if "," in s:
        s = s.replace(".", "").replace(",", ".")
    elif s.count(".") >= 1 and len(s.split(".")[-1]) == 3:
        s = s.replace(".", "")
    try:
        return Decimal(s).quantize(Decimal("0.01"), ROUND_HALF_UP)
    except InvalidOperation:
        raise HTTPException(422, f"Não entendi o valor “{v}”. Use o formato 1.234,56.")


def brl(v) -> str:
    d = Decimal(str(v)).quantize(Decimal("0.01"), ROUND_HALF_UP)
    inteiro, cent = f"{abs(d):.2f}".split(".")
    inteiro = f"{int(inteiro):,}".replace(",", ".")
    return f"{'-' if d < 0 else ''}R$ {inteiro},{cent}"


def data_br(v) -> str:
    if not v:
        return ""
    if isinstance(v, str):
        v = date.fromisoformat(v[:10])
    return v.strftime("%d/%m/%Y")


def cpf_valido(cpf: str) -> bool:
    c = digitos(cpf)
    if len(c) != 11 or c == c[0] * 11:
        return False
    for n in (9, 10):
        s = sum(int(c[i]) * (n + 1 - i) for i in range(n))
        if (s * 10 % 11) % 10 != int(c[n]):
            return False
    return True


def cnpj_valido(cnpj: str) -> bool:
    c = digitos(cnpj)
    if len(c) != 14 or c == c[0] * 14:
        return False
    pesos = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
    for n in (12, 13):
        p = pesos if n == 12 else [6] + pesos
        s = sum(int(c[i]) * p[i] for i in range(n))
        dv = 0 if s % 11 < 2 else 11 - s % 11
        if dv != int(c[n]):
            return False
    return True


def telefone_valido(t: str) -> bool:
    return 10 <= len(digitos(t)) <= 11


def email_valido(e: str) -> bool:
    return bool(re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]{2,}", (e or "").strip()))


def nome_titulo(s: str) -> str:
    pequenas = {"da", "de", "do", "das", "dos", "e"}
    partes = [p for p in re.split(r"\s+", (s or "").strip()) if p]
    return " ".join(p.lower() if i and p.lower() in pequenas else p[:1].upper() + p[1:].lower() for i, p in enumerate(partes))


def texto_seguro(s) -> str:
    """Troca o que a fonte do PDF não suporta, sem quebrar acentos comuns."""
    s = str(s or "")
    s = s.replace("²", "2").replace("–", "-").replace("—", "-").replace("“", '"').replace("”", '"').replace("’", "'").replace("•", "-")
    return "".join(ch for ch in unicodedata.normalize("NFC", s) if ord(ch) < 256 or ch.isspace())


_UN = "zero um dois três quatro cinco seis sete oito nove dez onze doze treze quatorze quinze dezesseis dezessete dezoito dezenove".split()
_DZ = "_ _ vinte trinta quarenta cinquenta sessenta setenta oitenta noventa".split()
_CT = "_ cento duzentos trezentos quatrocentos quinhentos seiscentos setecentos oitocentos novecentos".split()


def _ate_mil(n: int) -> str:
    if n == 100:
        return "cem"
    c, r = divmod(n, 100)
    partes = [_CT[c]] if c else []
    if r:
        partes.append(_UN[r] if r < 20 else _DZ[r // 10] + (f" e {_UN[r % 10]}" if r % 10 else ""))
    return " e ".join(partes)


def extenso_reais(v) -> str:
    """15000.5 → 'quinze mil reais e cinquenta centavos'."""
    d = Decimal(str(v)).quantize(Decimal("0.01"), ROUND_HALF_UP)
    inteiro, cent = int(d), int((d - int(d)) * 100)
    grupos, n = [], inteiro
    while n:
        n, g = divmod(n, 1000)
        grupos.append(g)
    nomes = [("", ""), ("mil", "mil"), ("milhão", "milhões"), ("bilhão", "bilhões")]
    partes = []
    for i in range(len(grupos) - 1, -1, -1):
        g = grupos[i]
        if not g:
            continue
        txt = "" if (i == 1 and g == 1) else _ate_mil(g)
        sing, plur = nomes[i]
        txt = (txt + " " + (sing if g == 1 else plur)).strip()
        partes.append(txt)
    if len(partes) > 1 and (grupos[0] < 100 or grupos[0] % 100 == 0) and grupos[0]:
        texto = ", ".join(partes[:-1]) + " e " + partes[-1]
    else:
        texto = ", ".join(partes)
    if inteiro:
        texto += (" de reais" if inteiro % 1_000_000 == 0 else " reais") if inteiro != 1 else " real"
    if cent:
        texto += (" e " if inteiro else "") + _ate_mil(cent) + (" centavo" if cent == 1 else " centavos")
    return texto or "zero reais"


def doc_fmt(v) -> str:
    d = digitos(v)
    if len(d) == 14:
        return f"{d[:2]}.{d[2:5]}.{d[5:8]}/{d[8:12]}-{d[12:]}"
    if len(d) == 11:
        return f"{d[:3]}.{d[3:6]}.{d[6:9]}-{d[9:]}"
    return v or ""
