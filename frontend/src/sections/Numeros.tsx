import { motion } from 'framer-motion';
import { CRESCIMENTO, PESQUISA, RODADA, TAMANHO_2026 } from '../data/feira';
import { formatar, img } from '../lib/formato';
import { Contador, EASE, Revelar, Rotulo, TituloMascara } from '../components/ui';

function BarraComparativa({ i }: { i: number }) {
  const l = CRESCIMENTO[i];
  const pctAntes = (l.antes / l.depois) * 100;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-x-6 gap-y-3 border-b border-marinho/10 py-6">
      <div>
        <p className="text-[15px] text-tinta/70">{l.rotulo}</p>
        <p className="mt-1 font-display text-4xl font-semibold text-marinho sm:text-5xl"><Contador valor={l.depois} fmt={l.fmt} /></p>
      </div>
      <span className="mb-2 rounded-full bg-laranja/10 px-3 py-1 font-display text-lg font-semibold text-laranja-600">{l.variacao}</span>
      <div className="col-span-2 space-y-1.5">
        <div className="flex items-center gap-3">
          <span className="w-10 text-xs text-tinta/50">2025</span>
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-marinho/5">
            <motion.div className="h-full rounded-full bg-marinho/30" initial={{ width: 0 }} whileInView={{ width: `${pctAntes}%` }} viewport={{ once: true }} transition={{ duration: 1.4, ease: EASE }} />
          </div>
          <span className="w-20 text-right text-xs tabular-nums text-tinta/50">{formatar(l.antes, l.fmt)}</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="w-10 text-xs font-semibold text-marinho">2026</span>
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-marinho/5">
            <motion.div className="h-full rounded-full bg-gradient-to-r from-laranja-600 to-laranja" initial={{ width: 0 }} whileInView={{ width: '100%' }} viewport={{ once: true }} transition={{ duration: 1.8, delay: 0.2, ease: EASE }} />
          </div>
          <span className="w-20 text-right text-xs font-semibold tabular-nums text-marinho">{formatar(l.depois, l.fmt)}</span>
        </div>
      </div>
    </div>
  );
}

