import { AnimatePresence, motion } from 'framer-motion';
import { logo } from '../lib/formato';
import { useEffect, useState } from 'react';
import { EASE, Skyline } from './ui';

// Cortina de entrada: a cidade sobe, o logo aparece e o painel desliza para cima revelando a página.
export default function Abertura() {
  const [visivel, setVisivel] = useState(true);
  useEffect(() => {
    document.documentElement.style.overflow = 'hidden';
    const t = setTimeout(() => { setVisivel(false); document.documentElement.style.overflow = ''; }, 2700);
    return () => { clearTimeout(t); document.documentElement.style.overflow = ''; };
  }, []);

  return (
    <AnimatePresence>
      {visivel && (
        <motion.div
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-marinho-950"
          exit={{ clipPath: 'inset(0 0 100% 0)' }}
          initial={{ clipPath: 'inset(0 0 0% 0)' }}
          transition={{ duration: 1, ease: [0.76, 0, 0.24, 1] }}
        >
          <div className="w-[min(78vw,520px)]">
            <Skyline className="h-20 w-full sm:h-24" predios={30} semente={3} />
            <div className="h-1 w-full bg-laranja" />
            <motion.img
              src={logo("logo-construsind-noite")}
              alt=""
              className="mx-auto mt-8 w-[70%]"
              initial={{ opacity: 0, y: 14, filter: 'blur(8px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              transition={{ duration: 0.9, delay: 0.7, ease: EASE }}
            />
            <motion.p
              className="mt-5 text-center font-display text-[clamp(15px,2.6vw,22px)] font-semibold uppercase tracking-[0.08em] text-white"
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 1.05, ease: EASE }}
            >
              Feira da Construção Civil <span className="text-laranja">do Oeste Potiguar</span>
            </motion.p>
            <motion.p
              className="mt-3 text-center font-display text-[clamp(22px,4vw,34px)] font-bold text-laranja"
              initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6, delay: 1.2, ease: EASE }}
            >
              18, 19 e 20 de março de 2027
            </motion.p>
            <motion.div
              className="mt-8 flex flex-col items-center gap-2"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.7, delay: 1.4, ease: EASE }}
            >
              <span className="text-[11px] uppercase tracking-[0.25em] text-white/50">Realização</span>
              <img src="/logos/sinduscon-filiacoes-branco.png" alt="Sinduscon Oeste RN, filiado à FIERN e à CBIC" className="h-20 w-auto sm:h-24" />
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
