// Cliente da API do painel. Guarda o token, trata sessão expirada e "troque a senha".

const URL_API = (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/$/, '');
const CHAVE = 'cs.token';
const CHAVE_PORTAL = 'cs.portal';

export class ErroApi extends Error {
  constructor(public status: number, msg: string) { super(msg); }
}

function ler(k: string) { try { return localStorage.getItem(k); } catch { return null; } }
function gravar(k: string, v: string | null) { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch { /* sem armazenamento */ } }

export const sessao = {
  token: () => ler(CHAVE),
  salvar: (t: string | null) => gravar(CHAVE, t),
  tokenPortal: () => ler(CHAVE_PORTAL),
  salvarPortal: (t: string | null) => gravar(CHAVE_PORTAL, t),
};

type Opts = { metodo?: string; corpo?: unknown; form?: FormData; portal?: boolean };

export async function api<T = any>(caminho: string, o: Opts = {}): Promise<T> {
  const token = o.portal ? sessao.tokenPortal() : sessao.token();
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (o.corpo !== undefined) headers['Content-Type'] = 'application/json';
  let r: Response;
  try {
    r = await fetch(URL_API + caminho, {
      method: o.metodo || (o.corpo !== undefined || o.form ? 'POST' : 'GET'),
      headers,
      body: o.form ?? (o.corpo !== undefined ? JSON.stringify(o.corpo) : undefined),
    });
  } catch {
    throw new ErroApi(0, 'Sem conexão com o servidor. Verifique a internet e tente de novo.');
  }
  if (r.status === 401) {
    o.portal ? sessao.salvarPortal(null) : sessao.salvar(null);
    window.dispatchEvent(new Event(o.portal ? 'cs:sair-portal' : 'cs:sair'));
  }
  if (r.status === 428) window.dispatchEvent(new CustomEvent('cs:pendencia', { detail: r.status }));
  const tipo = r.headers.get('content-type') || '';
  if (!r.ok) {
    const corpo = tipo.includes('json') ? await r.json().catch(() => ({})) : {};
    throw new ErroApi(r.status, corpo.detail || 'Algo deu errado. Tente de novo.');
  }
  if (tipo.includes('application/pdf')) return (await r.blob()) as T;
  return tipo.includes('json') ? r.json() : (undefined as T);
}

export async function abrirPdf(caminho: string, metodo: 'GET' | 'POST' = 'GET', portal = false) {
  const blob = await api<Blob>(caminho, { ...(metodo === 'POST' ? { metodo: 'POST', corpo: {} } : {}), portal });
  const url = URL.createObjectURL(blob);
  window.open(url, '_blank');
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
