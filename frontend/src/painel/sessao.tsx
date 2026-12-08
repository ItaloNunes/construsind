import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, sessao } from './api';

export type Usuario = {
  id: string; nome: string; usuario: string; papel: 'corretor' | 'admin' | 'sinduscon' | 'developer';
  telefone?: string; email?: string; cpf_cnpj?: string; banco?: string; agencia?: string; conta?: string; pix?: string;
  senha_customizada: boolean; cadastro_completo: boolean;
};

type Ctx = { usuario: Usuario | null; carregando: boolean; entrar: (u: string, s: string) => Promise<void>; sair: () => void; atualizar: () => Promise<void> };
const C = createContext<Ctx>(null as unknown as Ctx);
export const useSessao = () => useContext(C);
export const ehAdmin = (u?: Usuario | null) => !!u && (u.papel === 'admin' || u.papel === 'developer');
export const podeEditar = (u?: Usuario | null) => !!u && u.papel !== 'sinduscon';

export function ProvedorSessao({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [carregando, setCarregando] = useState(true);

  const atualizar = useCallback(async () => {
    if (!sessao.token()) { setUsuario(null); setCarregando(false); return; }
    try { setUsuario(await api<Usuario>('/auth/eu')); } catch { setUsuario(null); } finally { setCarregando(false); }
  }, []);

  useEffect(() => {
    atualizar();
    const sair = () => setUsuario(null);
    window.addEventListener('cs:sair', sair);
    return () => window.removeEventListener('cs:sair', sair);
  }, [atualizar]);

  // Renova o token enquanto a pessoa usa o painel (sessão por inatividade).
  useEffect(() => {
    if (!usuario) return;
    let ultimo = Date.now();
    const mexeu = () => { ultimo = Date.now(); };
    const id = setInterval(async () => {
      if (Date.now() - ultimo < 5 * 60_000) {
        try { const r = await api<{ token: string }>('/auth/renovar', { corpo: {} }); sessao.salvar(r.token); } catch { /* trata no 401 */ }
      }
    }, 10 * 60_000);
    ['mousemove', 'keydown', 'click'].forEach((ev) => window.addEventListener(ev, mexeu));
    return () => { clearInterval(id); ['mousemove', 'keydown', 'click'].forEach((ev) => window.removeEventListener(ev, mexeu)); };
  }, [usuario]);

  const entrar = async (u: string, s: string) => {
    const r = await api<{ token: string; usuario: Usuario }>('/auth/login', { corpo: { usuario: u, senha: s } });
    sessao.salvar(r.token);
    setUsuario(r.usuario);
  };
  const sair = () => { sessao.salvar(null); setUsuario(null); };

  return <C.Provider value={{ usuario, carregando, entrar, sair, atualizar }}>{children}</C.Provider>;
}
