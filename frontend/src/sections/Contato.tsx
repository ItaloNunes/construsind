import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { FEIRA } from '../data/feira';
import { enviarLead, validar, type Lead } from '../lib/leads';
import { mascaraTelefone } from '../lib/formato';
import { EASE, Revelar, Rotulo, Seta, Skyline, TituloMascara } from '../components/ui';
import type { Escolha } from './Cotas';

const VAZIO: Omit<Lead, 'tempo_ms'> = { nome: '', empresa: '', telefone: '', email: '', perfil: 'expositor', cota: 'indefinida', mensagem: '', site: '' };

function Campo({ id, rotulo, erro, children }: { id: string; rotulo: string; erro?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-medium text-white/80">{rotulo}</label>
      {children}
      <AnimatePresence>
        {erro && (
          <motion.p id={`${id}-erro`} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="mt-1.5 text-sm text-laranja-400">
            {erro}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

const entrada = 'h-14 w-full rounded-2xl bg-white/[.06] px-5 text-base text-white placeholder-white/35 ring-1 ring-white/15 outline-none transition focus:bg-white/[.1] focus:ring-2 focus:ring-laranja';

function Opcoes<T extends string>({ nome, valor, opcoes, onChange }: { nome: string; valor: T; opcoes: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={nome}>
      {opcoes.map(([v, t]) => (
        <button type="button" key={v} role="radio" aria-checked={valor === v} onClick={() => onChange(v)} className={`relative h-11 rounded-full px-5 text-[15px] font-medium transition-colors ${valor === v ? 'text-white' : 'text-white/70 ring-1 ring-white/15 hover:text-white'}`}>
          {valor === v && <motion.span layoutId={`op-${nome}`} className="absolute inset-0 rounded-full bg-laranja" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
          <span className="relative">{t}</span>
        </button>
      ))}
    </div>
  );
}

export default function Contato({ escolha }: { escolha: Escolha | null }) {
  const [f, setF] = useState(VAZIO);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [estado, setEstado] = useState<'livre' | 'enviando' | 'ok'>('livre');
  const [protocolo, setProtocolo] = useState('');
  const [falha, setFalha] = useState('');
  const inicio = useRef(Date.now());
  const [estandes, setEstandes] = useState<string[]>([]);
  useEffect(() => {
    const f = (e: Event) => { setEstandes((e as CustomEvent<string[]>).detail); setF((v) => ({ ...v, perfil: 'expositor' })); };
    window.addEventListener('cs:estandes', f);
    return () => window.removeEventListener('cs:estandes', f);
  }, []);

  useEffect(() => {
    if (!escolha) return;
    setF((v) => ({ ...v, perfil: escolha.perfil === 'instituicoes' ? 'instituicao' : 'expositor', cota: escolha.cota === 'Ouro' ? 'ouro' : 'prata' }));
  }, [escolha]);

  const mudar = <K extends keyof typeof VAZIO>(k: K, v: (typeof VAZIO)[K]) => {
    setF((x) => ({ ...x, [k]: v }));
    if (erros[k as string]) setErros((e) => { const n = { ...e }; delete n[k as string]; return n; });
  };

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setFalha('');
    const pre = estandes.length ? `Reserva solicitada: estande${estandes.length > 1 ? 's' : ''} ${estandes.join(', ')}. ` : '';
    const lead: Lead = { ...f, mensagem: (pre + f.mensagem).trim(), tempo_ms: Date.now() - inicio.current };
    const er = validar(lead);
    setErros(er);
    if (Object.keys(er).length) return;
    setEstado('enviando');
    const r = await enviarLead(lead);
    if (r.ok) { setProtocolo(r.protocolo); setEstado('ok'); }
    else { setFalha(r.erro); setEstado('livre'); }
  };

  const novo = () => { setEstandes([]); setF(VAZIO); setEstado('livre'); inicio.current = Date.now(); };

  return (
    <section id="contato" className="relative overflow-hidden bg-marinho-950 text-white">
      <div className="pointer-events-none absolute -right-40 top-0 h-[600px] w-[600px] rounded-full bg-laranja/15 blur-[140px]" />
      <div className="relative mx-auto grid max-w-conteudo gap-14 px-5 py-24 sm:px-8 md:py-32 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <Revelar><Rotulo claro>Seu próximo grande negócio começa aqui</Rotulo></Revelar>
          <TituloMascara texto={'Garanta seu estande\nna Construsind 2027.'} className="mt-5 font-display text-[clamp(40px,5.6vw,72px)] font-semibold leading-[1] tracking-[-0.025em] [&>span:last-child]:text-laranja" />
          <Revelar atraso={0.1}><p className="mt-6 max-w-md text-lg leading-relaxed text-white/70">{FEIRA.frase}</p></Revelar>
          <Revelar atraso={0.2}>
            <dl className="mt-12 space-y-6 border-t border-white/10 pt-8">
              <div><dt className="text-sm text-white/50">Quando</dt><dd className="font-display text-2xl font-semibold text-laranja">{FEIRA.datas}</dd></div>
              <div><dt className="text-sm text-white/50">Onde</dt><dd className="font-display text-2xl font-semibold">{FEIRA.local} · {FEIRA.cidade}</dd></div>
              <div><dt className="text-sm text-white/50">Realização e comercialização</dt><dd className="text-lg">{FEIRA.comercializacao}</dd></div>
            </dl>
          </Revelar>
        </div>

        <Revelar atraso={0.1}>
          <div className="relative overflow-hidden rounded-[32px] bg-white/[.04] p-6 ring-1 ring-white/10 backdrop-blur-xl sm:p-10">
            <>
              {estado === 'ok' ? (
                <motion.div key="ok" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6, ease: EASE }} className="flex min-h-[520px] flex-col items-center justify-center text-center">
                  <motion.svg viewBox="0 0 80 80" className="h-24 w-24">
                    <motion.circle cx="40" cy="40" r="36" fill="none" stroke="#FF7A00" strokeWidth="4" pathLength={1} strokeDasharray="1" initial={{ strokeDashoffset: 1 }} animate={{ strokeDashoffset: 0 }} transition={{ duration: 0.8, ease: EASE }} />
                    <motion.path d="M25 41l10 10 20-22" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1" initial={{ strokeDashoffset: 1 }} animate={{ strokeDashoffset: 0 }} transition={{ duration: 0.5, delay: 0.6, ease: EASE }} />
                  </motion.svg>
                  <h3 className="mt-8 font-display text-3xl font-semibold">Recebemos seu interesse!</h3>
                  <p className="mt-3 max-w-sm text-white/70">Nossa equipe comercial vai entrar em contato pelo WhatsApp ou e-mail informado para apresentar os estandes disponíveis.</p>
                  {protocolo && <p className="mt-6 rounded-full bg-white/10 px-4 py-2 text-sm">Protocolo <strong className="tabular-nums">{protocolo}</strong></p>}
                  <button onClick={novo} className="mt-8 text-sm text-laranja-400 underline-offset-4 hover:underline">Enviar outro contato</button>
                </motion.div>
              ) : (
                <motion.form key="form" onSubmit={enviar} noValidate initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, y: -10 }} className="space-y-5">
                  <h3 className="font-display text-2xl font-semibold">Quero participar da Construsind 2027</h3>
                  <div>
                    <p className="mb-2 text-sm font-medium text-white/80">Você é</p>
                    <Opcoes nome="perfil" valor={f.perfil} onChange={(v) => mudar('perfil', v)} opcoes={[['expositor', 'Empresa expositora'], ['instituicao', 'Instituição parceira']]} />
                  </div>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Campo id="nome" rotulo="Seu nome" erro={erros.nome}>
                      <input id="nome" className={entrada} value={f.nome} onChange={(e) => mudar('nome', e.target.value)} autoComplete="name" placeholder="Nome e sobrenome" aria-invalid={!!erros.nome} aria-describedby={erros.nome ? 'nome-erro' : undefined} />
                    </Campo>
                    <Campo id="empresa" rotulo="Empresa ou instituição" erro={erros.empresa}>
                      <input id="empresa" className={entrada} value={f.empresa} onChange={(e) => mudar('empresa', e.target.value)} autoComplete="organization" placeholder="Nome da empresa" aria-invalid={!!erros.empresa} />
                    </Campo>
                    <Campo id="telefone" rotulo="Celular (WhatsApp)" erro={erros.telefone}>
                      <input id="telefone" className={entrada} value={f.telefone} onChange={(e) => mudar('telefone', mascaraTelefone(e.target.value))} inputMode="tel" autoComplete="tel" placeholder="(84) 99999-9999" aria-invalid={!!erros.telefone} />
                    </Campo>
                    <Campo id="email" rotulo="E-mail" erro={erros.email}>
                      <input id="email" type="email" className={entrada} value={f.email} onChange={(e) => mudar('email', e.target.value)} autoComplete="email" placeholder="voce@empresa.com.br" aria-invalid={!!erros.email} />
                    </Campo>
                  </div>
                  <div>
                    <p className="mb-2 text-sm font-medium text-white/80">Cota de interesse</p>
                    <Opcoes nome="cota" valor={f.cota} onChange={(v) => mudar('cota', v)} opcoes={[['ouro', 'Ouro'], ['prata', 'Prata'], ['indefinida', 'Ainda não sei']]} />
                  </div>
                  {estandes.length > 0 && (
                    <div className="rounded-2xl bg-emerald-500/10 p-4 ring-1 ring-emerald-400/30">
                      <p className="text-sm font-medium text-white/80">Estande{estandes.length > 1 ? 's' : ''} para reserva</p>
                      <div className="mt-2 flex flex-wrap gap-1.5">{estandes.map((c) => <button type="button" key={c} onClick={() => setEstandes((l) => l.filter((x) => x !== c))} className="rounded-full bg-emerald-400/20 px-3 py-1 text-sm font-semibold text-emerald-200">{c} ×</button>)}</div>
                    </div>
                  )}
                  <Campo id="mensagem" rotulo="Mensagem (opcional)">
                    <textarea id="mensagem" rows={3} className={`${entrada} h-auto resize-none py-4`} value={f.mensagem} onChange={(e) => mudar('mensagem', e.target.value)} placeholder="Conte o que sua empresa quer mostrar na feira" />
                  </Campo>
                  {/* Antispam: campo escondido de pessoas */}
                  <div className="absolute -left-[9999px]" aria-hidden>
                    <label htmlFor="site">Site</label>
                    <input id="site" tabIndex={-1} autoComplete="off" value={f.site} onChange={(e) => mudar('site', e.target.value)} />
                  </div>
                  {falha && <p className="rounded-2xl bg-laranja/15 px-4 py-3 text-sm text-laranja-200" role="alert">{falha}</p>}
                  <button type="submit" disabled={estado === 'enviando'} className="group relative inline-flex h-16 w-full items-center justify-between overflow-hidden rounded-full bg-laranja pl-7 pr-2 text-base font-semibold sm:text-lg transition hover:bg-laranja-600 disabled:opacity-70">
                    {estado === 'enviando' ? 'Enviando…' : 'Quero garantir meu estande'}
                    <span className="grid h-12 w-12 place-items-center rounded-full bg-white/20 transition-transform duration-500 ease-suave group-hover:translate-x-1">
                      {estado === 'enviando' ? <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white" /> : <Seta className="h-5 w-5" />}
                    </span>
                  </button>
                  <p className="text-center text-xs text-white/45">Usamos seus dados só para falar sobre a sua participação na feira. <a href="/privacidade" target="_blank" className="underline hover:text-white">Política de privacidade</a></p>
                </motion.form>
              )}
            </>
          </div>
        </Revelar>
      </div>
      <Skyline className="pointer-events-none -mb-px block h-14 w-full sm:hidden" predios={24} semente={13} />
      <Skyline className="pointer-events-none -mb-px hidden h-20 w-full sm:block" predios={60} semente={13} />
    </section>
  );
}
