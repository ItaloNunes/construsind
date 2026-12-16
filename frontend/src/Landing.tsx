import WhatsFlutuante from './components/WhatsFlutuante';
import { motion, MotionConfig, useScroll, useSpring } from 'framer-motion';
import { useState } from 'react';
import Abertura from './components/Abertura';
import Navegacao from './components/Navegacao';
import Hero from './sections/Hero';
import { Dimensoes, Faixa, Historia } from './sections/Feira';
import { Crescimento, Pesquisa, Rodada, Tamanho2026 } from './sections/Numeros';
import Planta from './sections/Planta';
import Programacao from './sections/Programacao';
import Cotas, { type Escolha } from './sections/Cotas';
import { Amplificacao, Ciencia, Cultura } from './sections/Marca';
import Galeria from './sections/Galeria';
import Contato from './sections/Contato';
import Rodape from './sections/Rodape';
import { irPara, useRolagemSuave } from './lib/hooks';

export default function Landing() {
  useRolagemSuave(true);
  const [rodada, setRodada] = useState(0);
  const reverAbertura = () => { window.scrollTo({ top: 0 }); setRodada((n) => n + 1); };
  const { scrollYProgress } = useScroll();
  const progresso = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });
  const [escolha, setEscolha] = useState<Escolha | null>(null);

  const escolher = (e: Escolha) => { setEscolha({ ...e }); irPara('contato'); };

  return (
    <MotionConfig reducedMotion="never">
      <Abertura key={rodada} />
      <motion.div className="fixed inset-x-0 top-0 z-[60] h-[3px] origin-left bg-laranja" style={{ scaleX: progresso }} />
      <Navegacao onLogo={reverAbertura} />
      <main>
        <Hero key={`hero-${rodada}`} />
        <Faixa />
        <Programacao />
        <Historia />
        <Crescimento />
        <Tamanho2026 />
        <Pesquisa />
        <Rodada />
        <Dimensoes />
        <Planta />
        <Ciencia />
        <Cotas onEscolher={escolher} />
        <Amplificacao />
        <Cultura />
        <Galeria />
        <Contato escolha={escolha} />
      </main>
      <Rodape />
      <WhatsFlutuante />
    </MotionConfig>
  );
}
