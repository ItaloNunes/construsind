import { useEffect, useState, type FormEvent } from 'react';
import { logo } from '../lib/formato';
import { abrirPdf, api, sessao } from './api';
import { Botao, brl, Campo, Carregando, Cartao, dataBr, entrada, Erro, Selo } from './ui';

// Portal do expositor: contratações, parcelas e troca de senha.
export default function Portal() {
  const [logado, setLogado] = useState(!!sessao.tokenPortal());
  const [dados, setDados] = useState<any>(null);
  const [erro, setErro] = useState('');
  const [f, setF] = useState({ usuario: '', senha: '' });
  const [troca, setTroca] = useState({ atual: '', nova: '' });

  useEffect(() => {
    const sair = () => setLogado(false);
    window.addEventListener('cs:sair-portal', sair);
    return () => window.removeEventListener('cs:sair-portal', sair);
  }, []);
  useEffect(() => {
    if (!logado) return;
    api('/portal/minhas', { portal: true }).then(setDados).catch((e) => setErro(e.message));
  }, [logado]);

  const entrar = async (e: FormEvent) => {
    e.preventDefault(); setErro('');
    try { const r = await api('/portal/login', { corpo: f }); sessao.salvarPortal(r.token); setLogado(true); } catch (er: any) { setErro(er.message); }
  };
  const trocar = async (e: FormEvent) => {
    e.preventDefault(); setErro('');
    try { await api('/portal/trocar-senha', { corpo: { senha_atual: troca.atual, nova_senha: troca.nova }, portal: true }); setDados({ ...dados, senha_customizada: true }); } catch (er: any) { setErro(er.message); }
  };
  const sair = () => { sessao.salvarPortal(null); setLogado(false); setDados(null); };

  return (
    <div className="min-h-screen bg-creme">
      <header className="bg-marinho-950 px-5 py-4"><div className="mx-auto flex max-w-4xl items-center justify-between"><a href="/"><img src={logo('logo-construsind-noite')} alt="Construsind 2027" className="h-9 w-auto" /></a>{logado && <button onClick={sair} className="text-sm text-white/70 hover:text-white">Sair</button>}</div></header>
      <main className="mx-auto max-w-4xl px-5 py-10">
        {!logado ? (
          <form onSubmit={entrar} className="mx-auto max-w-sm space-y-4">
            <h1 className="font-display text-3xl font-semibold text-marinho">Portal do expositor</h1>
            <p className="text-tinta/60">Veja sua contratação e as parcelas. O login é o e-mail cadastrado.</p>
            <Campo rotulo="E-mail"><input className={entrada} value={f.usuario} onChange={(e) => setF({ ...f, usuario: e.target.value })} autoComplete="username" required /></Campo>
            <Campo rotulo="Senha"><input type="password" className={entrada} value={f.senha} onChange={(e) => setF({ ...f, senha: e.target.value })} autoComplete="current-password" required /></Campo>
            <Erro msg={erro} />
            <Botao variante="laranja" className="w-full">Entrar</Botao>
          </form>
        ) : !dados ? (erro ? <Erro msg={erro} /> : <Carregando />) : !dados.senha_customizada ? (
          <form onSubmit={trocar} className="mx-auto max-w-sm space-y-4">
            <h1 className="font-display text-3xl font-semibold text-marinho">Crie sua senha</h1>
            <Campo rotulo="Senha provisória"><input type="password" className={entrada} value={troca.atual} onChange={(e) => setTroca({ ...troca, atual: e.target.value })} required /></Campo>
            <Campo rotulo="Nova senha" dica="8 caracteres ou mais, com letras e números."><input type="password" className={entrada} value={troca.nova} onChange={(e) => setTroca({ ...troca, nova: e.target.value })} required /></Campo>
            <Erro msg={erro} />
            <Botao variante="laranja" className="w-full">Salvar</Botao>
          </form>
        ) : (
          <>
            <h1 className="font-display text-3xl font-semibold text-marinho">{dados.expositor.razao_social}</h1>
            <p className="text-tinta/60">Construsind 2027 · 18 a 20 de março · Requinte Buffet, Mossoró/RN</p>
            {!dados.contratacoes.length && <p className="mt-8 text-tinta/60">Sua contratação ainda está em análise. Assim que for aprovada, aparece aqui.</p>}
            {dados.contratacoes.map((c: any) => (
              <Cartao key={c.numero} className="mt-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-xl font-semibold text-marinho">{c.estandes}</h2>
                  <Selo s={c.status} />
                </div>
                <p className="mt-1 text-tinta/60">Proposta {c.numero}{c.numero_contrato ? ` · contrato nº ${c.numero_contrato}` : ''} · {brl(c.valor)}</p>
                <p className="mt-2 rounded-xl bg-creme px-3 py-2 text-[15px]">{c.resumo}</p>
                {c.numero_contrato && <Botao variante="secundario" className="mt-4" onClick={() => abrirPdf(`/portal/propostas/${c.id}/contrato`, 'GET', true).catch((e) => setErro(e.message))}>Baixar contrato nº {c.numero_contrato}</Botao>}
                <div className="mt-4 divide-y divide-marinho/5">
                  {c.parcelas.map((p: any, i: number) => (
                    <div key={i} className="flex items-center justify-between py-2 text-[15px]"><span>{p.descricao}</span><span className="flex items-center gap-3 tabular-nums">{dataBr(p.vencimento)} · {brl(p.valor)} <Selo s={p.status} />{p.status === 'paga' && <button onClick={() => abrirPdf(`/portal/parcelas/${p.id}/recibo`, 'GET', true).catch((e) => setErro(e.message))} className="text-sm font-semibold text-laranja-600 hover:underline">Recibo</button>}</span></div>
                  ))}
                </div>
              </Cartao>
            ))}
          </>
        )}
        <p className="mt-10 text-center text-xs text-tinta/45">Seus dados são tratados pelo Sinduscon Oeste RN conforme a <a href="/privacidade" target="_blank" className="underline">política de privacidade</a>.</p>
      </main>
    </div>
  );
}
