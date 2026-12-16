import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { abrirPdf, api } from '../api';
import { ehAdmin, useSessao } from '../sessao';
import { Botao, brl, Campo, Carregando, Cartao, dataBr, dataHoraBr, entrada, Erro, hojeIso, lerReais, Modal, NOMES, Selo, Tabela, Titulo, useAviso, useDados, Vazio } from '../ui';

// ------------------------------------------------------------ financeiro
export function Financeiro() {
  const { usuario } = useSessao();
  const aviso = useAviso();
  const [aba, setAba] = useState<'parcelas' | 'reservas'>('parcelas');
  const [sit, setSit] = useState('vencida,a_vencer');
  const parc = useDados<any[]>(`/parcelas?situacao=${sit}`, [sit]);
  const res = useDados<any[]>(aba === 'reservas' ? '/reservas' : null, [aba]);
  const [baixa, setBaixa] = useState<any>(null);
  const [form, setForm] = useState({ pago_em: hojeIso(), valor_pago: '', observacao: '' });
  const adm = ehAdmin(usuario);
  const total = (parc.dados || []).reduce((s, x) => s + Number(x.valor), 0);

  const darBaixa = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const r = await api(`/parcelas/${baixa.id}/baixar`, { corpo: { ...form, valor_pago: lerReais(form.valor_pago) } });
      aviso(r.aviso || 'Baixa registrada.'); setBaixa(null); parc.recarregar();
    } catch (er: any) { aviso(er.message, 'erro'); }
  };
  const estornar = async (id: string) => {
    if (!window.confirm('Estornar esta baixa? A parcela volta para "em aberto".')) return;
    try { await api(`/parcelas/${id}/estornar`, { corpo: {} }); aviso('Baixa estornada.'); parc.recarregar(); } catch (er: any) { aviso(er.message, 'erro'); }
  };
  const cancelarReserva = async (id: string) => {
    if (!window.confirm('Cancelar esta reserva e liberar o estande?')) return;
    try { await api(`/reservas/${id}/cancelar`, { corpo: {} }); aviso('Reserva cancelada.'); res.recarregar(); } catch (er: any) { aviso(er.message, 'erro'); }
  };

  return (
    <>
      <Titulo sub="Parcelas a receber, baixas e reservas em andamento." acoes={adm && <Link to="/painel/propostas"><Botao variante="laranja">Fila de aprovação</Botao></Link>}>Financeiro</Titulo>
      <div className="mb-4 flex gap-2">
        {[['parcelas', 'Parcelas'], ['reservas', 'Reservas ativas']].map(([k, t]) => <button key={k} onClick={() => setAba(k as any)} className={`rounded-full px-4 py-2 text-sm ${aba === k ? 'bg-marinho text-white' : 'bg-white ring-1 ring-marinho/10'}`}>{t}</button>)}
      </div>

      {aba === 'parcelas' ? (
        <>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {[['vencida,a_vencer', 'Em aberto'], ['vencida', 'Vencidas'], ['a_vencer', 'A vencer'], ['paga', 'Pagas'], ['', 'Todas']].map(([v, t]) => (
                <button key={v} onClick={() => setSit(v)} className={`rounded-full px-3 py-1.5 text-sm ${sit === v ? 'bg-laranja text-white' : 'bg-white ring-1 ring-marinho/10'}`}>{t}</button>
              ))}
            </div>
            <p className="text-sm text-tinta/60">Total na lista: <strong className="tabular-nums text-marinho">{brl(total)}</strong></p>
          </div>
          <Erro msg={parc.erro} />
          {parc.carregando && !parc.dados ? <Carregando /> : !parc.dados?.length ? <Vazio>Nenhuma parcela neste filtro.</Vazio> : (
            <Tabela cab={['Vencimento', 'Expositor', 'Parcela', 'Valor', 'Situação', '']}>
              {parc.dados.map((x) => (
                <tr key={x.id}>
                  <td className="whitespace-nowrap px-4 py-3 tabular-nums">{dataBr(x.vencimento)}</td>
                  <td className="px-4 py-3">{x.expositor_nome}<Link to={`/painel/propostas/${x.proposta_id}`} className="block text-xs text-marinho underline">proposta {x.proposta_numero}</Link></td>
                  <td className="px-4 py-3 text-sm">{x.descricao}</td>
                  <td className="whitespace-nowrap px-4 py-3 tabular-nums">{brl(x.valor)}{x.status === 'paga' && <span className="block text-xs text-emerald-700">pago {brl(x.valor_pago)} em {dataBr(x.pago_em)}</span>}</td>
                  <td className="px-4 py-3"><Selo s={x.situacao} /></td>
                  <td className="px-4 py-3 text-right">
                    {adm && x.status === 'aberta' && <Botao variante="secundario" onClick={() => { setBaixa(x); setForm({ pago_em: hojeIso(), valor_pago: Number(x.valor).toLocaleString('pt-BR', { minimumFractionDigits: 2 }), observacao: '' }); }}>Dar baixa</Botao>}
                    {adm && x.status === 'paga' && <Botao variante="secundario" onClick={() => abrirPdf(`/parcelas/${x.id}/recibo`).catch((e) => aviso(e.message, 'erro'))}>Recibo</Botao>}
                    {adm && x.status === 'paga' && <Botao variante="fantasma" onClick={() => estornar(x.id)}>Estornar</Botao>}
                  </td>
                </tr>
              ))}
            </Tabela>
          )}
        </>
      ) : res.carregando && !res.dados ? <Carregando /> : !res.dados?.length ? <Vazio>Nenhuma reserva ativa.</Vazio> : (
        <Tabela cab={['Estande', 'Expositor', 'Corretor', 'Expira em', 'Situação', '']}>
          {res.dados.map((r) => {
            const horas = Math.round((new Date(r.expira_em).getTime() - Date.now()) / 3600000);
            return (
              <tr key={r.id}>
                <td className="px-4 py-3 font-semibold text-marinho">{r.estande_codigo}</td>
                <td className="px-4 py-3">{r.expositor_nome || '—'}</td>
                <td className="px-4 py-3 text-sm">{r.corretor_nome}</td>
                <td className={`px-4 py-3 text-sm ${horas < 12 ? 'font-semibold text-red-600' : ''}`}>{r.proposta_id ? 'não expira (tem proposta)' : `${dataHoraBr(r.expira_em)} (${horas} h)`}</td>
                <td className="px-4 py-3"><Selo s={r.status} /></td>
                <td className="px-4 py-3 text-right">{usuario?.papel !== 'sinduscon' && !r.proposta_id && <Botao variante="fantasma" onClick={() => cancelarReserva(r.id)}>Cancelar</Botao>}</td>
              </tr>
            );
          })}
        </Tabela>
      )}

      <Modal aberto={!!baixa} aoFechar={() => setBaixa(null)} titulo="Dar baixa na parcela">
        {baixa && (
          <form onSubmit={darBaixa} className="space-y-3">
            <p className="text-tinta/70">{baixa.expositor_nome} · {baixa.descricao} · vence {dataBr(baixa.vencimento)} · {brl(baixa.valor)}</p>
            <div className="grid grid-cols-2 gap-3">
              <Campo rotulo="Pago em"><input type="date" className={entrada} max={hojeIso()} value={form.pago_em} onChange={(e) => setForm({ ...form, pago_em: e.target.value })} required /></Campo>
              <Campo rotulo="Valor recebido (R$)"><input className={entrada} inputMode="decimal" value={form.valor_pago} onChange={(e) => setForm({ ...form, valor_pago: e.target.value })} required /></Campo>
            </div>
            <Campo rotulo="Observação"><input className={entrada} value={form.observacao} onChange={(e) => setForm({ ...form, observacao: e.target.value })} placeholder="Ex.: PIX recebido no Banco do Brasil" /></Campo>
            <div className="flex justify-end gap-2"><Botao type="button" variante="secundario" onClick={() => setBaixa(null)}>Cancelar</Botao><Botao variante="laranja">Confirmar baixa</Botao></div>
          </form>
        )}
      </Modal>
    </>
  );
}

