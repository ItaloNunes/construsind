import { motion, useScroll, useTransform } from 'framer-motion';
import { useRef } from 'react';
import { CATEGORIAS, DIMENSOES, FEIRA } from '../data/feira';
import { img } from '../lib/formato';
import { Revelar, Rotulo, TituloMascara } from '../components/ui';
import { useState } from 'react';
import { AnimatePresence } from 'framer-motion';

export function Faixa() {
  const lista = [...CATEGORIAS, ...CATEGORIAS];
  return (
    <div className="relative overflow-hidden bg-laranja py-5 text-white" aria-label="Setores presentes na feira">
      <div className="marquee flex w-max gap-10 whitespace-nowrap font-display text-2xl font-semibold sm:text-3xl">
        {lista.map((c, i) => (
          <span key={i} className="flex items-center gap-10">
            {c}
            <svg viewBox="0 0 20 20" className="h-4 w-4 opacity-70" aria-hidden><rect x="4" y="2" width="5" height="16" fill="currentColor" /><rect x="11" y="7" width="5" height="11" fill="currentColor" /></svg>
          </span>
        ))}
      </div>
    </div>
  );
}

export function Historia() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y1 = useTransform(scrollYProgress, [0, 1], [60, -60]);
  const y2 = useTransform(scrollYProgress, [0, 1], [120, -100]);
  const rot = useTransform(scrollYProgress, [0, 1], [-4, 3]);

  return (
    <section id="feira" className="relative overflow-hidden bg-marinho-900 text-white">
      <div ref={ref} className="mx-auto grid max-w-conteudo gap-14 px-5 py-24 sm:px-8 md:grid-cols-[1.05fr_1fr] md:py-32">
        <div className="flex flex-col justify-center">
          <Revelar><Rotulo claro>A {FEIRA.edicao} começa agora</Rotulo></Revelar>
          <TituloMascara
            texto={'Uma feira que nasceu grande.\nE continua crescendo.'}
            className="mt-5 font-display text-[clamp(36px,5vw,60px)] font-semibold leading-[1.02] tracking-[-0.02em] [&>span:last-child]:text-laranja"
          />
          <Revelar atraso={0.15}>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-white/70">
              Mais negócios, mais conteúdo e mais encontros para transformar o futuro do setor. Em 2027, a Construsind ganha uma estrutura maior, uma área externa na Rua Dracon de Albuquerque e uma grande Arena de Inovação.
            </p>
          </Revelar>
          <Revelar atraso={0.25}>
            <div className="mt-10 flex items-end gap-4">
              <span className="font-display text-[clamp(80px,12vw,150px)] font-bold leading-[0.8] tracking-[-0.04em] text-laranja">2027</span>
              <span className="mb-2 text-sm leading-snug text-white/60">18, 19 e 20<br />de março</span>
            </div>
          </Revelar>
        </div>

        <div className="relative h-[460px] sm:h-[560px]">
          <motion.div style={{ y: y1, rotate: rot }} className="absolute right-0 top-0 h-[70%] w-[78%] overflow-hidden rounded-[28px] shadow-2xl ring-1 ring-white/10">
            <img src={img('feira-estandes')} alt="Estandes e visitantes na Construsind 2026" className="h-full w-full object-cover" loading="lazy" />
          </motion.div>
          <motion.div style={{ y: y2 }} className="absolute bottom-0 left-0 h-[52%] w-[62%] overflow-hidden rounded-[28px] shadow-2xl ring-4 ring-marinho-900">
            <img src={img('feira-palco', true)} alt="Autoridades no palco na abertura de 2026" className="h-full w-full object-cover" loading="lazy" />
          </motion.div>
          <motion.div
            initial={{ scale: 0, rotate: -20 }}
            whileInView={{ scale: 1, rotate: 0 }}
            viewport={{ once: true }}
            transition={{ type: 'spring', stiffness: 120, damping: 14, delay: 0.3 }}
            className="absolute bottom-[38%] right-[6%] grid h-28 w-28 place-items-center rounded-full bg-laranja text-center font-display text-sm font-semibold leading-tight shadow-xl sm:h-32 sm:w-32"
          >
            <span><span className="block text-3xl">3ª</span>edição</span>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

// Cinco frentes da feira: lista à esquerda, imagem que troca à direita.
export function Dimensoes() {
  const [ativa, setAtiva] = useState(0);
  return (
    <section className="bg-creme text-tinta">
      <div className="mx-auto grid max-w-conteudo grid-cols-1 gap-12 px-5 py-24 sm:px-8 md:grid-cols-2 md:py-32">
        <div className="min-w-0">
          <Revelar><Rotulo>Muito além de exposição</Rotulo></Revelar>
          <TituloMascara texto={'O que você encontra\nna feira'} className="mt-5 font-display text-[clamp(36px,5vw,60px)] font-semibold leading-[1.02] tracking-[-0.02em] text-marinho" />
          {/* Celular: cartões que deslizam, cada um com foto, título e texto. */}
          <div className="no-scrollbar -mx-5 mt-8 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 pb-2 md:hidden">
            {DIMENSOES.map((d) => (
              <article key={d.titulo} className="w-[80vw] max-w-[340px] flex-none snap-start overflow-hidden rounded-3xl bg-white ring-1 ring-marinho/10">
                <img src={img(d.imagem, true)} alt="" className="h-44 w-full object-cover" loading="lazy" />
                <div className="p-5">
                  <h3 className="font-display text-xl font-semibold text-marinho">{d.titulo}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-tinta/70">{d.texto}</p>
                </div>
              </article>
            ))}
          </div>
          <p className="mt-3 text-sm text-tinta/50 md:hidden">Arraste para o lado →</p>
          <ul className="mt-10 hidden divide-y divide-marinho/10 border-y border-marinho/10 md:block">
            {DIMENSOES.map((d, i) => {
              const on = i === ativa;
              return (
                <li key={d.titulo}>
                  <button
                    onMouseEnter={() => setAtiva(i)}
                    onFocus={() => setAtiva(i)}
                    onClick={() => setAtiva(i)}
                    className="group flex w-full items-start gap-5 py-5 text-left"
                    aria-expanded={on}
                  >
                    <span className={`mt-1.5 h-2.5 w-2.5 flex-none rounded-full transition-all duration-500 ease-suave ${on ? 'scale-125 bg-laranja' : 'bg-marinho/20'}`} />
                    <span className="flex-1">
                      <span className={`block font-display text-2xl font-semibold transition-colors duration-300 ${on ? 'text-marinho' : 'text-marinho/45 group-hover:text-marinho/70'}`}>{d.titulo}</span>
                      <AnimatePresence initial={false}>
                        {on && (
                          <motion.span
                            className="block overflow-hidden text-[16px] leading-relaxed text-tinta/70"
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                          >
                            <span className="block pt-2">{d.texto}</span>
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="relative hidden min-h-[380px] overflow-hidden rounded-[32px] bg-marinho md:block md:min-h-0">
          <AnimatePresence mode="popLayout">
            <motion.img
              key={ativa}
              src={img(DIMENSOES[ativa].imagem)}
              alt={DIMENSOES[ativa].titulo}
              className="absolute inset-0 h-full w-full object-cover"
              initial={{ opacity: 0, scale: 1.12, clipPath: 'inset(0 0 100% 0)' }}
              animate={{ opacity: 1, scale: 1, clipPath: 'inset(0 0 0% 0)' }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
            />
          </AnimatePresence>
          <div className="absolute inset-0 bg-gradient-to-t from-marinho-950/80 via-transparent" />
          <motion.p key={`t${ativa}`} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.6 }} className="absolute bottom-6 left-6 right-6 font-display text-3xl font-semibold text-white">
            {DIMENSOES[ativa].titulo}
          </motion.p>
        </div>
      </div>
    </section>
  );
}
