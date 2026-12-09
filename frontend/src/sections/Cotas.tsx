import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { COTAS, type Cota } from '../data/feira';
import { reaisCurto } from '../lib/formato';
import { Check, EASE, Revelar, Rotulo, Seta, TituloMascara } from '../components/ui';

export type Perfil = 'expositores' | 'instituicoes';
export type Escolha = { perfil: Perfil; cota: Cota['nome'] };

const PERFIS: Perfil[] = ['expositores', 'instituicoes'];

function Passo({ n, texto }: { n: number; texto: string }) {
  return (
    <p className="flex items-center gap-3 text-sm font-semibold uppercase tracking-[0.14em] text-marinho/60">
      <span className="grid h-7 w-7 place-items-center rounded-full bg-marinho text-xs text-white">{n}</span>
      {texto}
    </p>
  );
}

function Icone({ perfil }: { perfil: Perfil }) {
  return perfil === 'expositores' ? (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l1.5-5h15L21 9M3 9h18M3 9v11h18V9M9 20v-6h6v6" /></svg>
  ) : (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 21h18M5 21V10M19 21V10M9 21v-7M15 21v-7M2 10l10-6 10 6" /></svg>
  );
}

function Comparativo({ perfil, onEscolher }: { perfil: Perfil; onEscolher: (e: Escolha) => void }) {
  const [ouro, prata] = COTAS[perfil].cotas;
  const linhas = ouro.itens.map((it, k) => ({ texto: it.texto, ouro: it.incluso, prata: prata.itens[k]?.incluso ?? false }));
  const exclusivos = linhas.filter((l) => l.ouro && !l.prata).length;
  const col = 'w-[84px] sm:w-[220px] flex-none';

  return (
    <motion.div key={perfil} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.5, ease: EASE }} className="overflow-hidden rounded-[28px] bg-white ring-1 ring-marinho/10">
      {/* cabeçalho */}
      <div className="flex items-stretch border-b border-marinho/10">
        <div className="flex flex-1 items-end p-4 sm:p-6">
          <p className="text-sm text-tinta/55">O que vem em cada cota</p>
        </div>
        <div className={`${col} relative bg-marinho p-3 text-center text-white sm:p-6`}>
          <span className="absolute inset-x-0 top-0 h-1 bg-laranja" />
          <p className="font-display text-xl font-bold text-laranja sm:text-3xl">Ouro</p>
          <p className="mt-1 whitespace-nowrap font-display text-[15px] font-semibold sm:text-3xl">{reaisCurto(ouro.valor)}</p>
          <p className="mt-2 hidden text-xs text-white/65 sm:block">{ouro.chamada}</p>
          <span className="mt-2 inline-block rounded-full bg-laranja px-2 py-0.5 text-[10px] font-semibold sm:text-xs">Mais completa</span>
        </div>
        <div className={`${col} p-3 text-center sm:p-6`}>
          <p className="font-display text-xl font-bold text-slate-500 sm:text-3xl">Prata</p>
          <p className="mt-1 whitespace-nowrap font-display text-[15px] font-semibold text-marinho sm:text-3xl">{reaisCurto(prata.valor)}</p>
          <p className="mt-2 hidden text-xs text-tinta/55 sm:block">{prata.chamada}</p>
        </div>
      </div>

      {/* itens */}
      <ul>
        {linhas.map((l, k) => {
          const so = l.ouro && !l.prata;
          return (
            <motion.li key={l.texto} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + k * 0.04, duration: 0.4, ease: EASE }} className="flex items-stretch border-b border-marinho/[0.06] last:border-0">
              <div className="flex flex-1 flex-wrap items-center gap-x-2 gap-y-1 px-4 py-3.5 text-[14px] sm:px-6 sm:text-[15px]">
                {l.texto}
                {so && <span className="rounded-full bg-laranja/[0.12] px-2 py-0.5 text-[11px] font-semibold text-laranja-600">só na Ouro</span>}
              </div>
              <div className={`${col} grid place-items-center bg-marinho/[0.04]`}><Check ok={l.ouro} /></div>
              <div className={`${col} grid place-items-center`}><Check ok={l.prata} /></div>
            </motion.li>
          );
        })}
      </ul>

      {/* ações */}
      <div className="flex flex-col gap-3 border-t border-marinho/10 bg-creme/60 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <p className="text-sm text-tinta/65">
          A Ouro custa <strong className="text-marinho">{reaisCurto(ouro.valor - prata.valor)} a mais</strong> e inclui {exclusivos} {exclusivos === 1 ? 'benefício extra' : 'benefícios extras'}.
        </p>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <button onClick={() => onEscolher({ perfil, cota: 'Ouro' })} className="group inline-flex h-12 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-laranja px-3 sm:px-5 text-sm font-semibold text-white transition hover:bg-laranja-600 sm:text-[15px]">
            Quero a Ouro <Seta className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </button>
          <button onClick={() => onEscolher({ perfil, cota: 'Prata' })} className="group inline-flex h-12 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-marinho px-3 sm:px-5 text-sm font-semibold text-white transition hover:bg-marinho-700 sm:text-[15px]">
            Quero a Prata <Seta className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </button>
        </div>
      </div>
    </motion.div>
  );
}

