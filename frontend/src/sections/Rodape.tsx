import { FEIRA } from '../data/feira';
import { logo } from '../lib/formato';
import { irPara } from '../lib/hooks';

export default function Rodape() {
  return (
    <footer className="bg-laranja text-white">
      <div className="mx-auto max-w-conteudo px-5 py-14 sm:px-8">
        <div className="grid gap-12 md:grid-cols-[1.4fr_1fr_1fr] md:items-start">
          <div>
            <img src={logo("logo-construsind-branco")} alt="Construsind 2027" className="h-16 w-auto" loading="lazy" />
            <p className="mt-5 max-w-sm text-white/90">{FEIRA.subtitulo}. {FEIRA.datas}, {FEIRA.local}, {FEIRA.cidade}.</p>
          </div>
          <div>
            <p className="text-sm font-semibold text-white/80">Realização</p>
            <img src={logo("logo-sinduscon-branco")} alt="Sinduscon Oeste RN" className="mt-4 h-20 w-auto" loading="lazy" />
            <p className="mt-3 text-sm text-white/80">{FEIRA.filiacao}</p>
          </div>
          <div>
            <p className="text-sm font-semibold text-white/80">Comercialização</p>
            <img src={logo("logo-personal-branco")} alt="Personal Marketing" className="mt-4 h-16 w-auto" loading="lazy" />
          </div>
        </div>
        <div className="mt-14 flex flex-col gap-4 border-t border-white/25 pt-6 text-sm text-white/85 sm:flex-row sm:items-center sm:justify-between">
          <span>© 2027 Construsind · Sinduscon Oeste RN</span>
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
