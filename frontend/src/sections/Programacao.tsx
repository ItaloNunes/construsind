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
        <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <Revelar><Rotulo>Programação · 18, 19 e 20 de março de 2027</Rotulo></Revelar>
            <TituloMascara texto={'Veja o que tem\nem cada dia.'} className="mt-5 font-display text-[clamp(34px,4.2vw,52px)] font-semibold leading-[1.04] tracking-[-0.02em] text-marinho" />
          </div>
          <Revelar atraso={0.1}><p className="max-w-sm text-tinta/65 lg:pb-2 lg:text-right">Requinte Buffet, Mossoró/RN. Escolha o dia para ver os horários.</p></Revelar>
        </div>

        <div className="mt-10 grid grid-cols-3 gap-3 lg:gap-4" role="tablist" aria-label="Dias da feira">
          {PROGRAMACAO.map((d, i) => {
            const on = i === dia;
            return (
              <button
                key={d.dia} role="tab" aria-selected={on} onClick={() => setDia(i)}
                className={`relative overflow-hidden rounded-2xl p-4 text-left transition-colors duration-500 sm:p-5 lg:flex lg:items-center lg:gap-5 lg:px-6 ${on ? 'text-white' : 'bg-white text-marinho ring-1 ring-marinho/10 hover:ring-marinho/30'}`}
              >
                {on && <motion.span layoutId="dia-on" className="absolute inset-0 bg-marinho" transition={{ type: 'spring', stiffness: 300, damping: 30 }} />}
                <span className="relative block font-display text-5xl font-semibold leading-none sm:text-6xl">{d.dia}</span>
                <span className="relative block">
                  <span className={`mt-2 block text-sm lg:mt-0 ${on ? 'text-white/70' : 'text-tinta/60'}`}><span className="sm:hidden">{d.curto}</span><span className="hidden sm:inline">{d.semana}</span> <span className={`hidden lg:inline ${on ? 'text-laranja-400' : 'text-tinta/40'}`}>· março</span></span>
                  <span className={`mt-1.5 block text-[13px] font-semibold leading-snug lg:text-[15px] ${on ? 'text-white' : 'text-marinho'}`}>{d.destaque}</span>
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-4 rounded-3xl bg-white p-2 ring-1 ring-marinho/10 sm:p-3 lg:mt-5">
          <AnimatePresence mode="wait">
            <motion.ol key={dia} initial="o" animate="v" exit="s" variants={{ o: {}, v: { transition: { staggerChildren: 0.06 } }, s: { opacity: 0, transition: { duration: 0.15 } } }} className="grid gap-1 md:grid-cols-2">
              {atual.itens.map((a) => (
                <motion.li key={a.titulo} variants={{ o: { opacity: 0, y: 12 }, v: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } } }} className="flex gap-5 rounded-2xl px-4 py-5 sm:px-6">
                  <span className="w-[72px] flex-none font-display text-2xl font-semibold tabular-nums text-laranja-600 sm:text-[28px]">{a.inicio}</span>
                  <div className="min-w-0">
                    <p className="font-display text-xl font-semibold leading-snug text-marinho sm:text-[22px]">{a.titulo}</p>
                    <p className="mt-1 text-[15px] text-tinta/60">
                      até {a.fim}{a.local ? ` · ${a.local}` : ''}
                      {a.nota && <span className="ml-2 inline-block rounded-full bg-laranja/10 px-2.5 py-0.5 text-xs font-semibold text-laranja-600">{a.nota}</span>}
                    </p>
                  </div>
                </motion.li>
              ))}
            </motion.ol>
          </AnimatePresence>
          <p className="px-4 pb-3 pt-1 text-sm text-tinta/45 sm:px-6">{atual.semana}, {atual.data} de 2027 · horário de Brasília</p>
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
