import { useEffect, useState } from 'react';
import Lenis from 'lenis';

export type Contagem = { dias: number; horas: number; minutos: number; segundos: number; acabou: boolean };

export function useContagem(alvoIso: string): Contagem {
  const calc = (): Contagem => {
    const ms = new Date(alvoIso).getTime() - Date.now();
    if (ms <= 0) return { dias: 0, horas: 0, minutos: 0, segundos: 0, acabou: true };
    const s = Math.floor(ms / 1000);
    return { dias: Math.floor(s / 86400), horas: Math.floor((s % 86400) / 3600), minutos: Math.floor((s % 3600) / 60), segundos: s % 60, acabou: false };
  };
  const [c, setC] = useState(calc);
  useEffect(() => {
    const id = setInterval(() => setC(calc()), 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alvoIso]);
  return c;
}

export function useMovimentoReduzido(): boolean {
  const [r, setR] = useState(() => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const m = window.matchMedia('(prefers-reduced-motion: reduce)');
    const f = () => setR(m.matches);
    m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, []);
  return r;
}

// Rolagem suave (Lenis) com âncoras internas. Desligada quando a pessoa prefere menos movimento.
let lenisAtual: Lenis | null = null;
export function useRolagemSuave(ativa: boolean) {
  useEffect(() => {
    if (!ativa) return;
    const lenis = new Lenis({ duration: 1.15, easing: (t) => 1 - Math.pow(1 - t, 4), smoothWheel: true });
    lenisAtual = lenis;
    let raf = 0;
    const loop = (t: number) => { lenis.raf(t); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); lenis.destroy(); lenisAtual = null; };
  }, [ativa]);
}

export function irPara(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  if (lenisAtual) lenisAtual.scrollTo(el, { offset: -72 });
  else el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
