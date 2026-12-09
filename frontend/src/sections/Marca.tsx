import { motion, useScroll, useTransform } from 'framer-motion';
import { useRef } from 'react';
import { AMPLIFICACAO, JORNADA } from '../data/feira';
import { img } from '../lib/formato';
import { EASE, Revelar, Rotulo, TituloMascara } from '../components/ui';

export function Amplificacao() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 80%', 'end 60%'] });
  const linha = useTransform(scrollYProgress, [0, 1], ['0%', '100%']);
  return (
    <section className="bg-marinho-900 text-white">
      <div className="mx-auto max-w-conteudo px-5 py-24 sm:px-8 md:py-32">
        <div className="grid gap-12 lg:grid-cols-2 lg:gap-20">
          <div>
            <Revelar><Rotulo claro>Instituições parceiras</Rotulo></Revelar>
            <TituloMascara texto={'Sua marca entra na\nconversa do setor'} className="mt-5 font-display text-[clamp(36px,5vw,60px)] font-semibold leading-[1.02] tracking-[-0.02em]" />
            <div ref={ref} className="relative mt-12 pl-8">
              <div className="absolute bottom-2 left-[5px] top-2 w-px bg-white/15" />
              <motion.div className="absolute left-[5px] top-2 w-px bg-laranja" style={{ height: linha }} />
              {JORNADA.map((j, i) => (
                <Revelar key={j.titulo} atraso={i * 0.08} className="relative pb-8 last:pb-0">
                  <span className="absolute -left-8 top-2 h-[11px] w-[11px] rounded-full bg-laranja ring-4 ring-marinho-900" />
                  <p className="font-display text-2xl font-semibold">{j.titulo}</p>
                  <p className="mt-1 text-white/60">{j.texto}</p>
                </Revelar>
              ))}
            </div>
          </div>
          <div>
            <Revelar><p className="text-lg text-white/70">A presença da sua marca começa antes da feira. O plano de mídia leva o seu nome para a cidade, a imprensa e as telas:</p></Revelar>
            <motion.ul className="mt-8 grid gap-3 sm:grid-cols-2" initial="o" whileInView="v" viewport={{ once: true, margin: '-60px' }} variants={{ o: {}, v: { transition: { staggerChildren: 0.06 } } }}>
              {AMPLIFICACAO.map((a) => (
                <motion.li
                  key={a.titulo}
                  variants={{ o: { opacity: 0, y: 18 }, v: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE } } }}
                  whileHover={{ y: -4 }}
                  className="rounded-2xl bg-white/[.04] p-5 ring-1 ring-white/10 transition-colors hover:bg-white/[.08]"
                >
                  <p className="font-display text-lg font-semibold">{a.titulo}</p>
                  <p className="mt-1 text-sm text-white/55">{a.texto}</p>
                </motion.li>
              ))}
            </motion.ul>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Ciencia() {
  return (
    <section className="bg-white text-tinta">
      <div className="mx-auto grid max-w-conteudo items-center gap-12 px-5 py-24 sm:px-8 md:grid-cols-2 md:py-32">
        <div>
          <Revelar><Rotulo>Inovação e conhecimento</Rotulo></Revelar>
          <TituloMascara texto={'SEMPAT 2027 na\nArena científica'} className="mt-5 font-display text-[clamp(36px,5vw,60px)] font-semibold leading-[1.02] tracking-[-0.02em] text-marinho" />
          <Revelar atraso={0.1}>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-tinta/70">A inovação é destaque na Construsind. Nesta 3ª edição, a parceria com a SEMPAT volta com palestras e minicursos, ao lado da ALCONPAT Brasil. Sexta-feira, 19 de março, das 18h30 às 22h.</p>
          </Revelar>
          <Revelar atraso={0.2}>
            <div className="mt-10 flex flex-wrap items-end gap-x-10 gap-y-4">
              <span className="font-display text-5xl font-bold tracking-[-0.03em] text-tinta">sempat<sup className="ml-1 align-top text-base font-semibold text-emerald-600">RN</sup></span>
              <span className="font-display text-3xl font-semibold tracking-[-0.01em] text-marinho">ALCONPAT <span className="text-emerald-600">Brasil</span></span>
            </div>
          </Revelar>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {['feira-palco', 'feira-placa', 'feira-lounge', 'feira-noite'].map((s, i) => (
            <Revelar key={s} atraso={i * 0.08} className={i % 2 ? 'mt-10' : ''}>
              <div className="aspect-[4/5] overflow-hidden rounded-3xl">
                <img src={img(s, true)} alt="" className="h-full w-full object-cover transition duration-700 ease-suave hover:scale-105" loading="lazy" />
              </div>
            </Revelar>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Cultura() {
  return (
    <section className="relative overflow-hidden bg-laranja text-white">
      <div className="mx-auto grid max-w-conteudo items-center gap-12 px-5 py-24 sm:px-8 md:grid-cols-[1fr_1.1fr] md:py-28">
        <Revelar className="relative order-2 md:order-1">
          <div className="relative mx-auto aspect-square max-w-[460px]">
            <div className="absolute left-[18%] top-0 h-[62%] w-[62%] overflow-hidden rounded-full bg-marinho ring-8 ring-laranja">
              <img src={img('feira-multidao', true)} alt="Visitantes nos corredores da Construsind 2026" className="h-full w-full object-cover" loading="lazy" />
            </div>
            <div className="absolute bottom-0 left-0 h-[64%] w-[64%] overflow-hidden rounded-full ring-8 ring-laranja">
              <img src={img('feira-abertura', true)} alt="Público na abertura da Construsind 2026" className="h-full w-full object-cover" loading="lazy" />
            </div>
            <div className="absolute right-0 top-[22%] h-[50%] w-[50%] overflow-hidden rounded-full ring-8 ring-laranja">
              <img src={img('feira-lounge', true)} alt="Espaço de convivência acessível" className="h-full w-full object-cover" loading="lazy" />
            </div>
          </div>
        </Revelar>
        <div className="order-1 md:order-2">
          <Revelar><Rotulo claro><span className="text-white/90">Cultura e inclusão</span></Rotulo></Revelar>
          <TituloMascara texto={'Uma feira que\nacolhe a todos'} className="mt-5 font-display text-[clamp(36px,5vw,60px)] font-semibold leading-[1.02] tracking-[-0.02em]" />
          <Revelar atraso={0.1}><p className="mt-6 max-w-lg text-lg text-white/90">A Construsind valoriza os talentos da região, a cultura local e a diversidade de quem participa do evento.</p></Revelar>
          <ul className="mt-8 divide-y divide-white/25 border-y border-white/25">
            {['Apresentações culturais', 'Talentos da região no palco', 'Acessibilidade e inclusão'].map((t, i) => (
              <Revelar key={t} atraso={0.15 + i * 0.06}><li className="py-4 font-display text-xl font-medium">{t}</li></Revelar>
            ))}
          </ul>
          <Revelar atraso={0.3}><p className="mt-6 inline-flex rounded-full bg-marinho px-5 py-2.5 font-semibold">Programação cultural: 20h às 22h</p></Revelar>
        </div>
      </div>
    </section>
  );
}
