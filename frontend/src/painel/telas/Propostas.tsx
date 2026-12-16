import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { abrirPdf, api } from '../api';
import { ehAdmin, podeEditar, useSessao } from '../sessao';
import { Botao, brl, Campo, Carregando, Cartao, dataBr, dataHoraBr, entrada, Erro, hojeIso, lerReais, Modal, Selo, Tabela, Titulo, useAviso, useDados, Vazio } from '../ui';

export const TIPOS = [['avista', 'À vista'], ['entrada', 'Entrada'], ['parcelas', 'Parcelas'], ['permuta', 'Permuta'], ['outro', 'Outro']];
export type Linha = { tipo: string; meio: string; qtd: number; valor_total: string; primeiro_vencimento: string; descricao: string };
export const novaLinha = (tipo = 'avista', valor = ''): Linha => ({ tipo, meio: tipo === 'permuta' ? 'permuta' : 'pix', qtd: 1, valor_total: valor, primeiro_vencimento: hojeIso(), descricao: '' });
export const mesQueVem = () => { const d = new Date(); d.setMonth(d.getMonth() + 1); return d.toISOString().slice(0, 10); };
export const fmt = (n: number) => (Number.isFinite(n) ? n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '');

// ------------------------------------------------------------ lista
export function Propostas() {
  const { usuario } = useSessao();
  const [filtro, setFiltro] = useState(ehAdmin(usuario) ? 'aguardando_aprovacao' : '');
  const { dados, erro, carregando } = useDados<any[]>(`/propostas${filtro ? `?status=${filtro}` : ''}`, [filtro]);
  const nav = useNavigate();
  return (
    <>
      <Titulo acoes={podeEditar(usuario) && <Link to="/painel/propostas/nova"><Botao variante="laranja">Nova proposta</Botao></Link>}>Propostas</Titulo>
      <div className="mb-4 flex flex-wrap gap-2">
        {[['', 'Todas'], ['rascunho', 'Rascunhos'], ['aguardando_aprovacao', 'Aguardando aprovação'], ['aprovada,enviada', 'Aprovadas'], ['aceita', 'Contrato assinado'], ['recusada,cancelada', 'Encerradas']].map(([v, t]) => (
          <button key={v} onClick={() => setFiltro(v)} className={`rounded-full px-4 py-2 text-sm ${filtro === v ? 'bg-marinho text-white' : 'bg-white ring-1 ring-marinho/10'}`}>{t}</button>
        ))}
      </div>
      <Erro msg={erro} />
      {carregando && !dados ? <Carregando /> : !dados?.length ? <Vazio>Nenhuma proposta neste filtro.</Vazio> : (
        <Tabela cab={['Nº', 'Expositor', 'Estandes', 'Valor', 'Corretor', 'Situação']}>
          {dados.map((p) => (
            <tr key={p.id} className="cursor-pointer hover:bg-creme/60" onClick={() => nav(`/painel/propostas/${p.id}`)}>
              <td className="px-4 py-3 font-semibold tabular-nums text-marinho"><Link to={`/painel/propostas/${p.id}`} onClick={(e) => e.stopPropagation()}>{p.numero_exibicao}</Link></td>
              <td className="px-4 py-3">{p.expositor_nome}</td>
              <td className="px-4 py-3 text-sm">{p.rotulo}</td>
              <td className="whitespace-nowrap px-4 py-3 tabular-nums">{brl(p.valor_proposto)}</td>
              <td className="px-4 py-3 text-sm">{p.corretor_nome || '—'}</td>
              <td className="px-4 py-3"><Selo s={p.status} /></td>
            </tr>
          ))}
        </Tabela>
      )}
    </>
  );
}