// ------------------------------------------------------------ usuários
export function Usuarios() {
  const aviso = useAviso();
  const { usuario } = useSessao();
  const { dados, erro, carregando, recarregar } = useDados<any[]>('/usuarios');
  const [novo, setNovo] = useState(false);
  const [f, setF] = useState({ nome: '', usuario: '', papel: 'corretor', telefone: '', email: '', senha_inicial: '' });
  const [errForm, setErrForm] = useState('');
  const criar = async (e: FormEvent) => {
    e.preventDefault(); setErrForm('');
    try { await api('/usuarios', { corpo: f }); aviso(f.senha_inicial ? `Acesso criado com a senha inicial definida.` : `Acesso criado. A senha inicial de ${f.nome.split(' ')[0]} é o telefone (só números).`); setNovo(false); setF({ nome: '', usuario: '', papel: 'corretor', telefone: '', email: '', senha_inicial: '' }); recarregar(); } catch (er: any) { setErrForm(er.message); }
  };
  const editar = async (id: string, corpo: any, ok: string) => { try { await api(`/usuarios/${id}`, { metodo: 'PATCH', corpo }); aviso(ok); recarregar(); } catch (er: any) { aviso(er.message, 'erro'); } };
  const redefinir = async (u: any) => {
    if (!window.confirm(`Voltar a senha de ${u.nome} para o telefone?`)) return;
    try { const r = await api(`/usuarios/${u.id}/redefinir-senha`, { corpo: {} }); aviso(r.mensagem); recarregar(); } catch (er: any) { aviso(er.message, 'erro'); }
  };
  return (
    <>
      <Titulo sub="A senha inicial é a definida no cadastro (ou o celular). No primeiro acesso a pessoa cria a própria." acoes={<Botao variante="laranja" onClick={() => setNovo(true)}>Novo acesso</Botao>}>Usuários</Titulo>
      <Erro msg={erro} />
      {carregando && !dados ? <Carregando /> : (
        <Tabela cab={['Nome', 'Login', 'Papel', 'Último acesso', 'Situação', '']}>
          {(dados || []).map((u) => (
            <tr key={u.id} className={u.ativo ? '' : 'opacity-50'}>
              <td className="px-4 py-3"><strong className="text-marinho">{u.nome}</strong><span className="block text-xs text-tinta/50">{u.telefone}</span></td>
              <td className="px-4 py-3">{u.usuario}</td>
              <td className="px-4 py-3">
                {u.papel === 'developer' || u.id === usuario?.id ? NOMES[u.papel] : (
                  <select className="rounded-lg bg-transparent py-1 ring-1 ring-marinho/15" value={u.papel} onChange={(e) => editar(u.id, { papel: e.target.value }, 'Papel alterado.')}>
                    {['corretor', 'admin', 'sinduscon'].map((p) => <option key={p} value={p}>{NOMES[p]}</option>)}
                  </select>
                )}
              </td>
              <td className="px-4 py-3 text-sm">{u.ultimo_acesso_em ? dataHoraBr(u.ultimo_acesso_em) : 'nunca entrou'}{!u.senha_customizada && <span className="block text-xs text-amber-700">ainda com a senha inicial</span>}</td>
              <td className="px-4 py-3">{u.ativo ? <Selo s="confirmada" /> : <Selo s="cancelada" />}</td>
              <td className="whitespace-nowrap px-4 py-3 text-right">
                {u.id !== usuario?.id && <Botao variante="fantasma" onClick={() => editar(u.id, { ativo: !u.ativo }, u.ativo ? 'Acesso desativado.' : 'Acesso reativado.')}>{u.ativo ? 'Desativar' : 'Reativar'}</Botao>}
                <Botao variante="fantasma" onClick={() => redefinir(u)}>Redefinir senha</Botao>
              </td>
            </tr>
          ))}
        </Tabela>
      )}
      <Modal aberto={novo} aoFechar={() => setNovo(false)} titulo="Novo acesso">
        <form onSubmit={criar} className="space-y-3">
          <Campo rotulo="Nome completo"><input className={entrada} value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} required /></Campo>
          <div className="grid grid-cols-2 gap-3">
            <Campo rotulo="Login" dica="Sem espaços. Ex.: joao.silva"><input className={entrada} value={f.usuario} onChange={(e) => setF({ ...f, usuario: e.target.value.toLowerCase().replace(/\s/g, '') })} required /></Campo>
            <Campo rotulo="Papel"><select className={entrada} value={f.papel} onChange={(e) => setF({ ...f, papel: e.target.value })}>{['corretor', 'admin', 'sinduscon'].map((p) => <option key={p} value={p}>{NOMES[p]}</option>)}</select></Campo>
            <Campo rotulo="Celular" dica="Se não definir senha, o celular vira a senha inicial"><input className={entrada} value={f.telefone} onChange={(e) => setF({ ...f, telefone: e.target.value })} inputMode="tel" /></Campo>
            <Campo rotulo="E-mail"><input className={entrada} type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Campo>
            <Campo rotulo="Senha inicial (opcional)" dica="Mínimo 8 caracteres. A pessoa troca no primeiro acesso."><input className={entrada} value={f.senha_inicial || ''} onChange={(e) => setF({ ...f, senha_inicial: e.target.value })} autoComplete="new-password" /></Campo>
          </div>
          <Erro msg={errForm} />
          <div className="flex justify-end gap-2"><Botao type="button" variante="secundario" onClick={() => setNovo(false)}>Cancelar</Botao><Botao variante="laranja">Criar acesso</Botao></div>
        </form>
      </Modal>
    </>
  );
}

