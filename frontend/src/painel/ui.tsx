import { AnimatePresence, motion } from 'framer-motion';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { api } from './api';

export const brl = (v: number | string | null | undefined) =>
  Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const dataBr = (v?: string | null) => (v ? new Date(v.length === 10 ? v + 'T12:00:00' : v).toLocaleDateString('pt-BR') : '—');
export const dataHoraBr = (v?: string | null) =>
  v ? new Date(v).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';
export const hojeIso = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

/** Lê valor em reais no formato BR: "8.999", "8.999,00", "R$ 8.999". */
export function lerReais(s: string | number): number {
  if (typeof s === 'number') return s;
  let t = s.replace(/R\$|\s/g, '');
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  else if (/\.\d{3}$/.test(t)) t = t.replace(/\./g, '');
  const n = Number(t);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : NaN;
}

// ------------------------------------------------------------ dados
export function useDados<T = any>(caminho: string | null, deps: unknown[] = []) {
  const [dados, setDados] = useState<T | null>(null);
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(true);
  const recarregar = useCallback(() => {
    if (!caminho) return;
    setCarregando(true);
    api<T>(caminho).then((d) => { setDados(d); setErro(''); }).catch((e) => setErro(e.message)).finally(() => setCarregando(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [caminho, ...deps]);
  useEffect(recarregar, [recarregar]);
  return { dados, erro, carregando, recarregar, setDados };
}

// ------------------------------------------------------------ avisos
type Aviso = { id: number; texto: string; tipo: 'ok' | 'erro' };
const CtxAviso = createContext<(t: string, tipo?: 'ok' | 'erro') => void>(() => {});
export const useAviso = () => useContext(CtxAviso);

export function ProvedorAvisos({ children }: { children: ReactNode }) {
  const [lista, setLista] = useState<Aviso[]>([]);
  const avisar = useCallback((texto: string, tipo: 'ok' | 'erro' = 'ok') => {
    const id = Date.now() + Math.random();
    setLista((l) => [...l, { id, texto, tipo }]);
    setTimeout(() => setLista((l) => l.filter((a) => a.id !== id)), tipo === 'erro' ? 7000 : 3500);
  }, []);
  return (
    <CtxAviso.Provider value={avisar}>
      {children}
      <div className="pointer-events-none fixed bottom-5 right-5 z-[90] flex w-[min(92vw,380px)] flex-col gap-2">
        <AnimatePresence>
          {lista.map((a) => (
            <motion.div key={a.id} initial={{ opacity: 0, y: 16, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, x: 40 }}
              className={`pointer-events-auto rounded-2xl px-4 py-3 text-sm shadow-xl ${a.tipo === 'erro' ? 'bg-red-600 text-white' : 'bg-marinho text-white'}`} role="status">
              {a.texto}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </CtxAviso.Provider>
  );
}

// ------------------------------------------------------------ peças
export function Botao({ children, variante = 'primario', className = '', ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variante?: 'primario' | 'secundario' | 'perigo' | 'fantasma' | 'laranja' }) {
  const v = {
    primario: 'bg-marinho text-white hover:bg-marinho-700',
    laranja: 'bg-laranja text-white hover:bg-laranja-600',
    secundario: 'bg-white text-marinho ring-1 ring-marinho/15 hover:ring-marinho/35',
    perigo: 'bg-white text-red-600 ring-1 ring-red-200 hover:bg-red-50',
    fantasma: 'text-marinho hover:bg-marinho/5',
  }[variante];
  return <button {...p} className={`inline-flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-[15px] font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${v} ${className}`}>{children}</button>;
}

export function Campo({ rotulo, erro, children, dica, className = '' }: { rotulo: string; erro?: string; dica?: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-sm font-medium text-tinta/80">{rotulo}</span>
      {children}
      {dica && !erro && <span className="mt-1 block text-xs text-tinta/50">{dica}</span>}
      {erro && <span className="mt-1 block text-sm text-red-600">{erro}</span>}
    </label>
  );
}

export const entrada = 'h-11 w-full rounded-xl bg-white px-3.5 text-base text-tinta ring-1 ring-marinho/15 outline-none transition focus:ring-2 focus:ring-laranja disabled:bg-slate-50';

export function Cartao({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl p-5 ring-1 ring-marinho/10 ${/\bbg-/.test(className) ? '' : 'bg-white'} ${className}`}>{children}</div>;
}

export function Titulo({ children, acoes, sub }: { children: ReactNode; acoes?: ReactNode; sub?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-3xl font-semibold tracking-[-0.01em] text-marinho">{children}</h1>
        {sub && <p className="mt-1 text-tinta/60">{sub}</p>}
      </div>
      {acoes && <div className="flex flex-wrap gap-2">{acoes}</div>}
    </div>
  );
}

const CORES: Record<string, string> = {
  disponivel: 'bg-emerald-50 text-emerald-700 ring-emerald-200', reservado: 'bg-amber-50 text-amber-700 ring-amber-200',
  vendido: 'bg-red-50 text-red-700 ring-red-200', bloqueado: 'bg-slate-100 text-slate-600 ring-slate-200',
  rascunho: 'bg-slate-100 text-slate-700 ring-slate-200', aguardando_aprovacao: 'bg-amber-50 text-amber-700 ring-amber-200',
  aprovada: 'bg-emerald-50 text-emerald-700 ring-emerald-200', aceita: 'bg-marinho/10 text-marinho ring-marinho/20',
  enviada: 'bg-sky-50 text-sky-700 ring-sky-200', recusada: 'bg-red-50 text-red-700 ring-red-200', cancelada: 'bg-slate-100 text-slate-500 ring-slate-200',
  novo: 'bg-laranja/10 text-laranja-600 ring-laranja/30', em_contato: 'bg-sky-50 text-sky-700 ring-sky-200', convertido: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  descartado: 'bg-slate-100 text-slate-500 ring-slate-200', paga: 'bg-emerald-50 text-emerald-700 ring-emerald-200', a_vencer: 'bg-sky-50 text-sky-700 ring-sky-200',
  vencida: 'bg-red-50 text-red-700 ring-red-200', aberta: 'bg-sky-50 text-sky-700 ring-sky-200', pendente: 'bg-amber-50 text-amber-700 ring-amber-200',
  em_atendimento: 'bg-sky-50 text-sky-700 ring-sky-200', confirmada: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
};
export const NOMES: Record<string, string> = {
  disponivel: 'Disponível', reservado: 'Reservado', vendido: 'Vendido', bloqueado: 'Bloqueado', rascunho: 'Rascunho',
  aguardando_aprovacao: 'Aguardando aprovação', aprovada: 'Aprovada', aceita: 'Contrato assinado', enviada: 'Enviada', recusada: 'Recusada',
  cancelada: 'Cancelada', novo: 'Novo', em_contato: 'Em contato', convertido: 'Virou expositor', descartado: 'Descartado', paga: 'Paga',
  a_vencer: 'A vencer', vencida: 'Vencida', aberta: 'Em aberto', pendente: 'Pendente', em_atendimento: 'Em atendimento', confirmada: 'Confirmada',
  corretor: 'Corretor', admin: 'Financeiro / admin', sinduscon: 'Sinduscon (consulta)', developer: 'Desenvolvedor', expositor: 'Expositor', instituicao: 'Instituição',
};
export function Selo({ s }: { s: string }) {
  return <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${CORES[s] || 'bg-slate-100 text-slate-600 ring-slate-200'}`}>{NOMES[s] || s}</span>;
}

export function Modal({ aberto, aoFechar, titulo, children, largura = 'max-w-xl' }: { aberto: boolean; aoFechar: () => void; titulo: string; children: ReactNode; largura?: string }) {
  useEffect(() => {
    if (!aberto) return;
    const f = (e: KeyboardEvent) => e.key === 'Escape' && aoFechar();
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, [aberto, aoFechar]);
  return (
    <AnimatePresence>
      {aberto && (
        <motion.div className="fixed inset-0 z-[80] grid place-items-center bg-marinho-950/50 p-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={aoFechar}>
          <motion.div role="dialog" aria-modal aria-label={titulo} onMouseDown={(e) => e.stopPropagation()}
            initial={{ opacity: 0, y: 24, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12 }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className={`max-h-[90vh] w-full overflow-y-auto rounded-3xl bg-creme p-6 shadow-2xl ${largura}`}>
            <div className="mb-5 flex items-center justify-between gap-4">
              <h2 className="font-display text-2xl font-semibold text-marinho">{titulo}</h2>
              <button onClick={aoFechar} className="grid h-10 w-10 place-items-center rounded-full text-tinta/60 hover:bg-marinho/5" aria-label="Fechar">✕</button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Vazio({ children }: { children: ReactNode }) {
  return <div className="rounded-2xl border border-dashed border-marinho/20 p-10 text-center text-tinta/55">{children}</div>;
}

export function Carregando() {
  return <div className="flex items-center gap-3 p-8 text-tinta/50"><span className="h-5 w-5 animate-spin rounded-full border-2 border-marinho/20 border-t-laranja" /> Carregando…</div>;
}

export function Erro({ msg }: { msg: string }) {
  return msg ? <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{msg}</p> : null;
}

export function Tabela({ cab, children }: { cab: string[]; children: ReactNode }) {
  // No celular, cada linha vira um cartão: o nome da coluna aparece ao lado de cada valor.
  const ref = useRef<HTMLTableElement>(null);
  useEffect(() => {
    const t = ref.current;
    if (!t) return;
    const rotular = () => t.querySelectorAll('tbody tr').forEach((tr) => tr.querySelectorAll(':scope > td').forEach((td, i) => td.setAttribute('data-l', cab[i] || '')));
    rotular();
    const ob = new MutationObserver(rotular);
    ob.observe(t, { childList: true, subtree: true });
    return () => ob.disconnect();
  }, [cab]);
  return (
    <div className="tabela-pilha overflow-x-auto rounded-2xl bg-white ring-1 ring-marinho/10">
      <table ref={ref} className="w-full text-left text-[15px] sm:min-w-[640px]">
        <thead><tr className="border-b border-marinho/10 text-xs font-semibold text-tinta/55">{cab.map((c) => <th key={c} className="px-4 py-3">{c}</th>)}</tr></thead>
        <tbody className="divide-y divide-marinho/5">{children}</tbody>
      </table>
    </div>
  );
}