// ------------------------------------------------------------ construtor do plano
export function PlanoPagamento({ linhas, setLinhas, valor, meios, obs, setObs }: { linhas: Linha[]; setLinhas: (l: Linha[]) => void; valor: number; meios: any[]; obs: string; setObs: (s: string) => void }) {
  const soma = linhas.reduce((s, l) => s + (lerReais(l.valor_total) || 0), 0);
  const dif = Math.round((valor - soma) * 100) / 100;
  const set = (i: number, k: keyof Linha, v: any) => setLinhas(linhas.map((l, j) => (j === i ? { ...l, [k]: v } : l)));
  const completar = (i: number) => set(i, 'valor_total', fmt((lerReais(linhas[i].valor_total) || 0) + dif));
  return (
    <div className="space-y-3">
      {linhas.map((l, i) => {
        const v = lerReais(l.valor_total);
        return (
          <div key={i} className="grid gap-2 rounded-2xl bg-white p-3 ring-1 ring-marinho/10 sm:grid-cols-[120px_130px_80px_1fr_150px_auto] sm:items-end">
            <Campo rotulo="Tipo"><select className={entrada} value={l.tipo} onChange={(e) => set(i, 'tipo', e.target.value)}>{TIPOS.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></Campo>
            <Campo rotulo="Meio"><select className={entrada} value={l.meio} onChange={(e) => set(i, 'meio', e.target.value)}>{meios.filter((m) => m.ativo).map((m) => <option key={m.codigo} value={m.codigo}>{m.nome}</option>)}</select></Campo>
            <Campo rotulo="Vezes"><input className={entrada} type="number" min={1} max={48} value={l.qtd} onChange={(e) => set(i, 'qtd', Math.max(1, Math.min(48, Number(e.target.value) || 1)))} /></Campo>
            <Campo rotulo="Valor total da linha (R$)" dica={l.qtd > 1 && v ? `${l.qtd}x de ${brl(v / l.qtd)}` : undefined}>
              <input className={entrada} inputMode="decimal" value={l.valor_total} onChange={(e) => set(i, 'valor_total', e.target.value)} onBlur={() => Number.isFinite(v) && set(i, 'valor_total', fmt(v))} placeholder="0,00" />
            </Campo>
            <Campo rotulo={l.qtd > 1 ? '1º vencimento' : 'Vencimento'}><input className={entrada} type="date" min="2025-01-01" max="2030-12-31" value={l.primeiro_vencimento} onChange={(e) => set(i, 'primeiro_vencimento', e.target.value)} /></Campo>
            <div className="flex gap-1">
              {dif !== 0 && <button type="button" className="h-11 rounded-xl px-2 text-xs text-marinho ring-1 ring-marinho/15 hover:bg-creme" onClick={() => completar(i)} title="Ajusta esta linha para fechar o total">Fechar</button>}
              {linhas.length > 1 && <button type="button" className="h-11 rounded-xl px-3 text-red-600 hover:bg-red-50" onClick={() => setLinhas(linhas.filter((_, j) => j !== i))} aria-label="Remover linha">✕</button>}
            </div>
          </div>
        );
      })}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <Botao type="button" variante="secundario" onClick={() => setLinhas([...linhas, novaLinha('parcelas', fmt(Math.max(dif, 0)))])}>+ Adicionar linha</Botao>
          <Botao type="button" variante="fantasma" onClick={() => setLinhas([novaLinha('entrada', fmt(Math.round(valor * 30) / 100)), { ...novaLinha('parcelas', fmt(valor - Math.round(valor * 30) / 100)), qtd: 3, meio: 'boleto', primeiro_vencimento: mesQueVem() }])}>Modelo 30% + 3x</Botao>
        </div>
        <p className={`rounded-xl px-4 py-2 text-sm font-semibold ${dif === 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`} aria-live="polite">
          Soma {brl(soma)} {dif === 0 ? '· fecha com o valor ✓' : dif > 0 ? `· faltam ${brl(dif)}` : `· sobram ${brl(-dif)}`}
        </p>
      </div>
      <Campo rotulo="Observações do pagamento"><textarea className={`${entrada} h-16 py-2`} value={obs} onChange={(e) => setObs(e.target.value)} /></Campo>
    </div>
  );
}

function paraLinhas(fp: any): Linha[] {
  return (fp?.componentes || []).map((c: any) => ({ ...c, valor_total: fmt(c.valor_total), descricao: c.descricao || '' }));
}
export function paraForma(linhas: Linha[], obs: string) {
  return { componentes: linhas.map((l) => ({ ...l, valor_total: lerReais(l.valor_total) })), observacoes: obs };
}

// ------------------------------------------------------------ nova proposta
const RASCUNHO = 'cs.rascunho-proposta';

export function NovaProposta() {
  const [qs] = useSearchParams();
  const nav = useNavigate();
  const aviso = useAviso();
  const expos = useDados<any[]>('/expositores');
  const cotas = useDados<any[]>('/cotas');
  const meios = useDados<any[]>('/meios-pagamento');
  const est = useDados<any>('/estandes');
  const reservas = useDados<any[]>('/reservas');
  const salvo = useRef<any>((() => { try { return JSON.parse(localStorage.getItem(RASCUNHO) || 'null'); } catch { return null; } })());
  const [f, setF] = useState<any>(() => ({
    expositor_id: qs.get('expositor') || salvo.current?.expositor_id || '', cota_id: salvo.current?.cota_id || '',
    estande_id: qs.get('estande') || salvo.current?.estande_id || '', adicionais: salvo.current?.adicionais || [], reserva_id: '',
    valor: salvo.current?.valor || '', confirmo: false, obs: salvo.current?.obs || '',
  }));
  const [linhas, setLinhas] = useState<Linha[]>(salvo.current?.linhas || [novaLinha()]);
  const [conferi, setConferi] = useState(false);
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  useEffect(() => { try { localStorage.setItem(RASCUNHO, JSON.stringify({ ...f, linhas })); } catch { /* ok */ } }, [f, linhas]);

  const cota = cotas.dados?.find((c) => c.id === f.cota_id);
  const estandes: any[] = est.dados?.estandes || [];
  const livres = estandes.filter((e) => e.status === 'disponivel');
  const minhaReserva = (reservas.dados || []).find((r) => r.estande_id === f.estande_id && !r.proposta_id);
  const principal = estandes.find((e) => e.id === f.estande_id);
  const valorTabela = cota ? Number(cota.valor) * (1 + f.adicionais.length) : 0;
  const valor = lerReais(f.valor || '0');

  useEffect(() => { if (cota && !f.valor) setF((x: any) => ({ ...x, valor: fmt(valorTabela) })); }, [cota]); // eslint-disable-line
  useEffect(() => { setF((x: any) => ({ ...x, reserva_id: minhaReserva?.id || '' })); }, [minhaReserva?.id]);

  const opcoesPrincipal = [...livres, ...(principal && principal.status !== 'disponivel' ? [principal] : []), ...estandes.filter((e) => (reservas.dados || []).some((r) => r.estande_id === e.id && !r.proposta_id) && e.id !== principal?.id)];

  const enviar = async (paraFinanceiro: boolean) => {
    setErro('');
    if (!f.expositor_id) return setErro('Escolha o expositor.');
    if (!f.cota_id) return setErro('Escolha a cota.');
    if (paraFinanceiro && !conferi) return setErro('Marque que conferiu todos os dados antes de enviar.');
    setEnviando(true);
    try {
      const p = await api('/propostas', { corpo: {
        expositor_id: f.expositor_id, cota_id: f.cota_id, estande_id: f.estande_id || null, estandes_adicionais: f.adicionais, reserva_id: f.reserva_id || null,
        valor_proposto: valor, confirmo_valor_diferente: f.confirmo, forma_pagamento: paraForma(linhas, f.obs), enviar: paraFinanceiro, confirmacao_final: conferi,
      } });
      try { localStorage.removeItem(RASCUNHO); } catch { /* ok */ }
      aviso(paraFinanceiro ? 'Proposta enviada para o financeiro.' : 'Rascunho salvo.');
      nav(`/painel/propostas/${p.id}`);
    } catch (e: any) { setErro(e.message); window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }); } finally { setEnviando(false); }
  };

  if (!expos.dados || !cotas.dados || !meios.dados || !est.dados) return <Carregando />;
  const dif = valorTabela && valor !== valorTabela;

  return (
    <>
      <Titulo sub="O rascunho fica salvo neste navegador enquanto você preenche.">Nova proposta</Titulo>
      <div className="space-y-5">
        <Cartao>
          <h2 className="mb-3 font-display text-lg font-semibold text-marinho">1. Quem está contratando</h2>
          <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
            <Campo rotulo="Expositor"><select className={entrada} value={f.expositor_id} onChange={(e) => setF({ ...f, expositor_id: e.target.value })}>
              <option value="">Escolha…</option>{expos.dados.map((x) => <option key={x.id} value={x.id}>{x.razao_social}</option>)}</select></Campo>
            <Link to="/painel/expositores"><Botao type="button" variante="secundario">Cadastrar novo</Botao></Link>
          </div>
        </Cartao>

        <Cartao>
          <h2 className="mb-3 font-display text-lg font-semibold text-marinho">2. Cota e estandes</h2>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {cotas.dados.filter((c) => c.ativa).map((c) => (
              <button key={c.id} type="button" onClick={() => setF({ ...f, cota_id: c.id, valor: fmt(Number(c.valor) * (1 + f.adicionais.length)) })}
                className={`rounded-2xl p-4 text-left ring-1 transition ${f.cota_id === c.id ? 'bg-marinho text-white ring-marinho' : 'bg-white ring-marinho/15 hover:ring-marinho/40'}`}>
                <span className="text-xs opacity-70">{c.perfil === 'instituicao' ? 'Instituição' : 'Expositor'}</span>
                <span className="block font-display text-xl font-semibold">{c.nome}</span>
                <span className="block tabular-nums">{brl(c.valor)}</span>
              </button>
            ))}
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <Campo rotulo="Estande principal" dica={f.reserva_id ? 'Usando a sua reserva deste estande.' : undefined}>
              <select className={entrada} value={f.estande_id} onChange={(e) => setF({ ...f, estande_id: e.target.value, adicionais: f.adicionais.filter((a: string) => a !== e.target.value) })}>
                <option value="">Escolha…</option>{opcoesPrincipal.map((e) => <option key={e.id} value={e.id}>{e.codigo} · {e.setor}{e.status !== 'disponivel' ? ' (sua reserva)' : ''}</option>)}
              </select>
            </Campo>
            <Campo rotulo="Adicionar mais estandes (mesma feira)">
              <select className={entrada} value="" onChange={(e) => { const v = e.target.value; if (!v) return; const ad = [...f.adicionais, v]; setF({ ...f, adicionais: ad, valor: cota ? fmt(Number(cota.valor) * (1 + ad.length)) : f.valor }); }}>
                <option value="">Escolha um estande livre…</option>
                {livres.filter((e) => e.id !== f.estande_id && !f.adicionais.includes(e.id)).map((e) => <option key={e.id} value={e.id}>{e.codigo} · {e.setor}</option>)}
              </select>
            </Campo>
          </div>
          {!!f.adicionais.length && (
            <div className="mt-3 flex flex-wrap gap-2">
              {f.adicionais.map((a: string) => <span key={a} className="inline-flex items-center gap-2 rounded-full bg-creme px-3 py-1 text-sm">{estandes.find((e) => e.id === a)?.codigo}<button type="button" onClick={() => { const ad = f.adicionais.filter((x: string) => x !== a); setF({ ...f, adicionais: ad, valor: cota ? fmt(Number(cota.valor) * (1 + ad.length)) : f.valor }); }} aria-label="Remover">✕</button></span>)}
            </div>
          )}
          {cota && <p className="mt-3 text-sm text-tinta/60">Valor de tabela: <strong className="text-marinho">{brl(valorTabela)}</strong> ({1 + f.adicionais.length} × {brl(cota.valor)})</p>}
        </Cartao>

        <Cartao>
          <h2 className="mb-3 font-display text-lg font-semibold text-marinho">3. Valor e forma de pagamento</h2>
          <div className="mb-4 grid gap-3 sm:grid-cols-[240px_1fr] sm:items-end">
            <Campo rotulo="Valor proposto (R$)"><input className={entrada} inputMode="decimal" value={f.valor} onChange={(e) => setF({ ...f, valor: e.target.value })} onBlur={() => Number.isFinite(valor) && setF({ ...f, valor: fmt(valor) })} /></Campo>
            {dif ? (
              <label className="flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2.5 text-sm text-amber-800">
                <input type="checkbox" checked={f.confirmo} onChange={(e) => setF({ ...f, confirmo: e.target.checked })} className="h-5 w-5 accent-laranja" />
                Confirmo valor diferente da tabela ({brl(valorTabela)})
              </label>
            ) : <span />}
          </div>
          <PlanoPagamento linhas={linhas} setLinhas={setLinhas} valor={valor || 0} meios={meios.dados} obs={f.obs} setObs={(o) => setF({ ...f, obs: o })} />
        </Cartao>

        <Cartao>
          <label className="flex items-start gap-3 text-[15px]">
            <input type="checkbox" checked={conferi} onChange={(e) => setConferi(e.target.checked)} className="mt-0.5 h-5 w-5 accent-laranja" />
            Conferi expositor, estandes, valor e forma de pagamento. Pode enviar para o financeiro.
          </label>
          <Erro msg={erro} />
          <div className="mt-4 flex flex-wrap justify-end gap-2">
            <Botao variante="secundario" disabled={enviando} onClick={() => enviar(false)}>Salvar rascunho</Botao>
            <Botao variante="laranja" disabled={enviando} onClick={() => enviar(true)}>{enviando ? 'Enviando…' : 'Enviar para o financeiro'}</Botao>
          </div>
        </Cartao>
      </div>
    </>
  );
}

