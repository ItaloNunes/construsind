import { AnimatePresence, motion, useInView } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { PLANTA_FATOS, RENDERS } from '../data/feira';
import { img } from '../lib/formato';
import { irPara } from '../lib/hooks';
import { EASE, Revelar, Rotulo, TituloMascara } from '../components/ui';

type Zona = 'estandes' | 'palco' | 'convivencia' | 'inclusao' | 'salas';
const ZONAS: { id: Zona; nome: string; cor: string }[] = [
  { id: 'estandes', nome: 'Estandes de 9 m²', cor: '#FF7A00' },
  { id: 'palco', nome: 'Palco 10 × 4 m', cor: '#1C44A3' },
  { id: 'convivencia', nome: 'Área de convivência', cor: '#2BA59A' },
  { id: 'inclusao', nome: 'Arena de inclusão', cor: '#8E5BD6' },
  { id: 'salas', nome: 'Salas de vidro / TV e podcast', cor: '#1565C0' },
];
const cor = (z: Zona) => ZONAS.find((x) => x.id === z)!.cor;

const S = 32; // lado do estande no desenho
const G = 5;

// Gera os 90 estandes do piso inferior (desenho ilustrativo, segue o layout oficial em linhas gerais).
function estandes() {
  const out: { id: string; x: number; y: number }[] = [];
  const bloco = (prefixo: string, x0: number, linhas: number[], colunas: number) => {
    let n = 1;
    for (const y of linhas) for (let c = 0; c < colunas; c++) out.push({ id: `${prefixo}-${String(n++).padStart(2, '0')}`, x: x0 + c * (S + G), y });
  };
  bloco('A', 92, [118, 118 + S + G, 238, 238 + S + G, 358, 358 + S + G], 9);
  bloco('B', 648, [104, 104 + S + G, 214, 214 + S + G], 9);
  return out;
}

function PisoInferior({ foco, onEstande, ocupados, selecionados, onClicar }: { foco: Zona | null; onEstande: (id: string | null) => void; ocupados: Set<string>; selecionados: string[]; onClicar: (id: string) => void }) {
  const lista = useMemo(estandes, []);
  const ref = useRef<SVGSVGElement>(null);
  const visto = useInView(ref, { once: true, amount: 0.25 });
  const op = (z: Zona) => (foco && foco !== z ? 0.15 : 1);
  return (
    <svg ref={ref} viewBox="0 0 1040 560" className="h-full w-full" role="img" aria-label="Planta ilustrativa do piso inferior com 90 estandes, palco e área de convivência">
      <defs>
        <pattern id="grade" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="rgba(255,255,255,.05)" /></pattern>
        <filter id="brilho"><feGaussianBlur stdDeviation="6" /></filter>
      </defs>
      <rect width="1040" height="560" fill="url(#grade)" />
      {/* contorno do prédio */}
      <motion.path
        d="M60 70 H560 V40 H990 V470 H900 V530 H700 V470 H560 V460 H60 Z"
        fill="rgba(255,255,255,.03)" stroke="rgba(255,255,255,.35)" strokeWidth="2"
        pathLength={1} strokeDasharray="1" initial={{ strokeDashoffset: 1 }} whileInView={{ strokeDashoffset: 0 }} viewport={{ once: true }} transition={{ duration: 2, ease: EASE }}
      />
      <text x="72" y="96" className="fill-white/50 text-[12px]">Entrada / saída</text>
      <text x="72" y="448" className="fill-white/50 text-[12px]">Saída de emergência</text>
      <text x="250" y="226" className="fill-white/30 text-[11px] tracking-widest">CIRCULAÇÃO</text>
      <text x="250" y="346" className="fill-white/30 text-[11px] tracking-widest">CIRCULAÇÃO</text>
      <text x="790" y="200" className="fill-white/30 text-[11px] tracking-widest">CIRCULAÇÃO</text>

      {lista.map((e, i) => (
        <motion.rect
          key={e.id}
          x={e.x} y={e.y} width={S} height={S} rx="4"
          fill={ocupados.has(e.id) ? 'rgba(255,255,255,.18)' : selecionados.includes(e.id) ? '#22C55E' : cor('estandes')}
          stroke={selecionados.includes(e.id) ? '#fff' : 'none'} strokeWidth={2}
          style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
          initial={{ scale: 0, opacity: 0 }}
          animate={visto ? { scale: 1, opacity: op('estandes') } : { scale: 0, opacity: 0 }}
          transition={{ duration: 0.5, delay: foco ? 0 : 0.4 + i * 0.012, ease: EASE }}
          whileHover={{ scale: 1.18 }}
          className={ocupados.has(e.id) ? 'cursor-not-allowed' : 'cursor-pointer'}
          onClick={() => onClicar(e.id)}
          onKeyDown={(ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); onClicar(e.id); } }}
          onMouseEnter={() => onEstande(e.id)}
          onMouseLeave={() => onEstande(null)}
          onFocus={() => onEstande(e.id)}
          onBlur={() => onEstande(null)}
          tabIndex={0}
          aria-label={`Estande ${e.id}, 9 metros quadrados, ${ocupados.has(e.id) ? 'indisponível' : selecionados.includes(e.id) ? 'selecionado' : 'disponível'}`}
        />
      ))}

      {/* convivência */}
      <motion.g animate={{ opacity: op('convivencia') }}>
        {[150, 250].map((y) => (
          <g key={y}>
            <circle cx="600" cy={y + 20} r="30" fill={cor('convivencia')} opacity=".25" filter="url(#brilho)" />
            <circle cx="600" cy={y + 20} r="22" fill="none" stroke={cor('convivencia')} strokeWidth="2" />
            <circle cx="600" cy={y + 20} r="7" fill={cor('convivencia')} />
          </g>
        ))}
        <text x="600" y="320" textAnchor="middle" className="fill-white/70 text-[11px]">Convivência</text>
      </motion.g>

      {/* inclusão e salas */}
      <motion.g animate={{ opacity: op('inclusao') }}>
        <rect x="380" y="78" width="150" height="26" rx="6" fill={cor('inclusao')} />
        <text x="455" y="96" textAnchor="middle" className="fill-white text-[11px] font-semibold">Arena inclusão</text>
      </motion.g>
      <motion.g animate={{ opacity: op('salas') }}>
        <rect x="574" y="60" width="54" height="40" rx="6" fill={cor('salas')} />
        <text x="601" y="84" textAnchor="middle" className="fill-white text-[10px]">Podcast</text>
        <rect x="574" y="340" width="54" height="40" rx="6" fill={cor('salas')} />
        <text x="601" y="364" textAnchor="middle" className="fill-white text-[10px]">TV</text>
      </motion.g>

      {/* palco */}
      <motion.g animate={{ opacity: op('palco') }}>
        <rect x="720" y="400" width="160" height="110" rx="8" fill={cor('palco')} opacity=".35" filter="url(#brilho)" />
        <rect x="720" y="420" width="160" height="80" rx="8" fill={cor('palco')} />
        <text x="800" y="458" textAnchor="middle" className="fill-white text-[14px] font-semibold">Palco</text>
        <text x="800" y="476" textAnchor="middle" className="fill-white/70 text-[11px]">10,00 × 4,00 m</text>
      </motion.g>
    </svg>
  );
}

