import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { COTAS, FEIRA, type Cota } from '../data/feira';
import { reaisCurto } from '../lib/formato';
import { Check, EASE, Revelar, Rotulo, Seta, TituloMascara } from '../components/ui';
import { abrirWhats } from '../components/ContatoWhats';

export type Perfil = 'expositores' | 'instituicoes';
export type Escolha = { perfil: Perfil; cota: Cota['nome'] };

const PERFIS: Perfil[] = ['expositores', 'instituicoes'];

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
    <motion.div key={perfil} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.5, ease: EASE }} className={`overflow-hidden rounded-[28px] bg-white ring-1 ring-marinho/10 ${perfil === 'expositores' ? 'rounded-tl-none' : ''}`}>
      <div className="border-b border-marinho/10 px-4 py-4 sm:px-6">
        <p className="font-display text-lg font-semibold text-marinho sm:text-xl">Planos para {COTAS[perfil].titulo.toLowerCase()}</p>
        <p className="mt-0.5 text-sm text-tinta/60">{COTAS[perfil].quem}</p>
      </div>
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

const BENEFICIOS_ASSOCIADO = [
  'Condição diferenciada para expor, apresentada pela secretaria executiva',
  'Atendimento direto com o Sinduscon Oeste RN para combinar a participação',
  'Possibilidade de condições de pagamento ajustadas ao associado',
  'Oportunidade de aproveitar a Rodada de Negócios e a Arena Científica',
  'Mais visibilidade para a sua marca junto ao setor da construção',
];

