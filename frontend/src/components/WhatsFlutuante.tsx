import { motion } from 'framer-motion';
import { FEIRA } from '../data/feira';
import { abrirWhats } from './ContatoWhats';

const TEXTO = 'Olá, Melissa! Vi o site da Construsind 2027 e quero saber mais sobre os estandes.';

export default function WhatsFlutuante() {
  return (
    <motion.button
      type="button" onClick={() => abrirWhats({ origem: 'botao', titulo: 'Fale com a gente', texto: TEXTO })}
      aria-label={`Falar no WhatsApp com a Construsind: ${FEIRA.telefone}`}
      initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.2, type: 'spring', stiffness: 260, damping: 18 }}
      whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.95 }}
      className="group fixed bottom-5 right-5 z-[110] flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_12px_30px_-8px_rgba(0,0,0,.5)] sm:bottom-7 sm:right-7 sm:h-16 sm:w-16"
    >
      <span className="absolute inset-0 animate-ping rounded-full bg-[#25D366] opacity-30" />
      <svg viewBox="0 0 32 32" className="relative h-8 w-8 sm:h-9 sm:w-9" fill="currentColor" aria-hidden="true"><path d="M16 3C8.8 3 3 8.7 3 15.8c0 2.5.7 4.9 2 7L3 29l6.4-2c2 1.1 4.3 1.7 6.6 1.7 7.2 0 13-5.7 13-12.8S23.2 3 16 3zm6.4 17.9c-.3.8-1.6 1.5-2.2 1.6-.6.1-1.3.1-2.1-.1-.5-.2-1.1-.4-1.9-.7-3.3-1.4-5.5-4.7-5.6-4.9-.2-.2-1.3-1.8-1.3-3.4 0-1.6.8-2.4 1.2-2.7.3-.3.6-.4.8-.4h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.3.5-.5.5c-.2.2-.3.4-.1.7.2.3.8 1.3 1.8 2.2 1.2 1.1 2.2 1.4 2.5 1.6.3.2.5.1.7-.1l.9-1.1c.2-.3.4-.2.7-.1l2 1c.3.1.5.2.6.3.1.2.1.8-.2 1.6z"/></svg>
      <span className="pointer-events-none absolute right-full mr-3 hidden whitespace-nowrap rounded-full bg-white px-4 py-2 text-sm font-semibold text-marinho shadow-lg group-hover:block">Fale conosco no WhatsApp</span>
    </motion.button>
  );
}