export default function Cotas({ onEscolher }: { onEscolher: (e: Escolha) => void }) {
  const [perfil, setPerfil] = useState<Perfil>('expositores');
  return (
    <section id="cotas" className="relative bg-creme text-tinta">
      <div className="mx-auto max-w-conteudo px-5 py-24 sm:px-8 md:py-32">
        <Revelar><Rotulo>Escolha sua presença</Rotulo></Revelar>
        <TituloMascara texto={'Duas formas de\nconstruir protagonismo'} className="mt-5 font-display text-[clamp(36px,5vw,60px)] font-semibold leading-[1.02] tracking-[-0.02em] text-marinho" />

        <div className="mt-12"><Passo n={1} texto="Quem é você?" /></div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Tipo de participação">
          {PERFIS.map((p) => {
            const ativo = perfil === p;
            const menor = Math.min(...COTAS[p].cotas.map((c) => c.valor));
            return (
              <button
                key={p} role="radio" aria-checked={ativo} onClick={() => setPerfil(p)}
                className={`relative flex items-start gap-4 rounded-3xl p-5 text-left transition sm:p-6 ${ativo ? 'bg-marinho text-white shadow-[0_24px_50px_-24px_rgba(11,31,85,.6)]' : 'bg-white ring-1 ring-marinho/10 hover:ring-marinho/30'}`}
              >
                <span className={`grid h-12 w-12 flex-none place-items-center rounded-2xl ${ativo ? 'bg-laranja text-white' : 'bg-marinho/5 text-marinho'}`}><Icone perfil={p} /></span>
                <span className="flex-1">
                  <span className="flex items-center justify-between gap-3">
                    <span className={`font-display text-lg font-semibold sm:text-xl ${ativo ? '' : 'text-marinho'}`}>{COTAS[p].titulo}</span>
                    <span className={`grid h-6 w-6 flex-none place-items-center rounded-full border-2 ${ativo ? 'border-laranja bg-laranja' : 'border-marinho/20'}`}>
                      {ativo && <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="white" strokeWidth="3.5" strokeLinecap="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>}
                    </span>
                  </span>
                  <span className={`mt-1 block text-sm leading-relaxed ${ativo ? 'text-white/70' : 'text-tinta/60'}`}>{COTAS[p].quem}</span>
                  <span className={`mt-3 block text-sm font-semibold ${ativo ? 'text-laranja-400' : 'text-marinho'}`}>A partir de {reaisCurto(menor)}</span>
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-12"><Passo n={2} texto="Compare e escolha a cota" /></div>
        <div className="mt-4">
          <AnimatePresence mode="wait">
            <Comparativo key={perfil} perfil={perfil} onEscolher={onEscolher} />
          </AnimatePresence>
        </div>
        <p className="mt-5 text-sm text-tinta/50">Todas as cotas incluem estande de 9 m². São 90 estandes no total, e a escolha do estande é feita com a equipe comercial.</p>
      </div>
    </section>
  );
}
