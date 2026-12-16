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
        <motion.p
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.2, ease: EASE }}
          className="flex items-center gap-3 font-display text-[clamp(13px,1.5vw,18px)] font-semibold uppercase tracking-[0.12em] text-laranja"
        >
          <span className="h-0.5 w-8 flex-none bg-laranja sm:w-10" />Construsind 2027 · Feira da Construção Civil do Oeste Potiguar
        </motion.p>

        {/* Data em destaque: é a primeira informação que o visitante precisa (o quê, quando, onde). */}
        <motion.button
          type="button"
          onClick={() => irPara('programacao')}
          initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.35, ease: EASE }}
          className="group mt-5 flex w-fit flex-wrap items-center gap-x-5 gap-y-3 text-left"
          aria-label="18, 19 e 20 de março de 2027, no Requinte Buffet, em Mossoró. Ver a programação"
        >
          <span className="flex gap-1.5 sm:gap-2">
            {PROGRAMACAO.map((d, i) => (
              <motion.span
                key={d.dia}
                initial={{ opacity: 0, y: 14, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.6, delay: 0.45 + i * 0.1, ease: EASE }}
                className="flex w-[clamp(64px,8.5vw,104px)] flex-col items-center rounded-2xl bg-white py-2 text-marinho shadow-[0_18px_40px_-18px_rgba(0,0,0,.7)] transition group-hover:-translate-y-0.5 sm:py-3"
              >
                <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-laranja-600 sm:text-xs">{d.curto}</span>
                <span className="font-display text-[clamp(36px,5.4vw,68px)] font-bold leading-none tabular-nums">{d.dia}</span>
              </motion.span>
            ))}
          </span>
          <span className="leading-tight">
            <span className="block font-display text-[clamp(30px,4.4vw,56px)] font-bold uppercase leading-none tracking-[-0.01em]">Março<span className="text-laranja"> 2027</span></span>
            <span className="mt-2 block text-[15px] text-white/85 sm:text-lg">{FEIRA.local} · {FEIRA.cidade}</span>
            <span className="mt-0.5 flex items-center gap-1.5 text-sm font-medium text-laranja-400 sm:text-[15px]">Ver o que acontece em cada dia <Seta className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" /></span>
          </span>
        </motion.button>

        <TituloMascara
          as="h1"
          texto={'A maior feira da construção\ndo Oeste Potiguar.'}
          atraso={0.6}
          className="mt-8 max-w-[22ch] font-display text-[clamp(30px,4.6vw,64px)] font-semibold leading-[1.02] tracking-[-0.02em] [&>span:last-child]:text-laranja"
        />

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.95, ease: EASE }}
          className="mt-4 max-w-xl text-base leading-relaxed text-white/75 sm:text-lg"
        >
          De 18 a 20 de março de 2027, em Mossoró: 90 estandes, rodada de negócios e Arena Científica. <strong className="font-semibold text-white">Garanta o seu estande.</strong>
        </motion.p>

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
        <div className="mb-4 flex items-center justify-center gap-4">
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-white/60">Realização</span>
          <img src="/logos/sinduscon-filiacoes-branco.png" alt="Sinduscon Oeste RN, filiado à FIERN e à CBIC" className="h-14 w-auto sm:h-[72px]" />
        </div>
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
