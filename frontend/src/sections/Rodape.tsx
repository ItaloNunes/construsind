import { FEIRA } from '../data/feira';
import { logo } from '../lib/formato';
import { irPara } from '../lib/hooks';

export default function Rodape() {
  return (
    <footer className="bg-laranja text-white">
      <div className="mx-auto max-w-conteudo px-5 py-14 sm:px-8">
        <div className="grid gap-12 md:grid-cols-[1.2fr_1.2fr_1fr] md:items-start">
          <div>
            <img src={logo("logo-construsind-branco")} alt="Construsind 2027" className="h-16 w-auto" loading="lazy" />
            <p className="mt-5 max-w-sm font-semibold">Feira da Construção Civil do Oeste Potiguar</p>
            <p className="mt-1 max-w-sm text-white/90">{FEIRA.datas}, {FEIRA.local}, {FEIRA.cidade}.</p>
          </div>
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-white/80">Realização</p>
            <img src="/logos/sinduscon-filiacoes-branco.png" alt="Sinduscon Oeste RN, filiado à FIERN e à CBIC" className="mt-4 h-28 w-auto" loading="lazy" />
          </div>
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-white/80">Atendimento</p>
            <a href={`https://wa.me/${FEIRA.whatsapp}`} target="_blank" rel="noreferrer" className="mt-4 block font-display text-2xl font-semibold hover:underline">{FEIRA.telefone}</a>
            <p className="mt-1 text-white/90">{FEIRA.secretaria}</p>
            <p className="mt-3 text-sm text-white/80">{FEIRA.atendimento}</p>
          </div>
        </div>
        <div className="mt-14 flex flex-col gap-4 border-t border-white/25 pt-6 text-sm text-white/85 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <span>© 2027 Construsind · Sinduscon Oeste RN</span>
            <span className="flex items-center gap-2 text-xs text-white/60">Comercialização <img src={logo("logo-personal-branco")} alt="Personal Marketing" className="h-5 w-auto opacity-70" loading="lazy" /></span>
            <span className="text-xs text-white/60">Desenvolvimento Ítalo Nunes</span>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            {[['cotas', 'Cotas'], ['programacao', 'Programação'], ['contato', 'Contato']].map(([id, t]) => (
              <button key={id} onClick={() => irPara(id)} className="hover:underline">{t}</button>
            ))}
            <a href={import.meta.env.VITE_PAINEL_URL || '/login'} className="hover:underline">Área do expositor</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