// ------------------------------------------------------------ detalhe
const DOCS = [['contrato_social', 'Contrato social'], ['cartao_cnpj', 'Cartão CNPJ'], ['rg', 'RG'], ['cpf', 'CPF'], ['comprovante_endereco', 'Comprovante de endereço'], ['procuracao', 'Procuração'], ['comprovante_pagamento', 'Comprovante de pagamento'], ['contrato_assinado', 'Contrato assinado'], ['logo', 'Logo da empresa'], ['outro', 'Outro']];

export function DetalheProposta() {
  const { id } = useParams();
  const { usuario } = useSessao();
  const aviso = useAviso();
  const { dados: p, erro, recarregar } = useDados<any>(`/propostas/${id}`, [id]);
  const meios = useDados<any[]>('/meios-pagamento');
  const hist = useDados<any[]>(`/propostas/${id}/historico`, [id]);
  const [modal, setModal] = useState<'' | 'recusar' | 'cancelar' | 'corrigir' | 'desconto'>('');
  const [motivo, setMotivo] = useState('');
  const [valor, setValor] = useState('');
  const [linhas, setLinhas] = useState<Linha[]>([]);
  const [obs, setObs] = useState('');
  const [tipoDoc, setTipoDoc] = useState('cartao_cnpj');
  const [ocupado, setOcupado] = useState(false);
  const adm = ehAdmin(usuario);
  const nomesMeios = useMemo(() => Object.fromEntries((meios.dados || []).map((m) => [m.codigo, m.nome])), [meios.dados]);

  if (erro) return <Erro msg={erro} />;
  if (!p) return <Carregando />;

  const fazer = async (caminho: string, corpo: any, ok: string) => {
    setOcupado(true);
    try { const r = await api(caminho, { corpo }); aviso(r?.numero_contrato ? `${ok} Contrato nº ${r.numero_contrato}.` : ok); setModal(''); setMotivo(''); recarregar(); hist.recarregar(); } catch (e: any) { aviso(e.message, 'erro'); } finally { setOcupado(false); }
  };
  const abrir = (m: typeof modal) => { setModal(m); setMotivo(''); setValor(Number(p.valor_proposto).toLocaleString('pt-BR', { minimumFractionDigits: 2 })); setLinhas(paraLinhas(p.forma_pagamento)); setObs(p.forma_pagamento?.observacoes || ''); };
  const anexar = async (file: File | undefined) => {
    if (!file) return;
    const fd = new FormData(); fd.append('tipo', tipoDoc); fd.append('arquivo', file);
    setOcupado(true);
    try { await api(`/propostas/${id}/documentos`, { form: fd }); aviso('Documento anexado.'); recarregar(); } catch (e: any) { aviso(e.message, 'erro'); } finally { setOcupado(false); }
  };
  const verDoc = async (did: string) => { try { const r = await api(`/documentos/${did}/link`); window.open(r.url, '_blank'); } catch (e: any) { aviso(e.message, 'erro'); } };
  const ex = p.expositor;
  const meu = p.corretor_id === usuario?.id;

  return (
    <>
      <Titulo sub={<span className="flex flex-wrap items-center gap-2">{ex.razao_social} · {p.rotulo} <Selo s={p.status} />{p.numero_contrato && <span className="text-sm">· contrato nº {p.numero_contrato}</span>}</span>}
        acoes={<>
          <Botao variante="secundario" onClick={() => abrirPdf(`/propostas/${id}/pdf`).catch((e) => aviso(e.message, 'erro'))}>PDF da proposta</Botao>
          {p.status === 'rascunho' && (meu || adm) && <Botao variante="laranja" disabled={ocupado} onClick={() => fazer(`/propostas/${id}/enviar`, {}, 'Enviada para o financeiro.')}>Enviar para o financeiro</Botao>}
        </>}>
        Proposta {p.numero_exibicao}
      </Titulo>

      {adm && ['aguardando_aprovacao', 'rascunho'].includes(p.status) && (
        <Cartao className="mb-4 ring-amber-200">
          <h2 className="font-display text-lg font-semibold text-marinho">Conferência automática</h2>
          {p.pendencias.length ? <ul className="mt-2 list-inside list-disc space-y-1 text-[15px] text-amber-800">{p.pendencias.map((x: string) => <li key={x}>{x}</li>)}</ul> : <p className="mt-2 text-emerald-700">Tudo certo para aprovar.</p>}
          <div className="mt-4 flex flex-wrap gap-2">
            <Botao variante="laranja" disabled={ocupado} onClick={() => fazer(`/propostas/${id}/aprovar`, {}, 'Proposta aprovada: estandes vendidos e parcelas geradas.')}>Aprovar</Botao>
            <Botao variante="secundario" onClick={() => abrir('corrigir')}>Corrigir dados</Botao>
            <Botao variante="secundario" onClick={() => abrir('desconto')}>Desconto especial</Botao>
            <Botao variante="perigo" onClick={() => abrir('recusar')}>Recusar</Botao>
          </div>
        </Cartao>
      )}

      <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <div className="space-y-4">
          <Cartao>
            <h2 className="mb-3 font-display text-lg font-semibold text-marinho">Valores</h2>
            <div className="grid grid-cols-2 gap-3">
              <div><p className="text-sm text-tinta/55">Tabela</p><p className="font-display text-xl font-semibold tabular-nums">{brl(p.valor_tabela)}</p></div>
              <div><p className="text-sm text-tinta/55">Proposto</p><p className="font-display text-xl font-semibold tabular-nums text-laranja-600">{brl(p.valor_proposto)}</p></div>
            </div>
            {p.desconto_motivo && <p className="mt-2 text-sm text-tinta/60">Desconto aprovado: {p.desconto_motivo}</p>}
            <p className="mt-3 rounded-xl bg-creme px-3 py-2 text-[15px]">{p.resumo_pagamento}</p>
            {p.forma_pagamento?.observacoes && <p className="mt-2 text-sm text-tinta/60">{p.forma_pagamento.observacoes}</p>}
          </Cartao>

          {!!p.parcelas.length && (
            <Cartao>
              <h2 className="mb-3 font-display text-lg font-semibold text-marinho">Parcelas</h2>
              {p.parcelas.map((x: any) => (
                <div key={x.id} className="flex items-center justify-between gap-3 border-b border-marinho/5 py-2 last:border-0 text-[15px]">
                  <span>{x.descricao} · {nomesMeios[x.meio] || x.meio}</span>
                  <span className="flex items-center gap-3 whitespace-nowrap tabular-nums">{dataBr(x.vencimento)} · {brl(x.valor)} <Selo s={x.status} /></span>
                </div>
              ))}
            </Cartao>
          )}

          <Cartao>
            <h2 className="mb-3 font-display text-lg font-semibold text-marinho">Documentos</h2>
            {p.documentos.length ? p.documentos.map((d: any) => (
              <button key={d.id} onClick={() => verDoc(d.id)} className="flex w-full items-center justify-between rounded-xl px-2 py-2 text-left text-[15px] hover:bg-creme">
                <span>{DOCS.find((x) => x[0] === d.tipo)?.[1]} · {d.nome_arquivo}</span><span className="text-xs text-tinta/45">{d.enviado_por} · {dataBr(d.criado_em)}</span>
              </button>
            )) : <p className="text-tinta/50">Nenhum documento anexado.</p>}
            {podeEditar(usuario) && (meu || adm) && !['cancelada', 'recusada'].includes(p.status) && (
              <div className="mt-3 flex flex-wrap items-end gap-2">
                <Campo rotulo="Tipo"><select className={entrada} value={tipoDoc} onChange={(e) => setTipoDoc(e.target.value)}>{DOCS.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></Campo>
                <label className={`inline-flex h-11 cursor-pointer items-center rounded-xl bg-marinho px-4 text-white ${ocupado ? 'opacity-50' : ''}`}>Escolher arquivo<input type="file" className="hidden" onChange={(e) => anexar(e.target.files?.[0])} disabled={ocupado} /></label>
              </div>
            )}
          </Cartao>
        </div>

        <div className="space-y-4">
          <Cartao>
            <h2 className="mb-2 font-display text-lg font-semibold text-marinho">Expositor</h2>
            <p className="font-medium">{ex.razao_social}</p>
            <p className="text-sm text-tinta/60">{ex.documento || 'sem documento'} · {ex.email || 'sem e-mail'}</p>
            <p className="text-sm text-tinta/60">Representante: {ex.representante?.nome || '—'}</p>
            <p className="mt-2 text-sm">Cota: <strong>{p.cota?.nome}</strong> ({p.cota?.perfil === 'instituicao' ? 'instituição' : 'expositor'}) · Corretor: {p.corretor_nome || '—'}</p>
          </Cartao>
          <Cartao>
            <h2 className="mb-2 font-display text-lg font-semibold text-marinho">Linha do tempo</h2>
            <ol className="relative space-y-3 border-l border-marinho/15 pl-4">
              {(hist.dados || []).map((h) => (
                <li key={h.id} className="text-sm"><span className="absolute -left-[5px] mt-1.5 h-2.5 w-2.5 rounded-full bg-laranja" /><p>{h.descricao}</p><p className="text-xs text-tinta/45">{h.ator_nome} · {dataHoraBr(h.criado_em)}</p></li>
              ))}
            </ol>
          </Cartao>
          <div className="flex flex-wrap gap-2">
            {adm && ['aprovada', 'enviada', 'aceita'].includes(p.status) && <Botao variante="secundario" onClick={() => abrirPdf(`/propostas/${id}/contrato`, 'POST').then(() => { recarregar(); hist.recarregar(); }).catch((e) => aviso(e.message, 'erro'))}>{p.numero_contrato ? 'Gerar contrato de novo (nova versão)' : 'Gerar contrato (PDF)'}</Botao>}
            {adm && ['aprovada', 'enviada'].includes(p.status) && <Botao variante="laranja" disabled={ocupado} onClick={() => fazer(`/propostas/${id}/aceite`, {}, 'Contrato registrado.')}>Registrar contrato assinado</Botao>}
            {adm && ['aprovada', 'enviada', 'aceita'].includes(p.status) && <Botao variante="secundario" onClick={() => abrir('corrigir')}>Corrigir dados</Botao>}
            {((adm && !['cancelada', 'recusada'].includes(p.status)) || (meu && p.status === 'rascunho')) && <Botao variante="perigo" onClick={() => abrir('cancelar')}>Cancelar proposta</Botao>}
          </div>
        </div>
      </div>

      <Modal aberto={modal === 'recusar' || modal === 'cancelar'} aoFechar={() => setModal('')} titulo={modal === 'recusar' ? 'Recusar proposta' : 'Cancelar proposta'}>
        <p className="mb-3 text-tinta/70">Os estandes voltam a ficar livres e as parcelas em aberto são canceladas.</p>
        <Campo rotulo="Motivo (o corretor vai ver)"><textarea className={`${entrada} h-24 py-2`} value={motivo} onChange={(e) => setMotivo(e.target.value)} /></Campo>
        <div className="mt-4 flex justify-end gap-2"><Botao variante="secundario" onClick={() => setModal('')}>Voltar</Botao><Botao variante="perigo" disabled={ocupado} onClick={() => fazer(`/propostas/${id}/${modal}`, { motivo }, modal === 'recusar' ? 'Proposta recusada.' : 'Proposta cancelada.')}>Confirmar</Botao></div>
      </Modal>

      <Modal aberto={modal === 'corrigir' || modal === 'desconto'} aoFechar={() => setModal('')} titulo={modal === 'desconto' ? 'Desconto especial' : 'Corrigir dados (nova versão)'} largura="max-w-4xl">
        <div className="space-y-4">
          <Campo rotulo="Valor (R$)" dica={`Tabela da época: ${brl(p.valor_tabela)}`}><input className={`${entrada} max-w-xs`} value={valor} onChange={(e) => setValor(e.target.value)} /></Campo>
          <PlanoPagamento linhas={linhas} setLinhas={setLinhas} valor={lerReais(valor) || 0} meios={meios.dados || []} obs={obs} setObs={setObs} />
          <Campo rotulo={modal === 'desconto' ? 'Motivo do desconto' : 'Motivo da correção'}><input className={entrada} value={motivo} onChange={(e) => setMotivo(e.target.value)} /></Campo>
          <div className="flex justify-end gap-2">
            <Botao variante="secundario" onClick={() => setModal('')}>Voltar</Botao>
            <Botao variante="laranja" disabled={ocupado} onClick={() => fazer(`/propostas/${id}/${modal}`, modal === 'desconto'
              ? { valor_proposto: lerReais(valor), motivo, forma_pagamento: paraForma(linhas, obs) }
              : { valor_proposto: lerReais(valor), motivo, forma_pagamento: paraForma(linhas, obs), confirmo_valor_diferente: true }, modal === 'desconto' ? 'Desconto registrado.' : 'Proposta corrigida.')}>Salvar</Botao>
          </div>
        </div>
      </Modal>
    </>
  );
}