function PisoSuperior() {
  return (
    <div className="flex h-full w-full items-center justify-center bg-[#f4efe8] p-3">
      <img src="/img/piso-superior.webp" alt="Planta do piso superior: Construsind Decor, Arena Científica, restaurante, depósito, sala técnica e apoio operacional" className="h-full w-auto max-w-full object-contain" loading="lazy" />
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
  const [foco, setFoco] = useState<Zona | null>(null);
  const [estande, setEstande] = useState<string | null>(null);
  const [cena, setCena] = useState(0);
  const [ocupados, setOcupados] = useState<Set<string>>(new Set());
  const [sel, setSel] = useState<string[]>([]);
  useEffect(() => {
    const api = import.meta.env.VITE_API_URL;
    if (!api) return;
    fetch(`${api}/publico/estandes`).then((r) => r.json()).then((l: { codigo: string; status: string }[]) => setOcupados(new Set(l.filter((x) => x.status !== 'disponivel').map((x) => x.codigo)))).catch(() => {});
  }, []);
  const clicar = (id: string) => { if (ocupados.has(id)) return; setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id].slice(-6))); };
  const solicitar = () => { window.dispatchEvent(new CustomEvent('cs:estandes', { detail: sel })); irPara('contato'); };

  return (
    <section id="planta" className="relative overflow-hidden bg-marinho-950 text-white">
      <div className="pointer-events-none absolute -left-40 top-20 h-[500px] w-[500px] rounded-full bg-laranja/10 blur-[120px]" />
      <div className="relative mx-auto max-w-conteudo px-5 py-24 sm:px-8 md:py-32">
        <div className="grid gap-10 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <Revelar><Rotulo claro>Planta 2027 · 18 a 20 de março</Rotulo></Revelar>
            <TituloMascara texto={'Uma base maior,\numa jornada mais qualificada'} className="mt-5 font-display text-[clamp(36px,5vw,60px)] font-semibold leading-[1.02] tracking-[-0.02em]" />
            <Revelar atraso={0.1}><p className="mt-5 max-w-xl text-lg text-white/70">A planta organiza exposição, conteúdo e relacionamento em um único percurso. Escolha uma vista e explore.</p></Revelar>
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
          <div className="relative h-[300px] w-full overflow-hidden sm:h-auto sm:aspect-[1040/560] rounded-[28px] bg-marinho-900/70 ring-1 ring-white/10">
            <AnimatePresence mode="wait">
              <motion.div key={aba} className="absolute inset-0" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.02 }} transition={{ duration: 0.5, ease: EASE }}>
                {aba === 'inferior' && <PisoInferior foco={foco} onEstande={setEstande} ocupados={ocupados} selecionados={sel} onClicar={clicar} />}
                {aba === 'superior' && <PisoSuperior />}
                {aba === 'externa' && <TourCena i={cena} setI={setCena} />}
              </motion.div>
            </AnimatePresence>
            <AnimatePresence>
              {estande && aba === 'inferior' && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="pointer-events-none absolute left-4 top-4 rounded-xl bg-white px-4 py-2 text-sm text-marinho shadow-xl">
                  <strong className="font-display text-base">Estande {estande}</strong> · 9 m² · {ocupados.has(estande) ? <span className="text-tinta/50">indisponível</span> : <span className="font-semibold text-emerald-600">{sel.includes(estande) ? 'selecionado' : 'clique para selecionar'}</span>}
                </motion.div>
              )}
            </AnimatePresence>
            <span className={`pointer-events-none absolute right-4 hidden text-[11px] sm:block text-white/40 ${aba === 'externa' ? 'top-8' : 'bottom-3'}`}>{aba === 'externa' ? 'Imagem ilustrativa do projeto' : 'Desenho ilustrativo'}</span>
          </div>

          <aside className="flex flex-col gap-6">
            {aba === 'inferior' && (
              <div className="rounded-2xl bg-white p-5 text-marinho shadow-xl">
                {sel.length === 0 ? (
                  <>
                    <p className="font-display text-lg font-semibold">Escolha seu estande</p>
                    <p className="mt-1 text-sm text-tinta/60">Clique nos estandes laranja para selecionar. Cinza já está reservado ou vendido. Pode escolher mais de um.</p>
                  </>
                ) : (
                  <>
                    <p className="text-xs font-semibold uppercase tracking-wider text-tinta/50">{sel.length === 1 ? 'Estande selecionado' : `${sel.length} estandes selecionados`}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {sel.map((c) => <button key={c} onClick={() => clicar(c)} className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-sm font-semibold text-emerald-700" aria-label={`Remover ${c}`}>{c} ×</button>)}
                    </div>
                    <p className="mt-3 text-sm text-tinta/70">{sel.length * 9} m² · 9 m² cada · cota Prata a partir de R$ 10.000 por estande</p>
                    {sel.length > 1 && <p className="mt-2 rounded-xl bg-laranja/10 px-3 py-2 text-sm font-medium text-laranja-600">Mais de um estande tem condição especial. A equipe comercial apresenta a proposta.</p>}
                    <button onClick={solicitar} className="mt-4 h-12 w-full rounded-full bg-laranja font-semibold text-white transition hover:bg-laranja-600">Solicitar reserva</button>
                    <p className="mt-2 text-center text-xs text-tinta/50">Sem compromisso. A equipe confirma a disponibilidade e as condições.</p>
                  </>
                )}
              </div>
            )}
            {aba === 'inferior' ? (
              <ul className="space-y-1">
                {ZONAS.map((z) => (
                  <li key={z.id}>
                    <button
                      onMouseEnter={() => setFoco(z.id)} onMouseLeave={() => setFoco(null)}
                      onFocus={() => setFoco(z.id)} onBlur={() => setFoco(null)}
                      onClick={() => setFoco((f) => (f === z.id ? null : z.id))}
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[15px] transition ${foco === z.id ? 'bg-white/10' : 'hover:bg-white/5'}`}
                    >
                      <span className="h-3.5 w-3.5 flex-none rounded" style={{ background: z.cor }} />
                      {z.nome}
                    </button>
                  </li>
                ))}
              </ul>
            ) : aba === 'externa' ? (
              <div className="space-y-3"><p className="hidden text-[15px] leading-relaxed text-white/70 lg:block">Percorra a feira como o visitante: da chegada pela Rua Dracon de Albuquerque até a Arena científica.</p><TourLista i={cena} setI={setCena} /></div>
            ) : (
              <p className="text-[15px] leading-relaxed text-white/70">No piso superior ficam a Construsind Decor, a Arena científica, o restaurante e o apoio operacional.</p>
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
    </section>
  );
}
