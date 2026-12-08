import { AnimatePresence, motion } from 'framer-motion';
import { logo } from '../lib/formato';
import { useEffect, useState } from 'react';
import { EASE, Skyline } from './ui';

// Cortina de entrada: a cidade sobe, o logo aparece e o painel desliza para cima revelando a página.
export default function Abertura() {
  const [visivel, setVisivel] = useState(true);
  useEffect(() => {
    document.documentElement.style.overflow = 'hidden';
    const t = setTimeout(() => { setVisivel(false); document.documentElement.style.overflow = ''; }, 1900);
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
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
