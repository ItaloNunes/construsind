import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { PARALELO, PROGRAMACAO } from '../data/feira';
import { EASE, Revelar, Rotulo, TituloMascara } from '../components/ui';

export default function Programacao() {
  const [dia, setDia] = useState(0);
  const atual = PROGRAMACAO[dia];
  return (
    <section id="programacao" className="bg-creme text-tinta">
      <div className="mx-auto max-w-conteudo px-5 py-24 sm:px-8 md:py-32">
        <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
          <div>
            <Revelar><Rotulo>Programação · 18, 19 e 20 de março de 2027</Rotulo></Revelar>
            <TituloMascara texto={'18, 19 e 20 de março.\nVeja o que tem em cada dia.'} className="mt-5 font-display text-[clamp(36px,5vw,60px)] font-semibold leading-[1.02] tracking-[-0.02em] text-marinho" />
            <div className="mt-10 grid grid-cols-3 gap-3" role="tablist" aria-label="Dias da feira">
              {PROGRAMACAO.map((d, i) => {
                const on = i === dia;
                return (
                  <button
                    key={d.dia} role="tab" aria-selected={on} onClick={() => setDia(i)}
                    className={`relative overflow-hidden rounded-2xl p-4 text-left transition-colors duration-500 sm:p-5 ${on ? 'text-white' : 'bg-white text-marinho ring-1 ring-marinho/10 hover:ring-marinho/25'}`}
                  >
                    {on && <motion.span layoutId="dia-on" className="absolute inset-0 bg-marinho" transition={{ type: 'spring', stiffness: 300, damping: 30 }} />}
                    <span className="relative block font-display text-5xl font-semibold leading-none sm:text-6xl">{d.dia}</span>
                    <span className={`relative mt-2 block text-sm ${on ? 'text-white/70' : 'text-tinta/60'}`}>{d.semana}</span>
                    <span className={`relative block text-xs ${on ? 'text-laranja-400' : 'text-tinta/40'}`}>março</span>
                    <span className={`relative mt-3 block text-[13px] font-semibold leading-snug ${on ? 'text-white' : 'text-marinho'}`}>{d.destaque}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="min-h-[300px]">
            <AnimatePresence mode="wait">
              <motion.ol key={dia} initial="o" animate="v" exit="s" variants={{ o: {}, v: { transition: { staggerChildren: 0.08 } }, s: { opacity: 0, transition: { duration: 0.2 } } }} className="divide-y divide-marinho/10 border-y border-marinho/10">
                {atual.itens.map((a) => (
                  <motion.li key={a.titulo} variants={{ o: { opacity: 0, x: 24 }, v: { opacity: 1, x: 0, transition: { duration: 0.6, ease: EASE } } }} className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 py-7 sm:gap-x-10">
                    <span className="whitespace-nowrap font-display text-3xl font-semibold tabular-nums text-laranja-600 sm:text-4xl">{a.inicio}</span>
                    <div>
                      <p className="font-display text-2xl font-semibold text-marinho sm:text-[28px]">{a.titulo}</p>
                      <p className="mt-1 text-[15px] text-tinta/60">
                        até {a.fim}{a.local ? ` · ${a.local}` : ''}
                        {a.nota && <span className="ml-2 rounded-full bg-laranja/10 px-2.5 py-0.5 text-xs font-semibold text-laranja-600">{a.nota}</span>}
                      </p>
                    </div>
                  </motion.li>
                ))}
              </motion.ol>
            </AnimatePresence>
            <p className="mt-4 text-sm text-tinta/50">{atual.data} de 2027 · horário de Brasília</p>
          </div>
        </div>

        <Revelar atraso={0.1}>
          <div className="mt-16 overflow-hidden rounded-[28px] bg-marinho text-white">
            <div className="grid sm:grid-cols-[auto_1fr]">
              <div className="flex items-center bg-laranja px-7 py-5 font-display text-lg font-semibold sm:py-0">Todos os dias,<br className="hidden sm:block" /> em paralelo</div>
              <ul className="grid divide-y divide-white/10 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                {PARALELO.map((p) => (
                  <li key={p.titulo} className="px-7 py-6">
                    <p className="font-display text-xl font-semibold">{p.titulo}</p>
                    <p className="mt-1 whitespace-nowrap tabular-nums text-laranja-400">{p.inicio} às {p.fim}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Revelar>
      </div>
    </section>
  );
}
