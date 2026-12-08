import { AnimatePresence, motion, useInView } from 'framer-motion';
import { useMemo, useRef, useState } from 'react';
import { PLANTA_FATOS, RENDERS } from '../data/feira';
import { img } from '../lib/formato';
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

function PisoInferior({ foco, onEstande }: { foco: Zona | null; onEstande: (id: string | null) => void }) {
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
          fill={cor('estandes')}
          style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
          initial={{ scale: 0, opacity: 0 }}
          animate={visto ? { scale: 1, opacity: op('estandes') } : { scale: 0, opacity: 0 }}
          transition={{ duration: 0.5, delay: foco ? 0 : 0.4 + i * 0.012, ease: EASE }}
          whileHover={{ scale: 1.18 }}
          className="cursor-pointer"
          onMouseEnter={() => onEstande(e.id)}
          onMouseLeave={() => onEstande(null)}
          onFocus={() => onEstande(e.id)}
          onBlur={() => onEstande(null)}
          tabIndex={0}
          aria-label={`Estande ${e.id}, 9 metros quadrados`}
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
  const decor = Array.from({ length: 10 }, (_, i) => i);
  return (
    <svg viewBox="0 0 1040 560" className="h-full w-full" role="img" aria-label="Planta ilustrativa do piso superior com Construsind Decor, Arena científica e restaurante">
      <rect x="160" y="40" width="720" height="480" rx="10" fill="rgba(255,255,255,.03)" stroke="rgba(255,255,255,.35)" strokeWidth="2" />
      {[[180, 60], [180, 330]].map(([x, y]) => (
        <g key={y}><rect x={x} y={y} width="460" height="170" rx="8" fill="rgba(255,255,255,.04)" stroke="rgba(255,255,255,.12)" strokeDasharray="6 6" /><text x={x + 230} y={y + 90} textAnchor="middle" className="fill-white/30 text-[13px] tracking-[.3em]">VAZIO</text></g>
      ))}
      {decor.map((i) => (
        <motion.rect key={i} x={190 + i * 44} y={258} width="38" height="38" rx="4" fill="#FF7A00" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.2 + i * 0.05, ease: EASE }} style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />
      ))}
      <text x="410" y="318" textAnchor="middle" className="fill-white text-[13px] font-semibold">Construsind Decor</text>
      {[
        ['Arena científica', 670, 150, 180, 90, '#1C44A3'],
        ['Sala técnica', 660, 60, 90, 70, '#1565C0'],
        ['Apoio', 758, 60, 102, 70, '#1565C0'],
        ['Restaurante', 670, 380, 190, 120, '#2BA59A'],
      ].map(([t, x, y, w, h, c]) => (
        <g key={t as string}>
          <rect x={x as number} y={y as number} width={w as number} height={h as number} rx="8" fill={c as string} />
          <text x={(x as number) + (w as number) / 2} y={(y as number) + (h as number) / 2 + 4} textAnchor="middle" className="fill-white text-[12px] font-semibold">{t as string}</text>
        </g>
      ))}
    </svg>
  );
}

function AreaExterna() {
  return (
    <div className="grid h-full grid-cols-2 gap-3 p-3 sm:grid-cols-3">
      {RENDERS.map((r, i) => (
        <motion.figure key={r.src} className="group relative overflow-hidden rounded-2xl" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06, duration: 0.6, ease: EASE }}>
          <img src={img(r.src, true)} alt={r.legenda} className="h-full w-full object-cover transition duration-700 ease-suave group-hover:scale-105" loading="lazy" />
          <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 p-3 text-xs text-white opacity-0 transition group-hover:opacity-100 sm:text-sm">{r.legenda}</figcaption>
        </motion.figure>
      ))}
    </div>
  );
}

const ABAS = [['inferior', 'Piso inferior'], ['superior', 'Piso superior'], ['externa', 'Área externa (3D)']] as const;

export default function Planta() {
  const [aba, setAba] = useState<(typeof ABAS)[number][0]>('inferior');
  const [foco, setFoco] = useState<Zona | null>(null);
  const [estande, setEstande] = useState<string | null>(null);

  return (
    <section id="planta" className="relative overflow-hidden bg-marinho-950 text-white">
      <div className="pointer-events-none absolute -left-40 top-20 h-[500px] w-[500px] rounded-full bg-laranja/10 blur-[120px]" />
      <div className="relative mx-auto max-w-conteudo px-5 py-24 sm:px-8 md:py-32">
        <div className="grid gap-10 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <Revelar><Rotulo claro>Planta 2027 · 18 a 20 de março</Rotulo></Revelar>
            <TituloMascara texto={'Uma base maior,\numa jornada mais qualificada'} className="mt-5 font-display text-[clamp(36px,5vw,60px)] font-semibold leading-[1.02] tracking-[-0.02em]" />
            <Revelar atraso={0.1}><p className="mt-5 max-w-xl text-lg text-white/70">A planta organiza exposição, conteúdo e relacionamento em um único percurso. Passe o mouse para explorar.</p></Revelar>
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

        <div className="mt-10 grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
          <div className="relative aspect-[1040/560] min-h-[260px] overflow-hidden rounded-[28px] bg-marinho-900/70 ring-1 ring-white/10">
            <AnimatePresence mode="wait">
              <motion.div key={aba} className="absolute inset-0" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.02 }} transition={{ duration: 0.5, ease: EASE }}>
                {aba === 'inferior' && <PisoInferior foco={foco} onEstande={setEstande} />}
                {aba === 'superior' && <PisoSuperior />}
                {aba === 'externa' && <AreaExterna />}
              </motion.div>
            </AnimatePresence>
            <AnimatePresence>
              {estande && aba === 'inferior' && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="pointer-events-none absolute left-4 top-4 rounded-xl bg-white px-4 py-2 text-sm text-marinho shadow-xl">
                  <strong className="font-display text-base">Estande {estande}</strong> · 9 m²
                </motion.div>
              )}
            </AnimatePresence>
            <span className="absolute bottom-3 right-4 text-[11px] text-white/40">Desenho ilustrativo</span>
          </div>

          <aside className="flex flex-col gap-6">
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
              <p className="text-[15px] leading-relaxed text-white/70">Nova área de exposição externa na rua Dracon de Albuquerque, com máquinas, casa em steel frame e uma grande Arena de Inovação. Imagens ilustrativas do projeto.</p>
            ) : (
              <p className="text-[15px] leading-relaxed text-white/70">No piso superior ficam a Construsind Decor, a Arena científica, o restaurante e o apoio operacional.</p>
            )}
            <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-white/10 ring-1 ring-white/10">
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
