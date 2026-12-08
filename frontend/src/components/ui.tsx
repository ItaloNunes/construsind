import { animate, motion, useInView, useMotionValue, useTransform, type Variants } from 'framer-motion';
import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { formatar, type Fmt } from '../lib/formato';

export const EASE = [0.22, 1, 0.36, 1] as const;

// Aparece subindo com desfoque leve quando entra na tela.
export function Revelar({ children, atraso = 0, y = 28, className = '' }: { children: ReactNode; atraso?: number; y?: number; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y, filter: 'blur(6px)' }}
      whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.9, delay: atraso, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

export const cascata: Variants = { oculto: {}, visivel: { transition: { staggerChildren: 0.08 } } };
export const item: Variants = {
  oculto: { opacity: 0, y: 24 },
  visivel: { opacity: 1, y: 0, transition: { duration: 0.8, ease: EASE } },
};

// Título dividido em palavras que sobem por trás de uma máscara.
export function TituloMascara({ texto, className = '', atraso = 0, as = 'h2' }: { texto: string; className?: string; atraso?: number; as?: 'h1' | 'h2' }) {
  const linhas = texto.split('\n');
  const Tag = motion[as];
  let n = 0;
  return (
    <Tag className={className} initial="oculto" whileInView="visivel" viewport={{ once: true, margin: '-60px' }} aria-label={texto.replace(/\n/g, ' ')}>
      {linhas.map((linha, li) => (
        <span key={li} className="block" aria-hidden>
          {linha.split(' ').map((p, pi) => {
            const i = n++;
            return (
              <span key={pi} className="inline-block overflow-hidden pb-[0.08em] align-bottom">
                <motion.span
                  className="inline-block"
                  variants={{ oculto: { y: '110%' }, visivel: { y: '0%', transition: { duration: 1, ease: EASE, delay: atraso + i * 0.045 } } }}
                >
                  {p}&nbsp;
                </motion.span>
              </span>
            );
          })}
        </span>
      ))}
    </Tag>
  );
}

// Número que conta até o valor quando aparece.
export function Contador({ valor, fmt = 'int', className = '', duracao = 2 }: { valor: number; fmt?: Fmt; className?: string; duracao?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const visto = useInView(ref, { once: true, margin: '-40px' });
  const mv = useMotionValue(0);
  const texto = useTransform(mv, (v) => formatar(fmt === 'int' || fmt === 'h' ? Math.round(v) : v, fmt));
  useEffect(() => {
    if (!visto) return;
    const c = animate(mv, valor, { duration: duracao, ease: EASE });
    return () => c.stop();
  }, [visto, valor, mv, duracao]);
  return <motion.span ref={ref} className={`tabular-nums ${className}`}>{texto}</motion.span>;
}

export function Rotulo({ children, claro = false }: { children: ReactNode; claro?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2 text-sm font-semibold ${claro ? 'text-laranja-400' : 'text-laranja-600'}`}>
      <span className="h-px w-8 bg-current" aria-hidden />
      {children}
    </span>
  );
}

// Silhueta de prédios inspirada na marca. Cada prédio sobe em sequência.
export function Skyline({ className = '', cor = '#FF7A00', predios = 34, semente = 7, ativo = true }: { className?: string; cor?: string; predios?: number; semente?: number; ativo?: boolean }) {
  const blocos = useMemo(() => {
    let s = semente;
    const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    const out: { x: number; w: number; h: number; topo: number }[] = [];
    let x = 0;
    for (let i = 0; i < predios; i++) {
      const w = 14 + Math.round(r() * 16);
      const onda = 0.55 + 0.45 * Math.sin((i / predios) * Math.PI * 3.2 + 0.6);
      const h = 30 + Math.round((r() * 0.55 + onda * 0.6) * 110);
      out.push({ x, w, h, topo: Math.round(r() * 3) });
      x += w + (r() > 0.7 ? 3 : 0);
    }
    return { out, largura: x };
  }, [predios, semente]);
  const H = 180;
  return (
    <svg viewBox={`0 0 ${blocos.largura} ${H}`} preserveAspectRatio="none" className={className} aria-hidden>
      {blocos.out.map((b, i) => (
        <motion.g
          key={i}
          style={{ originY: 1, transformBox: 'fill-box' }}
          initial={{ scaleY: ativo ? 0 : 1 }}
          animate={{ scaleY: 1 }}
          transition={{ duration: 1.1, delay: 0.4 + i * 0.035, ease: EASE }}
        >
          <rect x={b.x} y={H - b.h} width={b.w} height={b.h} fill={cor} />
          {b.topo === 1 && <rect x={b.x + b.w * 0.3} y={H - b.h - 14} width={b.w * 0.4} height={14} fill={cor} />}
          {b.topo === 2 && <polygon points={`${b.x},${H - b.h} ${b.x + b.w},${H - b.h} ${b.x + b.w},${H - b.h - 18}`} fill={cor} />}
        </motion.g>
      ))}
    </svg>
  );
}

export function Seta({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

export function Check({ ok }: { ok: boolean }) {
  return ok ? (
    <svg viewBox="0 0 24 24" className="h-5 w-5 flex-none text-laranja" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-label="Incluso"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
  ) : (
    <svg viewBox="0 0 24 24" className="h-5 w-5 flex-none opacity-30" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-label="Não incluso"><path d="M6 12h12" /></svg>
  );
}
