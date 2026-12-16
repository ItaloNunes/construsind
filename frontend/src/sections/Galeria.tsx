import { motion } from 'framer-motion';
import { useRef, type KeyboardEvent } from 'react';
import { GALERIA } from '../data/feira';
import { img } from '../lib/formato';
import { Revelar, Rotulo, Seta, TituloMascara } from '../components/ui';

export default function Galeria() {
  const trilho = useRef<HTMLDivElement>(null);
  const passo = (dir: 1 | -1) => {
    const t = trilho.current;
    if (!t) return;
    const card = t.querySelector<HTMLElement>('[data-card]');
    t.scrollBy({ left: dir * ((card?.offsetWidth ?? 400) + 16), behavior: 'smooth' });
  };
  const teclas = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); passo(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); passo(-1); }
  };

  return (
    <section className="overflow-hidden bg-creme text-tinta">
      <div className="mx-auto max-w-conteudo px-5 pt-24 sm:px-8 md:pt-32">
        <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div>
            <Revelar><Rotulo>Memórias da Construsind</Rotulo></Revelar>
            <TituloMascara texto={'Uma feira feita por pessoas.\nEncontros que ficam.'} className="mt-5 font-display text-[clamp(36px,5vw,60px)] font-semibold leading-[1.02] tracking-[-0.02em] text-marinho" />
          </div>
          <div className="flex gap-2">
            {([-1, 1] as const).map((d) => (
              <button key={d} onClick={() => passo(d)} aria-label={d < 0 ? 'Foto anterior' : 'Próxima foto'} className="grid h-12 w-12 place-items-center rounded-full bg-white text-marinho ring-1 ring-marinho/15 transition hover:bg-marinho hover:text-white">
                <Seta className={`h-5 w-5 ${d < 0 ? 'rotate-180' : ''}`} />
              </button>
            ))}
          </div>
        </div>
      </div>
      <div
        ref={trilho}
        tabIndex={0}
        onKeyDown={teclas}
        aria-label="Galeria de fotos da edição 2026"
        className="no-scrollbar mt-10 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto scroll-smooth px-5 pb-20 sm:mt-12 sm:scroll-px-8 sm:gap-4 sm:pb-24 outline-none sm:px-8 md:pb-32 xl:px-[max(2rem,calc((100vw-1240px)/2+2rem))]"
      >
        {GALERIA.map((g, i) => (
          <motion.figure
            key={g.src}
            data-card
            initial={{ opacity: 0, x: 60 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.9, delay: i * 0.07, ease: [0.22, 1, 0.36, 1] }}
            className={`group relative min-w-0 flex-none snap-start overflow-hidden rounded-[28px] ${i % 3 === 0 ? 'w-[84vw] sm:w-[560px]' : 'w-[84vw] sm:w-[380px]'} h-[320px] sm:h-[460px]`}
          >
            <img src={img(g.src)} alt={g.legenda} className="h-full w-full object-cover transition duration-[1.2s] ease-suave group-hover:scale-105" loading="lazy" />
            <div className="absolute inset-0 bg-gradient-to-t from-marinho-950/75 via-transparent" />
            <figcaption className="absolute bottom-5 left-5 right-5 font-display text-lg font-medium text-white">{g.legenda}</figcaption>
          </motion.figure>
        ))}
      </div>
    </section>
  );
}
