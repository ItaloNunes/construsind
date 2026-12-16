import { motion, useScroll, useTransform } from 'framer-motion';
import { useRef } from 'react';
import { FEIRA, PROGRAMACAO } from '../data/feira';
import { img } from '../lib/formato';
import { irPara, useContagem } from '../lib/hooks';
import { EASE, Seta, Skyline, TituloMascara } from '../components/ui';

function Unidade({ v, rotulo }: { v: number; rotulo: string }) {
  const txt = String(v).padStart(2, '0');
  return (
    <div className="flex flex-col items-center">
      <div className="relative h-[1.1em] overflow-hidden font-display text-4xl font-semibold tabular-nums text-white sm:text-5xl">
        <motion.span key={txt} className="block" initial={{ y: '-100%', opacity: 0 }} animate={{ y: '0%', opacity: 1 }} transition={{ duration: 0.5, ease: EASE }}>
          {txt}
        </motion.span>
      </div>
      <span className="mt-1 text-xs text-white/60 sm:text-sm">{rotulo}</span>
    </div>
  );
}

export default function Hero() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const yFoto = useTransform(scrollYProgress, [0, 1], ['0%', '22%']);
  const escala = useTransform(scrollYProgress, [0, 1], [1.08, 1.2]);
  const opTexto = useTransform(scrollYProgress, [0, 0.6], [1, 0]);
  const yTexto = useTransform(scrollYProgress, [0, 1], ['0%', '-18%']);
  const c = useContagem(FEIRA.abertura);

  return (
    <section ref={ref} className="relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-marinho-950 text-white">
      <motion.div className="absolute inset-0 -z-10" style={{ y: yFoto }}>
        <motion.img
          src={img('feira-multidao')}
          alt=""
          className="h-full w-full object-cover"
          style={{ scale: escala }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.6, ease: EASE }}
        />
      </motion.div>
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(120%_80%_at_75%_10%,rgba(5,14,43,.25),rgba(5,14,43,.85)_60%,#050E2B)]" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-marinho-950/90 via-marinho-950/40 to-transparent" />
      <div className="grain absolute inset-0 -z-10 opacity-[.07]" />

      <motion.div style={{ opacity: opTexto, y: yTexto }} className="mx-auto flex w-full max-w-conteudo flex-1 flex-col justify-center px-5 pb-[17rem] pt-32 sm:px-8 lg:pb-48">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2, ease: EASE }}
          className="mb-7 inline-flex w-fit flex-wrap items-center gap-x-3 gap-y-1 rounded-full bg-white/10 px-4 py-2 text-sm ring-1 ring-white/15 backdrop-blur-md"
        >
          <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-laranja opacity-75" /><span className="relative inline-flex h-2 w-2 rounded-full bg-laranja" /></span>
          <span className="font-medium">{FEIRA.local}, {FEIRA.cidade}</span>
        </motion.div>

        <motion.p
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.3, ease: EASE }}
          className="mb-4 flex items-center gap-3 font-display text-[clamp(14px,1.6vw,19px)] font-semibold uppercase tracking-[0.12em] text-laranja"
        >
          <span className="h-0.5 w-10 bg-laranja" />Construsind 2027 · Feira da Construção Civil do Oeste Potiguar
        </motion.p>
        <TituloMascara
          as="h1"
          texto={'A maior feira da construção\ndo Oeste Potiguar.'}
          atraso={0.35}
          className="max-w-[18ch] font-display text-[clamp(40px,7vw,96px)] font-semibold leading-[0.98] tracking-[-0.025em] [&>span:last-child]:text-laranja"
        />

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.95, ease: EASE }}
          className="mt-7 max-w-xl text-lg leading-relaxed text-white/75 sm:text-xl"
        >
          Três dias em que quem constrói, vende e especifica se encontra no mesmo lugar. A {FEIRA.edicao} chega ainda maior: 90 estandes, rodada de negócios, Arena Científica e uma nova área externa. Realização Sinduscon Oeste RN.
        </motion.p>

        <motion.button
          type="button"
          onClick={() => irPara('programacao')}
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 1.0, ease: EASE }}
          className="group mt-7 flex w-fit flex-wrap items-stretch gap-2 text-left"
          aria-label="Ver a programação dos dias 18, 19 e 20 de março de 2027"
        >
          {PROGRAMACAO.map((d) => (
            <span key={d.dia} className="flex items-center gap-3 rounded-2xl bg-white/10 px-3.5 py-2.5 ring-1 ring-white/15 backdrop-blur-md transition group-hover:bg-white/15">
              <span className="font-display text-3xl font-semibold leading-none text-laranja sm:text-4xl">{d.dia}</span>
              <span className="leading-tight">
                <span className="block text-xs uppercase tracking-wider text-white/60">{d.curto} · mar</span>
                <span className="hidden text-[13px] font-medium text-white/90 sm:block">{d.destaque}</span>
              </span>
            </span>
          ))}
        </motion.button>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 1.1, ease: EASE }}
          className="mt-9 flex flex-wrap items-center gap-3"
        >
          <button onClick={() => irPara('cotas')} className="group inline-flex h-14 items-center gap-3 rounded-full bg-laranja pl-7 pr-2 text-base font-semibold shadow-[0_18px_50px_-12px_rgba(255,122,0,.8)] transition hover:bg-laranja-600">
            Ver cotas e estandes
            <span className="grid h-10 w-10 place-items-center rounded-full bg-white/20 transition-transform duration-500 ease-suave group-hover:translate-x-1"><Seta className="h-5 w-5" /></span>
          </button>
          <button onClick={() => irPara('feira')} className="inline-flex h-14 items-center rounded-full px-7 text-base font-medium ring-1 ring-white/25 backdrop-blur-sm transition hover:bg-white/10">
            Conhecer a feira
          </button>
        </motion.div>
      </motion.div>

      {/* Contagem regressiva */}
      <div className="absolute bottom-24 left-1/2 z-10 w-[min(92vw,560px)] -translate-x-1/2 sm:bottom-28 lg:left-auto lg:right-[max(2rem,calc((100vw-1240px)/2+2rem))] lg:translate-x-0">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1, delay: 1.3, ease: EASE }}
      >
        <div className="rounded-3xl bg-white/[.07] p-5 ring-1 ring-white/15 backdrop-blur-xl sm:p-6">
          <p className="mb-3 text-center text-sm text-white/70">{c.acabou ? 'A feira está acontecendo agora' : 'Faltam para a abertura'}</p>
          <div className="grid grid-cols-4 gap-2">
            <Unidade v={c.dias} rotulo="dias" />
            <Unidade v={c.horas} rotulo="horas" />
            <Unidade v={c.minutos} rotulo="minutos" />
            <Unidade v={c.segundos} rotulo="segundos" />
          </div>
        </div>
      </motion.div>
      </div>

      <Skyline className="pointer-events-none absolute inset-x-0 bottom-0 h-16 w-full sm:hidden" predios={22} cor="#FF7A00" />
      <Skyline className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-24 w-full sm:block" predios={56} cor="#FF7A00" />
      <div className="absolute inset-x-0 bottom-0 h-1.5 bg-laranja" />
    </section>
  );
}
