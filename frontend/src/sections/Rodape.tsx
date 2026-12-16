import { FEIRA } from '../data/feira';
import { logo } from '../lib/formato';
import { irPara } from '../lib/hooks';
import { abrirWhats } from '../components/ContatoWhats';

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
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-white/80">Realização e comercialização</p>
            <img src="/logos/sinduscon-filiacoes-branco.png" alt="Sinduscon Oeste RN, filiado à FIERN e à CBIC" className="mt-4 h-28 w-auto" loading="lazy" />
          </div>
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-white/80">Secretaria executiva</p>
            <button type="button" onClick={() => abrirWhats({ origem: 'rodape', titulo: 'Falar com a secretaria', texto: 'Olá, Melissa! Vi o site da Construsind 2027 e quero falar com a secretaria executiva.' })}
              className="mt-4 inline-flex h-12 items-center gap-2 rounded-full bg-white px-5 font-semibold text-marinho shadow-lg transition hover:-translate-y-0.5">
              <span className="text-[#25D366]"><svg viewBox="0 0 32 32" className="h-5 w-5" fill="currentColor" aria-hidden="true"><path d="M16 3C8.8 3 3 8.7 3 15.8c0 2.5.7 4.9 2 7L3 29l6.4-2c2 1.1 4.3 1.7 6.6 1.7 7.2 0 13-5.7 13-12.8S23.2 3 16 3zm6.4 17.9c-.3.8-1.6 1.5-2.2 1.6-.6.1-1.3.1-2.1-.1-.5-.2-1.1-.4-1.9-.7-3.3-1.4-5.5-4.7-5.6-4.9-.2-.2-1.3-1.8-1.3-3.4 0-1.6.8-2.4 1.2-2.7.3-.3.6-.4.8-.4h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.3.5-.5.5c-.2.2-.3.4-.1.7.2.3.8 1.3 1.8 2.2 1.2 1.1 2.2 1.4 2.5 1.6.3.2.5.1.7-.1l.9-1.1c.2-.3.4-.2.7-.1l2 1c.3.1.5.2.6.3.1.2.1.8-.2 1.6z"/></svg></span>Falar no WhatsApp
            </button>
            <p className="mt-3 text-sm text-white/85">{FEIRA.telefone}</p>
            <p className="mt-1 text-sm text-white/75">{FEIRA.atendimento}</p>
          </div>
        </div>
        <div className="mt-14 flex flex-col gap-4 border-t border-white/25 pt-6 text-sm text-white/85 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <span>© 2027 Construsind · Sinduscon Oeste RN</span>
            <img src={logo("logo-personal-branco")} alt="Personal Marketing" className="h-4 w-auto opacity-50" loading="lazy" />
            <img src="/logos/italo-nunes-branco.png" alt="Ítalo Nunes" className="h-3.5 w-auto opacity-50" loading="lazy" />
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            {[['cotas', 'Cotas'], ['programacao', 'Programação'], ['contato', 'Contato']].map(([id, t]) => (
              <button key={id} onClick={() => irPara(id)} className="hover:underline">{t}</button>
            ))}
            <a href="/privacidade" className="hover:underline">Privacidade</a>
            <a href={import.meta.env.VITE_PAINEL_URL || '/login'} className="hover:underline">Área do expositor</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
