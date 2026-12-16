import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { PLANTA_FATOS, RENDERS } from '../data/feira';
import { img, mascaraTelefone } from '../lib/formato';
import { DECOR_LADO, DECOR_POS, PLANTA_LADO, PLANTA_POS, codigoSistema, rotuloEstande } from '../data/planta';
import { FEIRA } from '../data/feira';
import { irPara } from '../lib/hooks';
import { EASE, Revelar, Rotulo, TituloMascara } from '../components/ui';



function ModalReserva({ estandes, aoFechar }: { estandes: string[]; aoFechar: () => void }) {
  const [nome, setNome] = useState('');
  const [tel, setTel] = useState('');
  const [empresa, setEmpresa] = useState('');
  const [erro, setErro] = useState('');
  const inicio = useRef(Date.now());
  const lista = estandes.length > 1 ? `${estandes.slice(0, -1).join(', ')} e ${estandes[estandes.length - 1]}` : estandes[0];
  const enviar = (e: FormEvent) => {
    e.preventDefault();
    if (nome.trim().length < 3) return setErro('Escreva seu nome.');
    if (tel.replace(/\D/g, '').length < 10) return setErro('Informe seu WhatsApp com DDD.');
    const api = import.meta.env.VITE_API_URL;
    if (api) {
      fetch(`${api}/publico/reserva-planta`, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nome, telefone: tel, empresa, estandes, tempo_ms: Date.now() - inicio.current }) }).catch(() => {});
    }
    const msg = `Olá, Melissa! Quero reservar ${estandes.length > 1 ? 'os estandes' : 'o estande'} ${lista}. Meu nome é ${nome.trim()}${empresa.trim() ? `, da ${empresa.trim()}` : ''}.`;
    const url = `https://wa.me/${FEIRA.whatsapp}?text=${encodeURIComponent(msg)}`;
    const w = window.open(url, '_blank');
    if (w) w.opener = null;
    else window.location.href = url;
    aoFechar();
  };
  const campo = 'h-12 w-full rounded-xl bg-creme/60 px-4 text-base text-marinho ring-1 ring-marinho/15 outline-none focus:ring-2 focus:ring-laranja';
  return (
    <motion.div className="fixed inset-0 z-[120] flex items-end justify-center bg-marinho-950/70 p-3 backdrop-blur-sm sm:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={aoFechar}>
      <motion.form onSubmit={enviar} onClick={(e) => e.stopPropagation()} initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }} transition={{ duration: 0.35, ease: EASE }}
        className="w-full max-w-md rounded-[28px] bg-white p-6 text-marinho shadow-2xl sm:p-7" role="dialog" aria-modal="true" aria-label="Reservar estande pelo WhatsApp">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-tinta/50">Reserva pelo WhatsApp</p>
            <p className="mt-1 font-display text-2xl font-semibold">{estandes.length > 1 ? `Estandes ${lista}` : `Estande ${lista}`}</p>
          </div>
          <button type="button" onClick={aoFechar} className="grid h-9 w-9 flex-none place-items-center rounded-full bg-creme text-xl" aria-label="Fechar">×</button>
        </div>
        <p className="mt-2 text-sm text-tinta/60">Só para a secretaria executiva saber com quem está falando. Em seguida abrimos o WhatsApp com a sua mensagem pronta.</p>
        <div className="mt-5 grid gap-3">
          <label className="block"><span className="mb-1 block text-sm font-medium">Seu nome</span><input className={campo} value={nome} onChange={(e) => { setNome(e.target.value); setErro(''); }} autoComplete="name" autoFocus /></label>
          <label className="block"><span className="mb-1 block text-sm font-medium">WhatsApp</span><input className={campo} value={tel} onChange={(e) => { setTel(mascaraTelefone(e.target.value)); setErro(''); }} inputMode="tel" autoComplete="tel" placeholder="(84) 99999-9999" /></label>
          <label className="block"><span className="mb-1 block text-sm font-medium">Empresa <span className="text-tinta/40">(opcional)</span></span><input className={campo} value={empresa} onChange={(e) => setEmpresa(e.target.value)} autoComplete="organization" /></label>
        </div>
        {erro && <p className="mt-3 text-sm font-medium text-red-600" role="alert">{erro}</p>}
        <button type="submit" className="mt-5 flex h-14 w-full items-center justify-center gap-2 rounded-full bg-[#25D366] text-base font-semibold text-white transition hover:brightness-95"><svg viewBox="0 0 32 32" className="h-5 w-5" fill="currentColor" aria-hidden="true"><path d="M16 3C8.8 3 3 8.7 3 15.8c0 2.5.7 4.9 2 7L3 29l6.4-2c2 1.1 4.3 1.7 6.6 1.7 7.2 0 13-5.7 13-12.8S23.2 3 16 3zm6.4 17.9c-.3.8-1.6 1.5-2.2 1.6-.6.1-1.3.1-2.1-.1-.5-.2-1.1-.4-1.9-.7-3.3-1.4-5.5-4.7-5.6-4.9-.2-.2-1.3-1.8-1.3-3.4 0-1.6.8-2.4 1.2-2.7.3-.3.6-.4.8-.4h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.3.5-.5.5c-.2.2-.3.4-.1.7.2.3.8 1.3 1.8 2.2 1.2 1.1 2.2 1.4 2.5 1.6.3.2.5.1.7-.1l.9-1.1c.2-.3.4-.2.7-.1l2 1c.3.1.5.2.6.3.1.2.1.8-.2 1.6z"/></svg>Continuar no WhatsApp</button>
        <p className="mt-3 text-center text-xs text-tinta/45">Usamos esses dados só para falar sobre a sua reserva. <a href="/privacidade" target="_blank" className="underline">Política de privacidade</a></p>
      </motion.form>
    </motion.div>
  );
}