export function Crescimento() {
  return (
    <section id="numeros" className="bg-creme text-tinta">
      <div className="mx-auto max-w-conteudo px-5 py-24 sm:px-8 md:py-32">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.15fr] lg:gap-20">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <Revelar><Rotulo>2025 × 2026</Rotulo></Revelar>
            <TituloMascara texto={'Crescimento que\npode ser medido'} className="mt-5 font-display text-[clamp(36px,5vw,60px)] font-semibold leading-[1.02] tracking-[-0.02em] text-marinho" />
            <Revelar atraso={0.1}>
              <div className="mt-10 rounded-[28px] bg-marinho p-8 text-white">
                <p className="font-display text-[clamp(64px,9vw,112px)] font-bold leading-none tracking-[-0.04em] text-laranja">
                  <Contador valor={12.7} fmt="x" duracao={2.2} />
                </p>
                <p className="mt-3 text-lg text-white/75">em volume de vendas de uma edição para a outra: de R$ 2,5 milhões para R$ 31,8 milhões. E esse número veio de apenas 16 participantes que informaram seus resultados.</p>
              </div>
            </Revelar>
          </div>
          <div>
            {CRESCIMENTO.map((_, i) => (
              <Revelar key={i} atraso={i * 0.05}><BarraComparativa i={i} /></Revelar>
            ))}
            <p className="mt-4 text-sm text-tinta/50">Fonte: apuração da Construsind 2026 com expositores e participantes da rodada.</p>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Tamanho2026() {
  return (
    <section className="relative overflow-hidden bg-marinho-950 text-white">
      <img src={img('feira-abertura')} alt="" className="absolute inset-0 h-full w-full object-cover opacity-25" loading="lazy" />
      <div className="absolute inset-0 bg-gradient-to-b from-marinho-950 via-marinho-950/70 to-marinho-950" />
      <div className="relative mx-auto max-w-conteudo px-5 py-24 sm:px-8 md:py-32">
        <Revelar><Rotulo claro>O tamanho de 2026</Rotulo></Revelar>
        <TituloMascara texto="Uma edição que mudou o patamar" className="mt-5 max-w-3xl font-display text-[clamp(36px,5vw,60px)] font-semibold leading-[1.02] tracking-[-0.02em]" />
        <Revelar atraso={0.1}>
          <p className="mt-8 font-display text-[clamp(52px,9vw,128px)] font-bold leading-none tracking-[-0.035em] text-laranja">
            <Contador valor={31.8} fmt="mi" />
          </p>
          <p className="mt-3 max-w-xl text-lg text-white/70">em vendas diretas e na rodada de negócios, segundo os 16 participantes que responderam à apuração.</p>
        </Revelar>
        <motion.div className="mt-16 grid grid-cols-2 gap-px overflow-hidden rounded-3xl bg-white/10 ring-1 ring-white/10 lg:grid-cols-4" initial="o" whileInView="v" viewport={{ once: true }} variants={{ o: {}, v: { transition: { staggerChildren: 0.1 } } }}>
          {TAMANHO_2026.map((t) => (
            <motion.div key={t.rotulo} variants={{ o: { opacity: 0, y: 20 }, v: { opacity: 1, y: 0, transition: { duration: 0.8, ease: EASE } } }} className="bg-marinho-950/80 p-6 backdrop-blur sm:p-8">
              <p className="font-display text-4xl font-semibold sm:text-5xl"><Contador valor={t.valor} fmt={t.fmt} />{'sufixo' in t ? <span className="text-white/40">{t.sufixo}</span> : null}</p>
              <p className="mt-2 text-sm text-white/60 sm:text-[15px]">{t.rotulo}</p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

function Anel({ pct, cor }: { pct: number; cor: string }) {
  const r = 70;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative mx-auto h-44 w-44 sm:h-48 sm:w-48">
      <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90">
        <circle cx="80" cy="80" r={r} fill="none" stroke="currentColor" strokeWidth="10" className="text-marinho/[.07]" />
        <motion.circle
          cx="80" cy="80" r={r} fill="none" stroke={cor} strokeWidth="10" strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          whileInView={{ strokeDashoffset: c * (1 - pct / 100) }}
          viewport={{ once: true }}
          transition={{ duration: 1.8, ease: EASE }}
        />
      </svg>
      <span className="absolute inset-0 grid place-items-center font-display text-5xl font-semibold text-marinho"><span><Contador valor={pct} />%</span></span>
    </div>
  );
}

export function Pesquisa() {
  return (
    <section className="bg-white text-tinta">
      <div className="mx-auto max-w-conteudo px-5 py-24 sm:px-8 md:py-32">
        <Revelar><Rotulo>Pesquisa pós-feira com expositores</Rotulo></Revelar>
        <TituloMascara texto="Quem participou reconheceu o potencial" className="mt-5 max-w-3xl font-display text-[clamp(36px,5vw,60px)] font-semibold leading-[1.02] tracking-[-0.02em] text-marinho" />
        <div className="mt-16 grid gap-12 sm:grid-cols-3">
          {PESQUISA.map((p, i) => (
            <Revelar key={p.titulo} atraso={i * 0.12} className="text-center">
              <Anel pct={p.pct} cor={p.cor} />
              <h3 className="mt-6 font-display text-2xl font-semibold text-marinho">{p.titulo}</h3>
              <p className="mx-auto mt-2 max-w-[28ch] text-[15px] leading-relaxed text-tinta/65">{p.texto}</p>
            </Revelar>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Rodada() {
  return (
    <section className="relative overflow-hidden bg-marinho text-white">
      <div className="mx-auto grid max-w-conteudo items-center gap-14 px-5 py-24 sm:px-8 md:py-32 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <Revelar><Rotulo claro>Conexões que viram negócios</Rotulo></Revelar>
          <TituloMascara texto={'Oferta e demanda\nna mesma mesa'} className="mt-5 font-display text-[clamp(36px,5vw,60px)] font-semibold leading-[1.02] tracking-[-0.02em]" />
          <Revelar atraso={0.1}>
            <p className="mt-8 font-display text-[clamp(36px,5.4vw,68px)] font-bold leading-none tracking-[-0.03em] text-laranja"><Contador valor={RODADA.valor} fmt="brl" duracao={2.6} /></p>
            <p className="mt-3 text-lg text-white/70">em negócios fechados e encaminhados na rodada de 2026.</p>
          </Revelar>
          <div className="mt-12 grid grid-cols-3 gap-6 border-t border-white/15 pt-8">
            {[[RODADA.reunioes, 'reuniões'], [RODADA.ancoras, 'empresas âncoras'], [RODADA.fornecedores, 'fornecedores']].map(([v, r]) => (
              <div key={r as string}>
                <p className="font-display text-5xl font-semibold"><Contador valor={v as number} /></p>
                <p className="mt-1 text-sm text-white/60">{r}</p>
              </div>
            ))}
          </div>
        </div>
        <Revelar atraso={0.15} className="relative">
          <div className="relative aspect-square overflow-hidden rounded-full ring-8 ring-white/5">
            <img src={img('feira-convivencia')} alt="Visitantes e expositores conversando em estandes" className="h-full w-full object-cover" loading="lazy" />
          </div>
          <motion.div className="absolute -inset-4 rounded-full border border-dashed border-laranja/40" animate={{ rotate: 360 }} transition={{ duration: 60, repeat: Infinity, ease: 'linear' }} />
        </Revelar>
      </div>
    </section>
  );
}

export function Resultados() {
  return (
    <section id="numeros" className="bg-creme text-tinta">
      <div className="mx-auto max-w-conteudo px-5 py-20 sm:px-8 md:py-28">
        <div className="grid gap-6 lg:grid-cols-2 lg:items-end">
          <div>
            <Revelar><Rotulo>Resultados da edição 2026</Rotulo></Revelar>
            <TituloMascara texto={'Em 2026, a feira\nmudou de patamar.'} className="mt-5 font-display text-[clamp(36px,5vw,60px)] font-semibold leading-[1.02] tracking-[-0.02em] text-marinho" />
          </div>
          <Revelar atraso={0.1}><p className="text-lg text-tinta/70 lg:pb-2">A 3ª edição chega maior: área externa na Rua Dracon de Albuquerque e uma Arena Científica nova.</p></Revelar>
        </div>
        <div className="mt-12 grid gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
          <div className="border-t border-marinho/10">
            {CRESCIMENTO.map((_, i) => <BarraComparativa key={i} i={i} />)}
          </div>
          <div className="flex flex-col gap-4">
            <Revelar className="rounded-3xl bg-marinho p-7 text-white">
              <p className="text-sm font-semibold uppercase tracking-wider text-white/60">Rodada de negócios 2026</p>
              <p className="mt-3 font-display text-[clamp(32px,4vw,48px)] font-bold leading-none tracking-[-0.02em] text-laranja"><Contador valor={RODADA.valor} fmt="brl" duracao={2.2} /></p>
              <p className="mt-2 text-white/70">em negócios fechados e encaminhados</p>
              <div className="mt-6 grid grid-cols-3 gap-4 border-t border-white/15 pt-5">
                {[[RODADA.reunioes, 'reuniões'], [RODADA.ancoras, 'empresas âncoras'], [RODADA.fornecedores, 'fornecedores']].map(([v, r]) => (
                  <div key={r as string}><p className="font-display text-3xl font-semibold"><Contador valor={v as number} /></p><p className="text-xs text-white/60">{r}</p></div>
                ))}
              </div>
            </Revelar>
            <Revelar atraso={0.1} className="rounded-3xl bg-white p-7 ring-1 ring-marinho/10">
              <p className="text-sm font-semibold uppercase tracking-wider text-tinta/50">O que disseram os expositores</p>
              <ul className="mt-4 space-y-4">
                {PESQUISA.map((p) => (
                  <li key={p.titulo} className="flex items-baseline gap-4">
                    <span className="w-16 flex-none font-display text-3xl font-semibold text-marinho">{p.pct}%</span>
                    <span className="text-[15px] leading-snug text-tinta/70">{p.texto}</span>
                  </li>
                ))}
              </ul>
            </Revelar>
          </div>
        </div>
        <p className="mt-8 text-xs text-tinta/45">Fonte: apuração da Construsind 2026 com expositores e participantes da rodada. Vendas informadas por 16 participantes.</p>
      </div>
    </section>
  );
}