function Associado() {
  const texto = 'Olá, Melissa! Sou associado do Sinduscon Oeste RN e quero conhecer as condições especiais para expor na Construsind 2027.';
  return (
    <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.5, ease: EASE }} className="overflow-hidden rounded-[28px] rounded-tr-none bg-white text-marinho ring-1 ring-marinho/10">
      <div className="grid gap-8 p-6 sm:p-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
        <div>
          <span className="inline-flex rounded-full bg-laranja px-3 py-1 text-xs font-semibold uppercase tracking-wider">Exclusivo para associados</span>
          <h3 className="mt-4 font-display text-[clamp(26px,3.4vw,40px)] font-semibold leading-tight">Associado do Sinduscon Oeste RN tem condição especial.</h3>
          <p className="mt-3 max-w-xl text-tinta/70">O valor para associados não é divulgado no site. Fale com a organização, diga que é associado e receba a proposta.</p>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {BENEFICIOS_ASSOCIADO.map((b) => (
              <li key={b} className="flex gap-3 text-[15px] leading-snug text-tinta">
                <span className="mt-0.5 grid h-5 w-5 flex-none place-items-center rounded-full bg-laranja"><svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="white" strokeWidth="3.5" strokeLinecap="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></span>
                {b}
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-3xl bg-marinho p-6 text-center text-white sm:p-8">
          <img src="/logos/sinduscon-filiacoes-branco.png" alt="Sinduscon Oeste RN" className="mx-auto h-24 w-auto" loading="lazy" />
          <p className="mt-5 font-display text-xl font-semibold">É associado?</p>
          <p className="mt-1 text-sm text-white/70">Chame no WhatsApp e informe sua empresa.</p>
          <button type="button" onClick={() => abrirWhats({ origem: 'associado', titulo: 'Sou associado', texto })} className="mt-5 flex h-14 w-full items-center justify-center gap-2 rounded-full bg-[#25D366] text-base font-semibold text-white transition hover:brightness-95">
            Sou associado
            <Seta className="h-4 w-4" />
          </button>
          <p className="mt-3 text-xs text-white/55">{FEIRA.atendimento}</p>
        </div>
      </div>
    </motion.div>
  );
}

export default function Cotas({ onEscolher }: { onEscolher: (e: Escolha) => void }) {
  const [perfil, setPerfil] = useState<Perfil | 'associado'>('expositores');
  return (
    <section id="cotas" className="relative bg-creme text-tinta">
      <div className="mx-auto max-w-conteudo px-5 py-24 sm:px-8 md:py-32">
        <Revelar><Rotulo>Escolha sua presença</Rotulo></Revelar>
        <TituloMascara texto={'Escolha como\nparticipar'} className="mt-5 font-display text-[clamp(36px,5vw,60px)] font-semibold leading-[1.02] tracking-[-0.02em] text-marinho" />

        <p className="mt-10 font-display text-lg font-semibold text-marinho sm:text-xl">Você vai participar como:</p>

        {/* Abas grudadas na tabela: a aba ativa é da mesma cor do painel (NN/g: a aba deve estar conectada ao conteúdo que controla). */}
        <div className="relative mt-4">
          <div className="grid grid-cols-3 gap-1.5 sm:gap-3" role="tablist" aria-label="Tipo de participação">
            {[...PERFIS, 'associado' as const].map((p) => {
              const ativo = perfil === p;
              const menor = p === 'associado' ? 0 : Math.min(...COTAS[p].cotas.map((c) => c.valor));
              return (
                <button
                  key={p} id={`aba-${p}`} role="tab" aria-selected={ativo} aria-controls="painel-cotas" onClick={() => setPerfil(p)}
                  className={`group relative flex items-center gap-2 rounded-t-[18px] px-2.5 pb-4 pt-4 sm:rounded-t-[22px] text-left transition sm:gap-4 sm:px-6 sm:pb-5 sm:pt-5 ${ativo ? 'z-10 -mb-px bg-white text-marinho shadow-[0_-12px_30px_-18px_rgba(11,31,85,.35)] ring-1 ring-marinho/10 [clip-path:inset(-40px_-40px_0_-40px)]' : 'mb-2 rounded-b-[22px] bg-marinho text-white hover:bg-marinho-700'}`}
                >
                  {ativo && <span className="absolute inset-x-5 top-0 h-1 rounded-b bg-laranja" />}
                  <span className={`hidden h-11 w-11 flex-none place-items-center rounded-2xl sm:grid ${ativo ? 'bg-laranja text-white' : 'bg-white/10 text-white'}`}>{p === 'associado' ? <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z" /></svg> : <Icone perfil={p} />}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-display text-[17px] font-semibold leading-tight sm:text-xl">{p === 'expositores' ? 'Empresa' : p === 'instituicoes' ? 'Instituição' : 'Associado'}</span>
                    <span className={`mt-0.5 block truncate text-[11px] sm:text-sm ${ativo ? 'text-tinta/55' : 'text-white/65'}`}>{p === 'associado' ? <>Sinduscon<span className="hidden sm:inline"> · condição especial</span></> : <><span className="hidden sm:inline">{p === 'expositores' ? 'expositora' : 'parceira'} · </span><span className="sm:hidden">desde </span><span className="hidden sm:inline">a partir de </span>{reaisCurto(menor)}</>}</span>
                  </span>
                  {ativo ? (
                    <span className="hidden rounded-full bg-laranja/[0.12] px-2.5 py-1 text-[11px] font-semibold text-laranja-600 sm:inline">Vendo agora</span>
                  ) : (
                    <span className="flex flex-none items-center gap-1 text-xs font-semibold text-laranja-400 sm:text-sm">
                      <span className="hidden lg:inline">{p === 'associado' ? 'Ver condição' : 'Ver planos'}</span>
                      <motion.span animate={{ x: [0, 4, 0] }} transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}><Seta className="h-4 w-4" /></motion.span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <div id="painel-cotas" role="tabpanel" aria-labelledby={`aba-${perfil}`}>
            <AnimatePresence mode="wait">
              {perfil === 'associado' ? <Associado key="associado" /> : <Comparativo key={perfil} perfil={perfil} onEscolher={onEscolher} />}
            </AnimatePresence>
          </div>
        </div>
        <p className="mt-5 text-sm text-tinta/50">Todas as cotas incluem estande de 9 m². São 90 estandes no total, e a escolha do estande é feita com a equipe comercial.</p>
      </div>
    </section>
  );
}