type PisoProps = { ocupados: Set<string>; selecionados: number[]; onClicar: (n: number) => void; onEstande: (n: number | null) => void };

function PisoInferior(p: PisoProps) {
  return (
    <div className="relative h-full w-full">
      <img src="/img/piso-inferior.webp" alt="Planta de layout do piso inferior com 90 estandes numerados, área de convivência, espaço podcast, espaço de TV, arena inclusão e palco" className="absolute inset-0 h-full w-full select-none object-fill" draggable={false} />
      <Estandes {...p} pos={PLANTA_POS} lado={PLANTA_LADO} />
    </div>
  );
}

function Estandes({ ocupados, selecionados, onClicar, onEstande, pos, lado }: PisoProps & { pos: Record<number, [number, number]>; lado: { w: number; h: number } }) {
  return (
    <>
      {Object.entries(pos).map(([k, [x, y]], i) => {
        const n = Number(k);
        const ocupado = ocupados.has(codigoSistema(n));
        const marcado = selecionados.includes(n);
        return (
          <motion.button
            key={k}
            type="button"
            onClick={() => onClicar(n)}
            onMouseEnter={() => onEstande(n)} onMouseLeave={() => onEstande(null)}
            onFocus={() => onEstande(n)} onBlur={() => onEstande(null)}
            disabled={ocupado}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 + i * 0.006 }}
            aria-label={`Estande ${rotuloEstande(n)}${n > 100 ? ', Construsind Decor' : ', 9 metros quadrados'}, ${ocupado ? 'indisponível' : marcado ? 'selecionado' : 'disponível'}`}
            aria-pressed={marcado}
            title={`Estande ${rotuloEstande(n)}${ocupado ? " · indisponível" : ""}`}
            className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-[4px] transition-all duration-200 ${ocupado ? 'cursor-not-allowed bg-slate-500/70' : marcado ? 'bg-emerald-500/60 ring-2 ring-emerald-600' : 'bg-laranja/10 ring-1 ring-laranja/70 hover:bg-laranja/35 hover:ring-2'}`}
            style={{ left: `${x}%`, top: `${y}%`, width: `${lado.w}%`, height: `${lado.h}%` }}
          >
          </motion.button>
        );
      })}
    </>
  );
}

function PisoSuperior(p: PisoProps) {
  return (
    <div className="flex h-full w-full justify-center bg-white">
      <div className="relative aspect-[1053/1400] h-full">
        <img src="/img/piso-superior.webp" alt="Planta do piso superior: estandes da Construsind Decor, Arena Científica, restaurante, depósito, sala técnica e apoio operacional" className="absolute inset-0 h-full w-full select-none" draggable={false} />
        <Estandes {...p} pos={DECOR_POS} lado={DECOR_LADO} />
      </div>
    </div>
  );
}

function TourCena({ i, setI }: { i: number; setI: (n: number) => void }) {
  const total = RENDERS.length;
  const [pausa, setPausa] = useState(false);
  const r = RENDERS[i];
  const ir = (d: number) => setI((i + d + total) % total);
  useEffect(() => {
    if (pausa) return;
    const t = setTimeout(() => ir(1), 6000);
    return () => clearTimeout(t);
  }, [i, pausa]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div
      className="group absolute inset-0 outline-none" tabIndex={0} aria-roledescription="carrossel" aria-label="Tour 3D da Construsind 2027"
      onMouseEnter={() => setPausa(true)} onMouseLeave={() => setPausa(false)}
      onKeyDown={(e) => { if (e.key === 'ArrowRight') ir(1); if (e.key === 'ArrowLeft') ir(-1); }}
    >
      <AnimatePresence initial={false}>
        <motion.div
          key={r.src} className="absolute inset-0"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.9, ease: EASE }}
          drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={0.2}
          onDragEnd={(_, info) => { if (info.offset.x < -60) ir(1); else if (info.offset.x > 60) ir(-1); }}
        >
          <motion.img
            src={img(r.src)} alt={r.legenda} draggable={false}
            className={`h-full w-full select-none ${'inteira' in r && r.inteira ? 'object-contain bg-marinho-950' : 'object-cover'}`}
            initial={{ scale: 1.08 }} animate={{ scale: 1 }} transition={{ duration: 7, ease: 'linear' }}
          />
        </motion.div>
      </AnimatePresence>
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-marinho-950/95 via-marinho-950/20 to-transparent" />

      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 sm:p-7">
        <AnimatePresence mode="wait">
          <motion.div key={r.src} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.5, ease: EASE }} className="max-w-lg">
            <p className="font-mono text-xs tracking-[0.2em] text-laranja">{String(i + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}</p>
            <h3 className="mt-1 font-display text-xl font-semibold sm:text-3xl">{r.titulo}</h3>
            <p className="mt-1 hidden text-sm text-white/75 sm:block sm:text-[15px]">{r.legenda}</p>
          </motion.div>
        </AnimatePresence>
        <div className="pointer-events-auto flex flex-none gap-2">
          {[[-1, 'Anterior', 'M15 18l-6-6 6-6'], [1, 'Próxima', 'M9 6l6 6-6 6']].map(([d, t, path]) => (
            <button key={t as string} onClick={() => ir(d as number)} aria-label={`Cena ${t}`} className="grid h-9 w-9 place-items-center sm:h-11 sm:w-11 rounded-full bg-white/10 ring-1 ring-white/20 backdrop-blur transition hover:bg-laranja hover:ring-laranja">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d={path as string} /></svg>
            </button>
          ))}
        </div>
      </div>

      <div className="absolute inset-x-0 top-0 flex gap-1.5 p-4">
        {RENDERS.map((x, k) => (
          <button key={x.src} onClick={() => setI(k)} aria-label={x.titulo} className="h-1 flex-1 overflow-hidden rounded-full bg-white/20">
            {k < i && <span className="block h-full w-full bg-white/80" />}
            {k === i && <motion.span key={`${i}-${pausa}`} className="block h-full bg-laranja" initial={{ width: pausa ? '100%' : '0%' }} animate={{ width: '100%' }} transition={{ duration: pausa ? 0 : 6, ease: 'linear' }} />}
          </button>
        ))}
      </div>
    </div>
  );
}

function TourLista({ i, setI }: { i: number; setI: (n: number) => void }) {
  return (
    <ol className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 lg:mx-0 lg:block lg:space-y-1 lg:overflow-visible lg:px-0 lg:pb-0">
      {RENDERS.map((r, k) => (
        <li key={r.src} className="flex-none lg:flex-auto">
          <button onClick={() => setI(k)} className={`flex w-full items-center gap-3 rounded-xl p-1.5 pr-3 text-left transition ${k === i ? 'bg-white/10' : 'hover:bg-white/5'}`}>
            <img src={img(r.src, true)} alt="" className={`h-10 w-16 flex-none rounded-lg object-cover transition ${k === i ? 'ring-2 ring-laranja' : 'opacity-60'}`} loading="lazy" />
            <span className={`whitespace-nowrap text-sm leading-tight lg:whitespace-normal ${k === i ? 'text-white' : 'text-white/60'}`}>{r.titulo}</span>
          </button>
        </li>
      ))}
    </ol>
  );
}

const ABAS = [['inferior', 'Piso inferior'], ['superior', 'Piso superior'], ['externa', 'Tour 3D']] as const;

export default function Planta() {
  const [aba, setAba] = useState<(typeof ABAS)[number][0]>('inferior');
  const [, setEstande] = useState<number | null>(null);
  const [cena, setCena] = useState(0);
  const [ocupados, setOcupados] = useState<Set<string>>(new Set());
  const [sel, setSel] = useState<number[]>([]);
  const [modal, setModal] = useState(false);
  useEffect(() => {
    const api = import.meta.env.VITE_API_URL;
    if (!api) return;
    fetch(`${api}/publico/estandes`).then((r) => r.json()).then((l: { codigo: string; status: string }[]) => setOcupados(new Set(l.filter((x) => x.status !== 'disponivel').map((x) => x.codigo)))).catch(() => {});
  }, []);
  const nn = rotuloEstande;
  const clicar = (n: number) => { if (ocupados.has(codigoSistema(n))) return; setSel((s) => (s.includes(n) ? s.filter((x) => x !== n) : [...s, n].sort((a, b) => a - b).slice(-6))); };
  const formulario = () => { window.dispatchEvent(new CustomEvent('cs:estandes', { detail: sel.map(nn) })); irPara('contato'); };

  return (
    <section id="planta" className="relative overflow-hidden bg-marinho-950 text-white">
      <div className="pointer-events-none absolute -left-40 top-20 h-[500px] w-[500px] rounded-full bg-laranja/10 blur-[120px]" />
      <div className="relative mx-auto max-w-conteudo px-5 py-24 sm:px-8 md:py-32">
        <div className="grid gap-10 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <Revelar><Rotulo claro>Planta 2027 · 18 a 20 de março</Rotulo></Revelar>
            <TituloMascara texto={'Escolha seu estande\nna planta.'} className="mt-5 font-display text-[clamp(36px,5vw,60px)] font-semibold leading-[1.02] tracking-[-0.02em]" />
            <Revelar atraso={0.1}><p className="mt-5 max-w-xl text-lg text-white/70">Clique no número do estande e reserve pelo WhatsApp. São 90 estandes de 9 m².</p></Revelar>
          </div>
          <div className="flex w-full gap-1 overflow-x-auto rounded-full bg-white/5 p-1 ring-1 ring-white/10 lg:w-auto" role="tablist">
            {ABAS.map(([id, t]) => (
              <button key={id} role="tab" aria-selected={aba === id} onClick={() => setAba(id)} className="relative flex-none whitespace-nowrap rounded-full px-4 py-2.5 text-sm font-medium sm:px-5">
                {aba === id && <motion.span layoutId="aba-planta" className="absolute inset-0 rounded-full bg-laranja" transition={{ type: 'spring', stiffness: 380, damping: 32 }} />}
                <span className="relative">{t}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
          <div className={`relative w-full overflow-hidden rounded-[28px] bg-marinho-900/70 ring-1 ring-white/10 ${aba === 'inferior' ? 'aspect-[1477/1024]' : aba === 'superior' ? 'aspect-[1053/1400] sm:aspect-[1477/1024]' : 'h-[300px] sm:h-auto sm:aspect-[1040/560]'}`}>
            <AnimatePresence mode="wait">
              <motion.div key={aba} className="absolute inset-0" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.02 }} transition={{ duration: 0.5, ease: EASE }}>
                {aba === 'inferior' && <PisoInferior onEstande={setEstande} ocupados={ocupados} selecionados={sel} onClicar={clicar} />}
                {aba === 'superior' && <PisoSuperior onEstande={setEstande} ocupados={ocupados} selecionados={sel} onClicar={clicar} />}
                {aba === 'externa' && <TourCena i={cena} setI={setCena} />}
              </motion.div>
            </AnimatePresence>
            <span className={`pointer-events-none absolute right-4 hidden text-[11px] sm:block text-white/40 ${aba === 'externa' ? 'top-8' : 'bottom-3'}`}>{aba === 'externa' ? 'Imagem ilustrativa do projeto' : 'Desenho ilustrativo'}</span>
          </div>

          {aba !== 'externa' && (
            <ul className="-mt-2 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-white/75 lg:col-start-1" aria-label="Legenda da planta">
              {[['bg-laranja/20 ring-1 ring-laranja', 'Disponível'], ['bg-emerald-500 ring-1 ring-emerald-600', 'Selecionado'], ['bg-slate-500', 'Reservado ou vendido']].map(([c, t]) => (
                <li key={t} className="flex items-center gap-2"><span className={`h-3.5 w-3.5 rounded-[4px] ${c}`} />{t}</li>
              ))}
              <li className="text-white/50">{aba === 'superior' ? 'Construsind Decor: estandes D01 a D17' : 'Estande de 9 m²'}</li>
            </ul>
          )}
          <aside className="flex flex-col gap-6 lg:col-start-2 lg:row-span-2 lg:row-start-1">
            {aba !== 'externa' && (
              <div className="rounded-2xl bg-white p-5 text-marinho shadow-xl">
                {sel.length === 0 ? (
                  <>
                    <p className="font-display text-lg font-semibold">Escolha seu estande</p>
                    <p className="mt-1 text-sm text-tinta/60">Clique nos quadrados da planta para selecionar. Os cinza já estão reservados ou vendidos. Pode escolher mais de um, nos dois pisos.</p>
                  </>
                ) : (
                  <>
                    <p className="text-xs font-semibold uppercase tracking-wider text-tinta/50">{sel.length === 1 ? 'Estande selecionado' : `${sel.length} estandes selecionados`}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {sel.map((c) => <button key={c} onClick={() => clicar(c)} className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-sm font-semibold text-emerald-700" aria-label={`Remover estande ${nn(c)}`}>{nn(c)} ×</button>)}
                    </div>
                    {sel.some((n) => n > 100) ? <p className="mt-3 text-sm text-tinta/70">Estandes da Construsind Decor: a secretaria executiva passa medidas e condições.</p> : <p className="mt-3 text-sm text-tinta/70">{sel.length * 9} m² · 9 m² cada · cota Prata a partir de R$ 10.000 por estande</p>}
                    {sel.length > 1 && <p className="mt-2 rounded-xl bg-laranja/10 px-3 py-2 text-sm font-medium text-laranja-600">Mais de um estande tem condição especial. A equipe comercial apresenta a proposta.</p>}
                    <button onClick={() => setModal(true)} className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#25D366] font-semibold text-white transition hover:brightness-95">
                      <svg viewBox="0 0 32 32" className="h-5 w-5" fill="currentColor" aria-hidden="true"><path d="M16 3C8.8 3 3 8.7 3 15.8c0 2.5.7 4.9 2 7L3 29l6.4-2c2 1.1 4.3 1.7 6.6 1.7 7.2 0 13-5.7 13-12.8S23.2 3 16 3zm6.4 17.9c-.3.8-1.6 1.5-2.2 1.6-.6.1-1.3.1-2.1-.1-.5-.2-1.1-.4-1.9-.7-3.3-1.4-5.5-4.7-5.6-4.9-.2-.2-1.3-1.8-1.3-3.4 0-1.6.8-2.4 1.2-2.7.3-.3.6-.4.8-.4h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.3.5-.5.5c-.2.2-.3.4-.1.7.2.3.8 1.3 1.8 2.2 1.2 1.1 2.2 1.4 2.5 1.6.3.2.5.1.7-.1l.9-1.1c.2-.3.4-.2.7-.1l2 1c.3.1.5.2.6.3.1.2.1.8-.2 1.6z"/></svg>
                      Reservar pelo WhatsApp
                    </button>
                    <button onClick={formulario} className="mt-2 w-full text-center text-sm font-medium text-tinta/60 underline-offset-2 hover:underline">Prefiro deixar meus dados</button>
                  </>
                )}
              </div>
            )}
            {aba !== 'externa' ? null : (
              <div className="space-y-3"><p className="hidden text-[15px] leading-relaxed text-white/70 lg:block">Percorra a feira como o visitante: da chegada pela Rua Dracon de Albuquerque até a Arena científica.</p><TourLista i={cena} setI={setCena} /></div>
            )}
            <div className={`${aba === 'externa' ? 'hidden' : 'grid'} grid-cols-2 gap-px overflow-hidden rounded-2xl bg-white/10 ring-1 ring-white/10`}>
              {PLANTA_FATOS.map((f) => (
                <div key={f.rotulo} className="bg-marinho-950 p-4">
                  <p className="whitespace-nowrap font-display text-2xl font-semibold text-laranja">{f.valor}</p>
                  <p className="mt-1 text-xs leading-snug text-white/60">{f.rotulo}</p>
                </div>
              ))}
            </div>
          </aside>
        </div>
      </div>
      <AnimatePresence>{modal && sel.length > 0 && <ModalReserva estandes={sel.map(nn)} aoFechar={() => setModal(false)} />}</AnimatePresence>
    </section>
  );
}
