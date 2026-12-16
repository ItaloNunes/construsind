import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { FEIRA } from '../data/feira';
import { mascaraTelefone } from '../lib/formato';
import { EASE } from './ui';

type Pedido = { origem: 'botao' | 'rodape' | 'associado'; titulo: string; texto: string };

/** Abre a janela que pede nome e WhatsApp antes de seguir para a conversa. */
export function abrirWhats(p: Pedido) {
  window.dispatchEvent(new CustomEvent<Pedido>('cs:whats', { detail: p }));
}

const ICONE = 'M16 3C8.8 3 3 8.7 3 15.8c0 2.5.7 4.9 2 7L3 29l6.4-2c2 1.1 4.3 1.7 6.6 1.7 7.2 0 13-5.7 13-12.8S23.2 3 16 3zm6.4 17.9c-.3.8-1.6 1.5-2.2 1.6-.6.1-1.3.1-2.1-.1-.5-.2-1.1-.4-1.9-.7-3.3-1.4-5.5-4.7-5.6-4.9-.2-.2-1.3-1.8-1.3-3.4 0-1.6.8-2.4 1.2-2.7.3-.3.6-.4.8-.4h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.3.5-.5.5c-.2.2-.3.4-.1.7.2.3.8 1.3 1.8 2.2 1.2 1.1 2.2 1.4 2.5 1.6.3.2.5.1.7-.1l.9-1.1c.2-.3.4-.2.7-.1l2 1c.3.1.5.2.6.3.1.2.1.8-.2 1.6z';

export function IconeWhats({ className = 'h-5 w-5' }: { className?: string }) {
  return <svg viewBox="0 0 32 32" className={className} fill="currentColor" aria-hidden="true"><path d={ICONE} /></svg>;
}

function Janela({ p, aoFechar }: { p: Pedido; aoFechar: () => void }) {
  const [nome, setNome] = useState('');
  const [tel, setTel] = useState('');
  const [empresa, setEmpresa] = useState('');
  const [erro, setErro] = useState('');
  const inicio = useRef(Date.now());
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && aoFechar();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [aoFechar]);
  const enviar = (e: FormEvent) => {
    e.preventDefault();
    if (nome.trim().length < 3) return setErro('Escreva seu nome.');
    if (tel.replace(/\D/g, '').length < 10) return setErro('Informe seu WhatsApp com DDD.');
    const api = import.meta.env.VITE_API_URL;
    if (api) {
      fetch(`${api}/publico/whatsapp`, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nome, telefone: tel, empresa, origem: p.origem, tempo_ms: Date.now() - inicio.current }) }).catch(() => {});
    }
    const msg = `${p.texto} Meu nome é ${nome.trim()}${empresa.trim() ? `, da ${empresa.trim()}` : ''}.`;
    const url = `https://wa.me/${FEIRA.whatsapp}?text=${encodeURIComponent(msg)}`;
    const w = window.open(url, '_blank');
    if (w) w.opener = null;
    else window.location.href = url;
    aoFechar();
  };
  const campo = 'h-12 w-full rounded-xl bg-creme/60 px-4 text-base text-marinho ring-1 ring-marinho/15 outline-none focus:ring-2 focus:ring-laranja';
  return (
    <motion.div className="fixed inset-0 z-[120] flex items-end justify-center bg-marinho-950/70 p-3 backdrop-blur-sm sm:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={aoFechar}>
      <motion.form onSubmit={enviar} onClick={(e) => e.stopPropagation()} initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }} transition={{ duration: 0.35, ease: EASE }}
        className="w-full max-w-md rounded-[28px] bg-white p-6 text-marinho shadow-2xl sm:p-7" role="dialog" aria-modal="true" aria-label={p.titulo}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-tinta/50">Secretaria executiva · WhatsApp</p>
            <p className="mt-1 font-display text-2xl font-semibold">{p.titulo}</p>
          </div>
          <button type="button" onClick={aoFechar} className="grid h-9 w-9 flex-none place-items-center rounded-full bg-creme text-xl" aria-label="Fechar">×</button>
        </div>
        <p className="mt-2 text-sm text-tinta/60">Só para a secretaria saber com quem está falando. Em seguida abrimos o WhatsApp com a sua mensagem pronta.</p>
        <div className="mt-5 grid gap-3">
          <label className="block"><span className="mb-1 block text-sm font-medium">Seu nome</span><input className={campo} value={nome} onChange={(e) => { setNome(e.target.value); setErro(''); }} autoComplete="name" autoFocus /></label>
          <label className="block"><span className="mb-1 block text-sm font-medium">WhatsApp</span><input className={campo} value={tel} onChange={(e) => { setTel(mascaraTelefone(e.target.value)); setErro(''); }} inputMode="tel" autoComplete="tel" placeholder="(84) 99999-9999" /></label>
          <label className="block"><span className="mb-1 block text-sm font-medium">Empresa <span className="text-tinta/40">(opcional)</span></span><input className={campo} value={empresa} onChange={(e) => setEmpresa(e.target.value)} autoComplete="organization" /></label>
        </div>
        {erro && <p className="mt-3 text-sm font-medium text-red-600" role="alert">{erro}</p>}
        <button type="submit" className="mt-5 flex h-14 w-full items-center justify-center gap-2 rounded-full bg-[#25D366] text-base font-semibold text-white transition hover:brightness-95"><IconeWhats />Continuar no WhatsApp</button>
        <p className="mt-3 text-center text-xs text-tinta/45">Usamos esses dados só para falar sobre a sua participação. <a href="/privacidade" target="_blank" className="underline">Política de privacidade</a></p>
      </motion.form>
    </motion.div>
  );
}

/** Fica montado uma vez na página e atende todos os botões de WhatsApp. */
export function CapturaWhats() {
  const [p, setP] = useState<Pedido | null>(null);
  useEffect(() => {
    const ouvir = (e: Event) => setP((e as CustomEvent<Pedido>).detail);
    window.addEventListener('cs:whats', ouvir);
    return () => window.removeEventListener('cs:whats', ouvir);
  }, []);
  return <AnimatePresence>{p && <Janela p={p} aoFechar={() => setP(null)} />}</AnimatePresence>;
}
