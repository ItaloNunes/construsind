import { AnimatePresence, motion, useMotionTemplate, useMotionValue } from 'framer-motion';
import { useState, type MouseEvent } from 'react';
import { COTAS, type Cota } from '../data/feira';
import { reaisCurto } from '../lib/formato';
import { Check, EASE, Revelar, Rotulo, Seta, TituloMascara } from '../components/ui';

export type Perfil = 'expositores' | 'instituicoes';
export type Escolha = { perfil: Perfil; cota: Cota['nome'] };

function Cartao({ cota, perfil, onEscolher, i }: { cota: Cota; perfil: Perfil; onEscolher: (e: Escolha) => void; i: number }) {
  const ouro = cota.nome === 'Ouro';
  const mx = useMotionValue(-400);
  const my = useMotionValue(-400);
  const luz = useMotionTemplate`radial-gradient(420px circle at ${mx}px ${my}px, ${ouro ? 'rgba(255,122,0,.22)' : 'rgba(11,31,85,.08)'}, transparent 70%)`;
  const mover = (e: MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    mx.set(e.clientX - r.left);
    my.set(e.clientY - r.top);
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.6, delay: i * 0.08, ease: EASE }}
      onMouseMove={mover}
      onMouseLeave={() => { mx.set(-400); my.set(-400); }}
      className={`group relative flex flex-col overflow-hidden rounded-[32px] p-8 sm:p-10 ${ouro ? 'bg-marinho text-white shadow-[0_40px_80px_-30px_rgba(11,31,85,.6)]' : 'bg-white text-tinta ring-1 ring-marinho/10'}`}
    >
      <motion.div className="pointer-events-none absolute inset-0" style={{ background: luz }} />
      {ouro && <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-laranja/30 blur-3xl" />}
      <div className="relative flex items-start justify-between gap-4">
        <div>
          <p className={`text-sm font-semibold ${ouro ? 'text-laranja-400' : 'text-marinho/50'}`}>Cota</p>
          <h3 className={`font-display text-5xl font-bold tracking-[-0.02em] ${ouro ? 'text-laranja' : 'text-slate-500'}`}>{cota.nome}</h3>
        </div>
        {ouro && <span className="rounded-full bg-laranja px-3 py-1 text-xs font-semibold">Mais completa</span>}
      </div>
      <p className={`relative mt-6 whitespace-nowrap font-display text-[clamp(44px,6vw,64px)] font-semibold leading-none tracking-[-0.03em] ${ouro ? '' : 'text-marinho'}`}>
        {reaisCurto(cota.valor)}
      </p>
      <p className={`relative mt-3 ${ouro ? 'text-white/70' : 'text-tinta/60'}`}>{cota.chamada}</p>
      <ul className={`relative mt-8 flex-1 space-y-3.5 border-t pt-8 ${ouro ? 'border-white/15' : 'border-marinho/10'}`}>
        {cota.itens.map((it) => (
          <li key={it.texto} className={`flex items-start gap-3 text-[15px] ${it.incluso ? '' : 'opacity-45'}`}>
            <Check ok={it.incluso} />
            <span className={it.incluso ? '' : 'line-through decoration-1'}>{it.texto}</span>
          </li>
        ))}
      </ul>
      <button
        onClick={() => onEscolher({ perfil, cota: cota.nome })}
        className={`relative mt-10 inline-flex h-14 items-center justify-between rounded-full pl-7 pr-2 font-semibold transition ${ouro ? 'bg-laranja text-white hover:bg-laranja-600' : 'bg-marinho text-white hover:bg-marinho-700'}`}
      >
        Quero a cota {cota.nome}
        <span className="grid h-10 w-10 place-items-center rounded-full bg-white/20 transition-transform duration-500 ease-suave group-hover:translate-x-1"><Seta className="h-5 w-5" /></span>
      </button>
    </motion.div>
  );
}

export default function Cotas({ onEscolher }: { onEscolher: (e: Escolha) => void }) {
  const [perfil, setPerfil] = useState<Perfil>('expositores');
  const grupo = COTAS[perfil];
  return (
    <section id="cotas" className="relative bg-creme text-tinta">
      <div className="mx-auto max-w-conteudo px-5 py-24 sm:px-8 md:py-32">
        <div className="flex flex-col items-start gap-8 md:flex-row md:items-end md:justify-between">
          <div>
            <Revelar><Rotulo>Escolha sua presença</Rotulo></Revelar>
            <TituloMascara texto={'Duas formas de\nconstruir protagonismo'} className="mt-5 font-display text-[clamp(36px,5vw,60px)] font-semibold leading-[1.02] tracking-[-0.02em] text-marinho" />
          </div>
          <div className="flex rounded-full bg-white p-1.5 ring-1 ring-marinho/10" role="tablist" aria-label="Tipo de participação">
            {(['expositores', 'instituicoes'] as Perfil[]).map((p) => (
              <button key={p} role="tab" aria-selected={perfil === p} onClick={() => setPerfil(p)} className={`relative whitespace-nowrap rounded-full px-4 py-3 text-sm font-medium transition-colors sm:px-5 sm:text-[15px] ${perfil === p ? 'text-white' : 'text-marinho/70 hover:text-marinho'}`}>
                {perfil === p && <motion.span layoutId="perfil-cota" className="absolute inset-0 rounded-full bg-marinho" transition={{ type: 'spring', stiffness: 380, damping: 32 }} />}
                <span className="relative">{COTAS[p].titulo}</span>
              </button>
            ))}
          </div>
        </div>
        <AnimatePresence mode="wait">
          <motion.p key={perfil} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-6 max-w-xl text-lg text-tinta/65">{grupo.resumo}</motion.p>
        </AnimatePresence>
        <div className="mt-12 grid gap-6 md:grid-cols-2">
          <AnimatePresence mode="popLayout">
            {grupo.cotas.map((c, i) => <Cartao key={perfil + c.nome} cota={c} perfil={perfil} onEscolher={onEscolher} i={i} />)}
          </AnimatePresence>
        </div>
        <p className="mt-6 text-sm text-tinta/50">Todas as cotas incluem estande de 9 m². São 90 estandes no total.</p>
      </div>
    </section>
  );
}