// ------------------------------------------------------------ cotas e formas de pagamento
export function Configuracoes() {
  const aviso = useAviso();
  const cotas = useDados<any[]>('/cotas');
  const meios = useDados<any[]>('/meios-pagamento');
  const [valores, setValores] = useState<Record<string, string>>({});
  const [meio, setMeio] = useState('');
  const salvarCota = async (c: any) => {
    const v = lerReais(valores[c.id] ?? '');
    if (!Number.isFinite(v)) return aviso('Valor inválido.', 'erro');
    try { await api(`/cotas/${c.id}`, { metodo: 'PATCH', corpo: { valor: v } }); aviso('Valor da cota atualizado. Propostas já feitas mantêm a tabela da época.'); cotas.recarregar(); setValores({ ...valores, [c.id]: '' }); } catch (e: any) { aviso(e.message, 'erro'); }
  };
  const novoMeio = async (e: FormEvent) => {
    e.preventDefault();
    try { await api('/meios-pagamento', { corpo: { codigo: meio, nome: meio } }); aviso('Forma de pagamento cadastrada.'); setMeio(''); meios.recarregar(); } catch (er: any) { aviso(er.message, 'erro'); }
  };
  return (
    <>
      <Titulo>Cotas e pagamentos</Titulo>
      <div className="grid gap-4 lg:grid-cols-2">
        <Cartao>
          <h2 className="mb-3 font-display text-lg font-semibold text-marinho">Valores das cotas</h2>
          {!cotas.dados ? <Carregando /> : cotas.dados.map((c) => (
            <div key={c.id} className="flex flex-wrap items-center gap-3 border-b border-marinho/5 py-3 last:border-0">
              <span className="flex-1"><strong>{c.nome}</strong> · {c.perfil === 'instituicao' ? 'Instituição' : 'Expositor'}<span className="block text-sm tabular-nums text-tinta/55">atual {brl(c.valor)}</span></span>
              <input className={`${entrada} w-36`} placeholder="Novo valor" value={valores[c.id] || ''} onChange={(e) => setValores({ ...valores, [c.id]: e.target.value })} />
              <Botao variante="secundario" disabled={!valores[c.id]} onClick={() => salvarCota(c)}>Salvar</Botao>
            </div>
          ))}
        </Cartao>
        <Cartao>
          <h2 className="mb-3 font-display text-lg font-semibold text-marinho">Formas de pagamento</h2>
          <div className="flex flex-wrap gap-2">{(meios.dados || []).map((m) => <span key={m.codigo} className="rounded-full bg-creme px-3 py-1 text-sm">{m.nome}</span>)}</div>
          <form onSubmit={novoMeio} className="mt-4 flex gap-2">
            <input className={entrada} placeholder="Nova forma (ex.: cartão de crédito)" value={meio} onChange={(e) => setMeio(e.target.value)} required />
            <Botao variante="laranja">Adicionar</Botao>
          </form>
        </Cartao>
      </div>
    </>
  );
}

