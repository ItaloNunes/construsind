import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { Navigate, NavLink, Outlet, useLocation } from 'react-router-dom';
import { logo } from '../lib/formato';
import { ehAdmin, useSessao } from './sessao';
import { Carregando, NOMES } from './ui';

const ICONES: Record<string, string> = {
  geral: 'M3 12l9-8 9 8M5 10v10h14V10', contatos: 'M16 11a4 4 0 10-8 0 4 4 0 008 0zM4 21a8 8 0 0116 0', expositores: 'M3 21V7l9-4 9 4v14M9 21v-6h6v6',
  estandes: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', propostas: 'M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6',
  financeiro: 'M12 3v18M17 7H9.5a3 3 0 000 6h5a3 3 0 010 6H6', usuarios: 'M17 21v-2a4 4 0 00-4-4H7a4 4 0 00-4 4v2M10 11a4 4 0 100-8 4 4 0 000 8zM21 21v-2a4 4 0 00-3-3.9',
  config: 'M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.6 1.6 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.6 1.6 0 00-2.7 1.1V21a2 2 0 01-4 0v-.1A1.6 1.6 0 007 19.4a1.6 1.6 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1A1.6 1.6 0 003 14.2H3a2 2 0 010-4h.1A1.6 1.6 0 004.6 7a1.6 1.6 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.6 1.6 0 001.8.3H9a1.6 1.6 0 001-1.5V1a2 2 0 014 0v.1a1.6 1.6 0 001 1.5 1.6 1.6 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.6 1.6 0 00-.3 1.8V7a1.6 1.6 0 001.5 1H23a2 2 0 010 4h-.1a1.6 1.6 0 00-1.5 1z',
  express: 'M13 2L4 14h7l-1 8 9-12h-7z',
  ajuda: 'M12 22a10 10 0 100-20 10 10 0 000 20zM9.1 9a3 3 0 015.8 1c0 2-3 3-3 3M12 17h.01',
  historico: 'M12 8v4l3 2M3 12a9 9 0 109-9 9.7 9.7 0 00-6.7 2.8L3 8M3 3v5h5',
};

function Icone({ nome }: { nome: string }) {
  return <svg viewBox="0 0 24 24" className="h-5 w-5 flex-none" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={ICONES[nome]} /></svg>;
}

export default function Layout() {
  const { usuario, carregando, sair } = useSessao();
  const loc = useLocation();
  const [menu, setMenu] = useState(false);
  useEffect(() => { setMenu(false); }, [loc.pathname]);
  if (carregando) return <Carregando />;
  if (!usuario) return <Navigate to="/login" replace />;
  if (!usuario.senha_customizada || !usuario.cadastro_completo) return <Navigate to="/primeiro-acesso" replace />;
  const adm = ehAdmin(usuario);
  // primeiro acesso ao painel: abre o tutorial uma vez
  const chave = `cs:tutorial-visto:${usuario.id}`;
  let visto = true;
  try { visto = !!localStorage.getItem(chave); if (!visto) localStorage.setItem(chave, '1'); } catch { /* navegador sem armazenamento */ }
  if (!visto && loc.pathname !== '/painel/como-usar') return <Navigate to="/painel/como-usar" replace />;
  const itens = [
    ['/painel', 'Visão geral', 'geral'],
    ['/painel/contatos', 'Contatos do site', 'contatos'],
    ['/painel/expositores', 'Expositores', 'expositores'],
    ['/painel/estandes', 'Estandes', 'estandes'],
    ...(adm ? [['/painel/venda-express', 'Venda express', 'express']] : []),
    ['/painel/propostas', 'Propostas', 'propostas'],
    ['/painel/financeiro', 'Financeiro', 'financeiro'],
    ['/painel/como-usar', 'Como usar', 'ajuda'],
    ...(adm ? [['/painel/usuarios', 'Usuários', 'usuarios'], ['/painel/configuracoes', 'Cotas e pagamentos', 'config'], ['/painel/historico', 'Histórico', 'historico']] : []),
  ];

  const nav = (movel: boolean) => (
    <nav className="flex flex-col gap-1">
      {itens.map(([to, txt, ic]) => (
        <NavLink key={to} to={to} end={to === '/painel'} onClick={() => setMenu(false)}
          className={({ isActive }) => `relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] transition ${isActive ? 'text-white' : 'text-white/65 hover:bg-white/5 hover:text-white'}`}>
          {({ isActive }) => (
            <>
              {isActive && (movel ? <span className="absolute inset-0 rounded-xl bg-white/10 ring-1 ring-white/10" /> : <motion.span layoutId="menu-ativo" className="absolute inset-0 rounded-xl bg-white/10 ring-1 ring-white/10" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />)}
              <span className="relative"><Icone nome={ic} /></span>
              <span className="relative">{txt}</span>
              {isActive && <span className="relative ml-auto h-1.5 w-1.5 rounded-full bg-laranja" />}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );

  const rodape = (
    <div className="border-t border-white/10 pt-4">
      <p className="truncate text-sm font-medium text-white">{usuario.nome}</p>
      <p className="text-xs text-white/50">{NOMES[usuario.papel]}</p>
      <div className="mt-3 flex items-center gap-4"><button onClick={sair} className="text-sm text-laranja-400 hover:underline">Sair</button><a href="/privacidade" target="_blank" className="text-xs text-white/40 hover:underline">Privacidade</a></div>
    </div>
  );

  return (
    <div className="min-h-screen bg-creme lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="sticky top-0 hidden h-screen flex-col justify-between bg-marinho-950 p-5 lg:flex">
        <div>
          <img src={logo('logo-construsind-noite')} alt="Construsind 2027" className="mb-8 h-10 w-auto" />
          {nav(false)}
        </div>
        {rodape}
      </aside>

      <header className="sticky top-0 z-40 flex items-center justify-between bg-marinho-950 px-4 py-3 lg:hidden">
        <img src={logo('logo-construsind-noite')} alt="Construsind 2027" className="h-8 w-auto" />
        <button onClick={() => setMenu(true)} className="rounded-lg px-3 py-2 text-white ring-1 ring-white/20" aria-label="Abrir menu">Menu</button>
      </header>
      <div className={`fixed inset-0 z-50 bg-black/40 transition-opacity duration-300 lg:hidden ${menu ? 'opacity-100' : 'pointer-events-none opacity-0'}`} onClick={() => setMenu(false)} aria-hidden={!menu}>
        <aside className={`flex h-full w-72 flex-col justify-between bg-marinho-950 p-5 transition-transform duration-300 ease-out ${menu ? 'translate-x-0' : '-translate-x-full'}`} onClick={(e) => e.stopPropagation()}>
          <div><img src={logo('logo-construsind-noite')} alt="" className="mb-8 h-9 w-auto" />{nav(true)}</div>{rodape}
        </aside>
      </div>

      <main className="min-w-0 px-4 py-6 sm:px-8 sm:py-8">
        <AnimatePresence mode="wait">
          <motion.div key={loc.pathname} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }} className="mx-auto max-w-6xl">
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
