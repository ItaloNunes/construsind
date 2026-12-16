import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'framer-motion';
import { logo } from '../lib/formato';
import { useState } from 'react';
import { irPara } from '../lib/hooks';
import { EASE } from './ui';

const LINKS = [
  ['programacao', 'Programação'],
  ['numeros', 'Resultados'],
  ['planta', 'Planta'],
  ['cotas', 'Cotas'],
  ['feira', 'A feira'],
] as const;

export default function Navegacao({ onLogo }: { onLogo?: () => void }) {
  const { scrollY } = useScroll();
  const [solida, setSolida] = useState(false);
  const [oculta, setOculta] = useState(false);
  const [aberto, setAberto] = useState(false);

  useMotionValueEvent(scrollY, 'change', (y) => {
    const anterior = scrollY.getPrevious() ?? 0;
    setSolida(y > 40);
    setOculta(y > 500 && y > anterior && !aberto);
  });

  const ir = (id: string) => { setAberto(false); irPara(id); };
  const painel = import.meta.env.VITE_PAINEL_URL || '/login';

  return (
    <>
      <motion.header
        animate={{ y: oculta ? -96 : 0 }}
        transition={{ duration: 0.5, ease: EASE }}
        className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-5"
      >
        <nav
          className={`mx-auto flex max-w-conteudo items-center justify-between gap-4 rounded-2xl px-4 py-2.5 transition-[background,box-shadow,backdrop-filter] duration-500 ease-suave sm:px-5 ${
            solida ? 'bg-marinho-950/95 shadow-[0_10px_40px_-12px_rgba(0,0,0,.5)] ring-1 ring-white/10 backdrop-blur-xl' : 'bg-transparent'
          }`}
          aria-label="Principal"
        >
          <button onClick={() => (onLogo ? onLogo() : window.scrollTo({ top: 0, behavior: 'smooth' }))} className="flex flex-none items-center" aria-label="Voltar ao topo e rever a abertura">
            <img src={logo("logo-construsind-noite")} alt="Construsind 2027" className="h-9 w-auto sm:h-10" />
            <span className="ml-3 hidden rounded-full bg-laranja px-3 py-1 text-xs font-bold uppercase tracking-wider text-white md:inline-block">18 a 20 mar · 2027</span>
          </button>

          <ul className="hidden items-center gap-1 lg:flex">
            {LINKS.map(([id, txt]) => (
              <li key={id}>
                <button onClick={() => ir(id)} className="group relative rounded-full px-4 py-2 text-[15px] text-white/80 transition hover:text-white">
                  {txt}
                  <span className="absolute inset-x-4 bottom-1 h-px origin-left scale-x-0 bg-laranja transition-transform duration-500 ease-suave group-hover:scale-x-100" />
                </button>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-2">
            <a href={painel} className="hidden rounded-full px-4 py-2 text-[15px] text-white/80 transition hover:text-white sm:inline-block">Entrar</a>
            <button
              onClick={() => ir('contato')}
              className="relative overflow-hidden whitespace-nowrap rounded-full bg-laranja px-4 py-2.5 text-sm font-semibold text-white sm:px-5 sm:text-[15px] shadow-[0_8px_30px_-8px_rgba(255,122,0,.7)] transition hover:bg-laranja-600"
            >
              Garantir estande
            </button>
            <button
              onClick={() => setAberto((v) => !v)}
              className="grid h-11 w-11 place-items-center rounded-full text-white ring-1 ring-white/15 lg:hidden"
              aria-expanded={aberto}
              aria-label={aberto ? 'Fechar menu' : 'Abrir menu'}
            >
              <span className="relative block h-3 w-5">
                <span className={`absolute left-0 top-0 h-0.5 w-5 bg-white transition duration-300 ${aberto ? 'translate-y-[5px] rotate-45' : ''}`} />
                <span className={`absolute bottom-0 left-0 h-0.5 w-5 bg-white transition duration-300 ${aberto ? '-translate-y-[5px] -rotate-45' : ''}`} />
              </span>
            </button>
          </div>
        </nav>
      </motion.header>

      <AnimatePresence>
        {aberto && (
          <motion.div
            className="fixed inset-0 z-40 bg-marinho-950/95 backdrop-blur-xl lg:hidden"
            initial={{ clipPath: 'circle(0% at 92% 4%)' }}
            animate={{ clipPath: 'circle(150% at 92% 4%)' }}
            exit={{ clipPath: 'circle(0% at 92% 4%)' }}
            transition={{ duration: 0.7, ease: EASE }}
          >
            <ul className="flex h-full flex-col justify-center gap-2 px-8">
              {[...LINKS, ['contato', 'Fale com a gente'] as const].map(([id, txt], i) => (
                <motion.li key={id} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.06, ease: EASE, duration: 0.6 }}>
                  <button onClick={() => ir(id)} className="font-display text-4xl font-semibold text-white">{txt}</button>
                </motion.li>
              ))}
              <li className="mt-6"><a href={painel} className="text-lg text-white/70">Entrar no sistema</a></li>
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
