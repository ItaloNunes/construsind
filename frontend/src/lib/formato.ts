// Formatação no padrão brasileiro (R$ 1.234,56 · 8.000 · 23h).

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const int = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });
const um = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export const reais = (v: number) => brl.format(v);
export const reaisCurto = (v: number) => `R$ ${int.format(v)}`;
export const inteiro = (v: number) => int.format(v);

export type Fmt = 'int' | 'h' | 'mi' | 'brl' | 'x';

export function formatar(v: number, fmt: Fmt): string {
  switch (fmt) {
    case 'h': return `${int.format(v)}h`;
    case 'x': return `${um.format(v)}×`;
    case 'mi': return `R$ ${um.format(v)} mi`;
    case 'brl': return brl.format(v);
    default: return int.format(v);
  }
}

export function mascaraTelefone(v: string): string {
  const d = v.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : '';
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

export const BASE = import.meta.env.BASE_URL;
export const img = (nome: string, pequena = false) => `${BASE}img/${nome}${pequena ? '-sm' : ''}.webp`;
export const logo = (nome: string) => `${BASE}logos/${nome}.png`;