// ------------------------------------------------------------ histórico (auditoria)
export function Historico() {
  const [busca, setBusca] = useState('');
  const [termo, setTermo] = useState('');
  const { dados, erro, carregando } = useDados<any[]>(`/logs${termo ? `?busca=${encodeURIComponent(termo)}` : ''}`, [termo]);
  return (
    <>
      <Titulo sub="Tudo o que foi feito no sistema, por quem e quando.">Histórico</Titulo>
      <form onSubmit={(e) => { e.preventDefault(); setTermo(busca); }} className="mb-4 flex max-w-md gap-2">
        <input className={entrada} placeholder="Buscar por pessoa ou ação" value={busca} onChange={(e) => setBusca(e.target.value)} />
        <Botao variante="secundario">Buscar</Botao>
      </form>
      <Erro msg={erro} />
      {carregando && !dados ? <Carregando /> : (
        <div className="space-y-2">
          {(dados || []).map((l) => (
            <Cartao key={l.id} className="py-3">
              <p className="text-[15px]">{l.descricao}</p>
              <p className="text-xs text-tinta/50">{l.ator_nome}{l.ator_papel ? ` (${NOMES[l.ator_papel] || l.ator_papel})` : ''} · {dataHoraBr(l.criado_em)}</p>
              {!!l.detalhes?.alteracoes?.length && (
                <details className="mt-1 text-sm"><summary className="cursor-pointer text-marinho">Ver o que mudou</summary>
                  <ul className="mt-1 space-y-0.5">{l.detalhes.alteracoes.map((a: any, i: number) => <li key={i}><strong>{a.campo}</strong>: {JSON.stringify(a.antes)} → {JSON.stringify(a.depois)}</li>)}</ul>
                </details>
              )}
            </Cartao>
          ))}
        </div>
      )}
    </>
  );
}
