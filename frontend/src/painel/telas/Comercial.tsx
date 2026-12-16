import { motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { ehAdmin, podeEditar, useSessao } from '../sessao';
import { Botao, brl, Campo, Carregando, Cartao, dataBr, dataHoraBr, entrada, Erro, Modal, Selo, Tabela, Titulo, useAviso, useDados, Vazio } from '../ui';

// ------------------------------------------------------------ visão geral
export function VisaoGeral() {
  const { usuario } = useSessao();
  const { dados: d, erro, carregando } = useDados<any>('/visao-geral');
  if (carregando && !d) return <Carregando />;
  if (erro) return <Erro msg={erro} />;
  const e = d.estandes;
  const faltam = Math.ceil((new Date(d.edicao.data_inicio + 'T16:00:00-03:00').getTime() - Date.now()) / 86400000);
  const ocup = e.total ? Math.round(((e.vendido + e.reservado) / e.total) * 100) : 0;
  const cards = [
    ['Vendido', brl(d.vendido_total), usuario?.papel === 'corretor' ? 'nas suas propostas aprovadas' : 'em propostas aprovadas'],
    ['Recebido', brl(d.recebido), 'parcelas pagas'],
    ['A receber', brl(d.a_receber), 'parcelas em aberto'],
    ['Vencido', brl(d.vencido), 'em atraso'],
  ];
  return (
    <>
      <Titulo sub={`${d.edicao.nome} · ${faltam > 0 ? `faltam ${faltam} dias` : 'acontecendo'}`}>Olá, {usuario?.nome.split(' ')[0]}</Titulo>
      <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <Cartao className="bg-marinho text-white ring-0">
          <p className="text-sm text-white/60">Ocupação dos {e.total} estandes</p>
          <p className="mt-1 font-display text-5xl font-semibold">{ocup}%</p>
          <div className="mt-5 flex h-3 overflow-hidden rounded-full bg-white/10">
            {[['vendido', 'bg-laranja'], ['reservado', 'bg-amber-300'], ['bloqueado', 'bg-slate-400']].map(([k, c]) => (
              <motion.div key={k} className={c} initial={{ width: 0 }} animate={{ width: `${(e[k] / e.total) * 100}%` }} transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }} />
            ))}
          </div>
          <div className="mt-4 grid grid-cols-4 gap-2 text-sm">
            {[['Vendidos', e.vendido], ['Reservados', e.reservado], ['Livres', e.disponivel], ['Bloqueados', e.bloqueado]].map(([t, v]) => (
              <div key={t}><p className="font-display text-2xl font-semibold">{v}</p><p className="text-white/60">{t}</p></div>
            ))}
          </div>
        </Cartao>
        <div className="grid grid-cols-2 gap-4">
          <Link to="/painel/contatos"><Cartao className="h-full transition hover:ring-laranja"><p className="text-sm text-tinta/60">Contatos novos do site</p><p className="mt-1 font-display text-4xl font-semibold text-laranja-600">{d.leads_novos}</p></Cartao></Link>
          <Link to="/painel/propostas"><Cartao className="h-full transition hover:ring-laranja"><p className="text-sm text-tinta/60">Aguardando aprovação</p><p className="mt-1 font-display text-4xl font-semibold text-marinho">{d.propostas.aguardando_aprovacao}</p></Cartao></Link>
          <Cartao><p className="text-sm text-tinta/60">Reservas ativas</p><p className="mt-1 font-display text-4xl font-semibold text-marinho">{d.reservas_ativas}</p></Cartao>
          <Cartao><p className="text-sm text-tinta/60">Rascunhos</p><p className="mt-1 font-display text-4xl font-semibold text-marinho">{d.propostas.rascunho}</p></Cartao>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map(([t, v, s]) => <Cartao key={t}><p className="text-sm text-tinta/60">{t}</p><p className="mt-1 whitespace-nowrap font-display text-2xl font-semibold text-marinho">{v}</p><p className="text-xs text-tinta/45">{s}</p></Cartao>)}
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Cartao>
          <h2 className="font-display text-lg font-semibold text-marinho">Vendas por cota</h2>
          {d.por_cota.length ? d.por_cota.map((c: any) => (
            <div key={c.cota} className="flex items-center justify-between border-b border-marinho/5 py-2.5 last:border-0"><span>{c.cota} <span className="text-tinta/45">· {c.qtd}</span></span><strong className="tabular-nums">{brl(c.valor)}</strong></div>
          )) : <p className="mt-3 text-tinta/50">Nenhuma venda aprovada ainda.</p>}
        </Cartao>
        <Cartao>
          <h2 className="font-display text-lg font-semibold text-marinho">Próximos vencimentos</h2>
          {d.proximos_vencimentos.length ? d.proximos_vencimentos.map((p: any) => (
            <div key={p.id} className="flex items-center justify-between border-b border-marinho/5 py-2.5 last:border-0"><span>{dataBr(p.vencimento)} · {p.descricao}</span><strong className="tabular-nums">{brl(p.valor)}</strong></div>
          )) : <p className="mt-3 text-tinta/50">Nenhuma parcela a vencer.</p>}
        </Cartao>
      </div>
    </>
  );
}

// ------------------------------------------------------------ contatos (leads)
const MARCA_PLANTA = '[Reserva pela planta]';
const MARCA_WHATS = '[WhatsApp]';
const viaWhats = (l: any) => /^\[(WhatsApp|Reserva pela planta)\]/.test(l.mensagem || '');

export function Contatos() {
  const { usuario } = useSessao();
  const aviso = useAviso();
  const [filtro, setFiltro] = useState('');
  const [origem, setOrigem] = useState<'' | 'planta' | 'whats' | 'conferir'>('');
  const { dados, erro, carregando, recarregar } = useDados<any[]>(`/leads${filtro ? `?status=${filtro}` : ''}`, [filtro]);
  const [converter, setConverter] = useState<any>(null);
  const acao = async (fn: () => Promise<unknown>, ok: string) => { try { await fn(); aviso(ok); recarregar(); } catch (e: any) { aviso(e.message, 'erro'); } };
  return (
    <>
      <Titulo sub="Quem pediu contato ou reserva pela landing page." acoes={ehAdmin(usuario) && <Botao variante="secundario" title="Política de privacidade: contatos que não viraram expositor são apagados 12 meses depois" onClick={() => { if (window.confirm('Apagar os dados pessoais dos contatos com mais de 12 meses que não viraram expositor? Isso não pode ser desfeito.')) api<any>('/leads/anonimizar-antigos', { corpo: {} }).then((r) => { aviso(r.quantidade ? `${r.quantidade} contato(s) antigo(s) apagado(s).` : 'Nenhum contato com mais de 12 meses para apagar.'); recarregar(); }).catch((e) => aviso(e.message, 'erro')); }}>Limpar contatos antigos (LGPD)</Botao>}>Contatos do site</Titulo>
      <div className="mb-4 flex flex-wrap gap-2">
        {([['planta', 'Reservas pela planta'], ['whats', 'Botão do WhatsApp'], ['conferir', 'WhatsApp a conferir']] as const).map(([k, t]) => <button key={k} onClick={() => setOrigem((v) => (v === k ? '' : k))} className={`rounded-full px-4 py-2 text-sm font-semibold ${origem === k ? 'bg-[#25D366] text-white' : 'bg-white text-[#128C4A] ring-1 ring-[#25D366]/40'}`}>{t}</button>)}
        {[['', 'Todos'], ['novo', 'Novos'], ['em_contato', 'Em contato'], ['convertido', 'Viraram expositor'], ['descartado', 'Descartados']].map(([v, t]) => (
          <button key={v} onClick={() => setFiltro(v)} className={`rounded-full px-4 py-2 text-sm ${filtro === v ? 'bg-marinho text-white' : 'bg-white ring-1 ring-marinho/10'}`}>{t}</button>
        ))}
      </div>
      <Erro msg={erro} />
      {carregando && !dados ? <Carregando /> : !dados?.length ? <Vazio>Nenhum contato por aqui.</Vazio> : (
        <div className="grid gap-3">
          {dados.filter((l) => !origem || (origem === 'conferir' ? viaWhats(l) && l.whatsapp_conversou == null : (l.mensagem || '').startsWith(origem === 'planta' ? MARCA_PLANTA : MARCA_WHATS))).map((l) => (
            <Cartao key={l.id} className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-center">
              <div>
                <div className="flex flex-wrap items-center gap-2"><strong className="font-display text-lg text-marinho">{l.empresa === 'Não informada' ? l.nome : l.empresa}</strong><Selo s={l.status} />{(l.mensagem || '').startsWith(MARCA_PLANTA) && <span className="rounded-full bg-[#25D366]/15 px-2.5 py-0.5 text-xs font-semibold text-[#128C4A]">Reserva pela planta · WhatsApp</span>}{(l.mensagem || '').startsWith(MARCA_WHATS) && <span className="rounded-full bg-[#25D366]/15 px-2.5 py-0.5 text-xs font-semibold text-[#128C4A]">Botão do WhatsApp</span>}<span className="rounded-full bg-creme px-2.5 py-0.5 text-xs">{l.perfil === 'instituicao' ? 'Instituição' : 'Expositor'} · cota {l.cota_interesse === 'indefinida' ? 'a definir' : l.cota_interesse}</span></div>
                <p className="mt-1 text-[15px]">{l.nome} · {l.mascarado ? <span title="Assuma o contato para ver os dados completos">{l.telefone || 'sem telefone'}{l.email ? ` · ${l.email}` : ''} · <em className="not-italic text-tinta/45">dados completos ao assumir</em></span> : l.telefone ? <a className="text-marinho underline" href={`https://wa.me/55${l.telefone.replace(/\D/g, '')}`} target="_blank" rel="noreferrer">{l.telefone}</a> : 'sem telefone'}{!l.mascarado && l.email ? ` · ${l.email}` : ''}</p>
                {l.mensagem && <p className="mt-1 text-sm text-tinta/60">“{l.mensagem.replace(MARCA_PLANTA, '').replace(MARCA_WHATS, '').trim()}”</p>}
                {viaWhats(l) && (
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                    <span className="text-tinta/60">Chegou mensagem no WhatsApp?</span>
                    {[[true, 'Sim, conversou'], [false, 'Não chegou']].map(([v, t]) => (
                      <button key={String(v)} type="button" disabled={l.mascarado}
                        onClick={() => acao(() => api(`/leads/${l.id}`, { metodo: 'PATCH', corpo: { whatsapp_conversou: v } }), v ? 'Marcado: conversou no WhatsApp.' : 'Marcado: não chegou mensagem.')}
                        className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 transition disabled:opacity-40 ${l.whatsapp_conversou === v ? (v ? 'bg-[#25D366] text-white ring-[#25D366]' : 'bg-red-600 text-white ring-red-600') : 'bg-white text-tinta/70 ring-marinho/15 hover:ring-marinho/40'}`}>{t as string}</button>
                    ))}
                    {l.whatsapp_conversou == null && <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">a conferir</span>}
                  </div>
                )}
                <p className="mt-1 text-xs text-tinta/45">{dataHoraBr(l.criado_em)} · protocolo {l.protocolo}{l.corretor_nome ? ` · com ${l.corretor_nome}` : ''}</p>
              </div>
              {podeEditar(usuario) && (
                <div className="flex flex-wrap gap-2">
                  {!l.corretor_id && <Botao variante="laranja" onClick={() => acao(() => api(`/leads/${l.id}/assumir`, { corpo: {} }), 'Contato assumido.')}>Assumir</Botao>}
                  {l.corretor_id && l.status !== 'convertido' && <Botao onClick={() => setConverter(l)}>Virar expositor</Botao>}
                  {l.status !== 'descartado' && l.status !== 'convertido' && (l.corretor_id === usuario?.id || ehAdmin(usuario)) && (
                    <Botao variante="fantasma" onClick={() => acao(() => api(`/leads/${l.id}`, { metodo: 'PATCH', corpo: { status: 'descartado' } }), 'Contato descartado.')}>Descartar</Botao>
                  )}
                  {ehAdmin(usuario) && l.nome !== 'Dados apagados (LGPD)' && (
                    <Botao variante="fantasma" className="text-red-700" title="Use quando a pessoa pedir para apagar os dados dela" onClick={() => { if (window.confirm(`Apagar os dados pessoais de ${l.nome}? Fica só o registro sem identificação. Isso não pode ser desfeito.`)) acao(() => api(`/leads/${l.id}/anonimizar`, { corpo: {} }), 'Dados pessoais apagados.'); }}>Apagar dados (LGPD)</Botao>
                  )}
                </div>
              )}
            </Cartao>
          ))}
        </div>
      )}
      <FormExpositor aberto={!!converter} aoFechar={() => setConverter(null)} inicial={converter ? { razao_social: converter.empresa, contato_nome: converter.nome, telefone: converter.telefone, email: converter.email, tipo: converter.perfil, lead_id: converter.id, origem: 'site' } : null} aoSalvar={() => { setConverter(null); recarregar(); }} />
    </>
  );
}

// ------------------------------------------------------------ expositores
const VAZIO_EX = { tipo: 'expositor', tipo_pessoa: 'pj', razao_social: '', nome_fantasia: '', documento: '', segmento: '', contato_nome: '', contato_cargo: '', telefone: '', email: '', origem: '', observacoes: '',
  endereco: { logradouro: '', numero: '', bairro: '', cidade: '', uf: 'RN', cep: '' }, representante: { nome: '', cpf: '', rg: '', cargo: '' } };

export function FormExpositor({ aberto, aoFechar, inicial, aoSalvar, id }: { aberto: boolean; aoFechar: () => void; inicial: any; aoSalvar: (ex: any) => void; id?: string }) {
  const aviso = useAviso();
  const [f, setF] = useState<any>(VAZIO_EX);
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [chave, setChave] = useState<any>(null);
  if (aberto && inicial !== chave) { setChave(inicial); setF({ ...VAZIO_EX, ...(inicial || {}), endereco: { ...VAZIO_EX.endereco, ...(inicial?.endereco || {}) }, representante: { ...VAZIO_EX.representante, ...(inicial?.representante || {}) } }); setErro(''); }
  const set = (k: string, v: any) => setF((x: any) => ({ ...x, [k]: v }));
  const sub = (g: 'endereco' | 'representante', k: string) => ({ value: f[g][k] || '', onChange: (e: any) => setF((x: any) => ({ ...x, [g]: { ...x[g], [k]: e.target.value } })) });
  const inp = (k: string) => ({ value: f[k] || '', onChange: (e: any) => set(k, e.target.value) });
  const salvar = async (e: React.FormEvent) => {
    e.preventDefault(); setErro(''); setSalvando(true);
    try {
      const r = id ? await api(`/expositores/${id}`, { metodo: 'PATCH', corpo: f }) : await api('/expositores', { corpo: f });
      aviso(id ? 'Cadastro atualizado.' : 'Expositor cadastrado.');
      aoSalvar(r);
    } catch (er: any) { setErro(er.message); } finally { setSalvando(false); }
  };
  const pj = f.tipo_pessoa === 'pj';
  return (
    <Modal aberto={aberto} aoFechar={aoFechar} titulo={id ? 'Editar expositor' : 'Novo expositor'} largura="max-w-3xl">
      <form onSubmit={salvar} className="space-y-5">
        <div className="flex flex-wrap gap-2">
          {[['expositor', 'Empresa expositora'], ['instituicao', 'Instituição parceira']].map(([v, t]) => <button type="button" key={v} onClick={() => set('tipo', v)} className={`rounded-full px-4 py-2 text-sm ${f.tipo === v ? 'bg-marinho text-white' : 'bg-white ring-1 ring-marinho/15'}`}>{t}</button>)}
          <span className="mx-2 w-px bg-marinho/10" />
          {[['pj', 'Empresa (CNPJ)'], ['pf', 'Pessoa física (CPF)']].map(([v, t]) => <button type="button" key={v} onClick={() => set('tipo_pessoa', v)} className={`rounded-full px-4 py-2 text-sm ${f.tipo_pessoa === v ? 'bg-laranja text-white' : 'bg-white ring-1 ring-marinho/15'}`}>{t}</button>)}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Campo rotulo={pj ? 'Razão social' : 'Nome completo'}><input className={entrada} {...inp('razao_social')} required /></Campo>
          {pj && <Campo rotulo="Nome fantasia"><input className={entrada} {...inp('nome_fantasia')} /></Campo>}
          <Campo rotulo={pj ? 'CNPJ' : 'CPF'}><input className={entrada} {...inp('documento')} inputMode="numeric" /></Campo>
          <Campo rotulo="Segmento"><input className={entrada} {...inp('segmento')} placeholder="Ex.: acabamentos, máquinas" /></Campo>
          <Campo rotulo="Pessoa de contato"><input className={entrada} {...inp('contato_nome')} /></Campo>
          <Campo rotulo="Cargo"><input className={entrada} {...inp('contato_cargo')} /></Campo>
          <Campo rotulo="Celular"><input className={entrada} {...inp('telefone')} inputMode="tel" /></Campo>
          <Campo rotulo="E-mail"><input className={entrada} {...inp('email')} type="email" /></Campo>
        </div>
        <fieldset>
          <legend className="mb-2 font-display font-semibold text-marinho">Endereço</legend>
          <div className="grid gap-3 sm:grid-cols-6">
            <Campo rotulo="Rua / avenida" className="sm:col-span-4"><input className={entrada} {...sub('endereco', 'logradouro')} /></Campo>
            <Campo rotulo="Número" className="sm:col-span-2"><input className={entrada} {...sub('endereco', 'numero')} /></Campo>
            <Campo rotulo="Bairro" className="sm:col-span-2"><input className={entrada} {...sub('endereco', 'bairro')} /></Campo>
            <Campo rotulo="Cidade" className="sm:col-span-2"><input className={entrada} {...sub('endereco', 'cidade')} /></Campo>
            <Campo rotulo="UF"><input className={entrada} {...sub('endereco', 'uf')} maxLength={2} /></Campo>
            <Campo rotulo="CEP"><input className={entrada} {...sub('endereco', 'cep')} inputMode="numeric" /></Campo>
          </div>
        </fieldset>
        {pj && (
          <fieldset>
            <legend className="mb-2 font-display font-semibold text-marinho">Representante legal (assina o contrato)</legend>
            <div className="grid gap-3 sm:grid-cols-4">
              <Campo rotulo="Nome" className="sm:col-span-2"><input className={entrada} {...sub('representante', 'nome')} /></Campo>
              <Campo rotulo="CPF"><input className={entrada} {...sub('representante', 'cpf')} inputMode="numeric" /></Campo>
              <Campo rotulo="Cargo"><input className={entrada} {...sub('representante', 'cargo')} /></Campo>
            </div>
          </fieldset>
        )}
        <Campo rotulo="Observações"><textarea className={`${entrada} h-20 py-2`} {...inp('observacoes')} /></Campo>
        <Erro msg={erro} />
        <div className="flex justify-end gap-2"><Botao type="button" variante="secundario" onClick={aoFechar}>Cancelar</Botao><Botao disabled={salvando} variante="laranja">{salvando ? 'Salvando…' : 'Salvar'}</Botao></div>
      </form>
    </Modal>
  );
}

export function Expositores() {
  const { usuario } = useSessao();
  const aviso = useAviso();
  const nav = useNavigate();
  const { dados, erro, carregando, recarregar } = useDados<any[]>('/expositores');
  const [busca, setBusca] = useState('');
  const [form, setForm] = useState<{ ini: any; id?: string } | null>(null);
  const [ver, setVer] = useState<string | null>(null);
  const det = useDados<any>(ver ? `/expositores/${ver}` : null, [ver]);
  const lista = useMemo(() => (dados || []).filter((x) => `${x.razao_social} ${x.nome_fantasia || ''} ${x.documento || ''}`.toLowerCase().includes(busca.toLowerCase())), [dados, busca]);
  const portal = async () => {
    try {
      const r = await api(`/expositores/${ver}/acesso-portal`, { corpo: {} });
      aviso(`Login: ${r.login} · senha provisória: ${r.senha_provisoria}`);
      window.prompt('Copie e envie ao expositor:', `Portal Construsind: ${location.origin}/portal\nLogin: ${r.login}\nSenha provisória: ${r.senha_provisoria}`);
    } catch (e: any) { aviso(e.message, 'erro'); }
  };
  return (
    <>
      <Titulo acoes={podeEditar(usuario) && <Botao variante="laranja" onClick={() => setForm({ ini: {} })}>Novo expositor</Botao>}>Expositores</Titulo>
      <input className={`${entrada} mb-4 max-w-sm`} placeholder="Buscar por nome ou CNPJ" value={busca} onChange={(e) => setBusca(e.target.value)} />
      <Erro msg={erro} />
      {carregando && !dados ? <Carregando /> : !lista.length ? <Vazio>Nenhum expositor cadastrado.</Vazio> : (
        <Tabela cab={['Expositor', 'Documento', 'Contato', 'Tipo', '']}>
          {lista.map((x) => (
            <tr key={x.id} className="hover:bg-creme/60">
              <td className="px-4 py-3"><strong className="text-marinho">{x.razao_social}</strong>{x.nome_fantasia && <span className="block text-sm text-tinta/50">{x.nome_fantasia}</span>}</td>
              <td className="px-4 py-3 tabular-nums">{x.documento || '—'}</td>
              <td className="px-4 py-3 text-sm">{x.contato_nome}<span className="block text-tinta/50">{x.telefone}</span></td>
              <td className="px-4 py-3"><Selo s={x.tipo} /></td>
              <td className="px-4 py-3 text-right"><Botao variante="fantasma" onClick={() => setVer(x.id)}>Abrir</Botao></td>
            </tr>
          ))}
        </Tabela>
      )}
      <Modal aberto={!!ver} aoFechar={() => setVer(null)} titulo={det.dados?.razao_social || 'Expositor'} largura="max-w-2xl">
        {!det.dados ? <Carregando /> : (
          <div className="space-y-4">
            <div className="grid gap-2 text-[15px] sm:grid-cols-2">
              <p><span className="text-tinta/50">Documento:</span> {det.dados.documento || '—'}</p>
              <p><span className="text-tinta/50">E-mail:</span> {det.dados.email || '—'}</p>
              <p><span className="text-tinta/50">Contato:</span> {det.dados.contato_nome} {det.dados.telefone}</p>
              <p><span className="text-tinta/50">Representante:</span> {det.dados.representante?.nome || '—'}</p>
            </div>
            <div>
              <h3 className="mb-2 font-display font-semibold text-marinho">Propostas</h3>
              {det.dados.propostas.length ? det.dados.propostas.map((p: any) => (
                <Link key={p.id} to={`/painel/propostas/${p.id}`} className="flex items-center justify-between rounded-xl px-3 py-2 hover:bg-white"><span>{String(p.numero).padStart(4, '0')} v{p.versao} · {brl(p.valor_proposto)}</span><Selo s={p.status} /></Link>
              )) : <p className="text-tinta/50">Nenhuma proposta ainda.</p>}
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              {ehAdmin(usuario) && <Botao variante="secundario" onClick={portal}>{det.dados.acesso_portal ? 'Gerar nova senha do portal' : 'Criar acesso ao portal'}</Botao>}
              {ehAdmin(usuario) && !det.dados.propostas?.length && det.dados.razao_social !== 'Dados apagados (LGPD)' && <Botao variante="fantasma" className="text-red-700" title="Só para expositor sem proposta. Com proposta ou contrato, os dados ficam pelo prazo legal." onClick={() => { if (window.confirm('Apagar os dados deste expositor? Isso não pode ser desfeito.')) api(`/expositores/${det.dados.id}/anonimizar`, { corpo: {} }).then(() => { aviso('Dados do expositor apagados.'); setVer(null); recarregar(); }).catch((e) => aviso(e.message, 'erro')); }}>Apagar dados (LGPD)</Botao>}
              {podeEditar(usuario) && <Botao variante="secundario" onClick={() => setForm({ ini: det.dados, id: det.dados.id })}>Editar</Botao>}
              {podeEditar(usuario) && <Botao variante="laranja" onClick={() => nav(`/painel/propostas/nova?expositor=${det.dados.id}`)}>Nova proposta</Botao>}
            </div>
          </div>
        )}
      </Modal>
      <FormExpositor aberto={!!form} aoFechar={() => setForm(null)} inicial={form?.ini} id={form?.id} aoSalvar={() => { setForm(null); recarregar(); det.recarregar(); }} />
    </>
  );
}

// ------------------------------------------------------------ estandes (mapa)
export function Estandes() {
  const { usuario } = useSessao();
  const aviso = useAviso();
  const nav = useNavigate();
  const { dados, erro, carregando, recarregar } = useDados<any>('/estandes');
  const [sel, setSel] = useState<any>(null);
  if (carregando && !dados) return <Carregando />;
  const est: any[] = dados?.estandes || [];
  const blocos = [...new Set(est.map((e) => e.setor || 'Outros'))];
  const cont = (s: string) => est.filter((e) => e.status === s).length;
  const cor: Record<string, string> = { disponivel: 'bg-emerald-500 hover:bg-emerald-600', reservado: 'bg-amber-400 hover:bg-amber-500', vendido: 'bg-laranja hover:bg-laranja-600', bloqueado: 'bg-slate-400' };
  const mudar = async (status: string) => {
    try { await api(`/estandes/${sel.id}`, { metodo: 'PATCH', corpo: { status } }); aviso(status === 'bloqueado' ? 'Estande bloqueado.' : 'Estande liberado.'); setSel(null); recarregar(); } catch (e: any) { aviso(e.message, 'erro'); }
  };
  return (
    <>
      <Titulo sub={`${cont('disponivel')} livres · ${cont('reservado')} reservados · ${cont('vendido')} vendidos · ${cont('bloqueado')} bloqueados`}>Estandes</Titulo>
      <Erro msg={erro} />
      <div className="mb-4 flex flex-wrap gap-4 text-sm">
        {[['disponivel', 'Livre'], ['reservado', 'Reservado'], ['vendido', 'Vendido'], ['bloqueado', 'Bloqueado']].map(([k, t]) => <span key={k} className="flex items-center gap-2"><span className={`h-3.5 w-3.5 rounded ${cor[k].split(' ')[0]}`} />{t}</span>)}
      </div>
      <div className="space-y-6">
        {blocos.map((b) => (
          <Cartao key={b}>
            <h2 className="mb-3 font-display text-lg font-semibold text-marinho">{b}</h2>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(64px,1fr))] gap-2">
              {est.filter((e) => (e.setor || 'Outros') === b).map((e, i) => (
                <motion.button key={e.id} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.008 }}
                  onClick={() => setSel(e)} className={`aspect-square rounded-lg text-xs font-semibold text-white transition ${cor[e.status]}`} title={`${e.codigo} · ${e.status}`}>
                  {e.codigo}
                </motion.button>
              ))}
            </div>
          </Cartao>
        ))}
      </div>
      <Modal aberto={!!sel} aoFechar={() => setSel(null)} titulo={`Estande ${sel?.codigo || ''}`}>
        {sel && (
          <div className="space-y-4">
            <p className="flex items-center gap-2">{Number(sel.area_m2).toLocaleString('pt-BR')} m² · {sel.setor} · <Selo s={sel.status} /></p>
            {sel.detentor && (
              <Cartao>
                <p className="text-sm text-tinta/60">{sel.detentor.tipo === 'reserva' ? 'Reservado' : `Proposta ${sel.detentor.numero}`} desde {dataHoraBr(sel.detentor.desde)}</p>
                <p className="font-medium">{sel.detentor.expositor || 'Expositor ainda não informado'}</p>
                {sel.detentor.expira_em && <p className="text-sm text-amber-700">Expira em {dataHoraBr(sel.detentor.expira_em)}</p>}
                {sel.detentor.tipo === 'proposta' && <Link className="mt-2 inline-block text-sm text-marinho underline" to={`/painel/propostas/${sel.detentor.id}`}>Abrir proposta</Link>}
              </Cartao>
            )}
            <div className="flex flex-wrap justify-end gap-2">
              {ehAdmin(usuario) && sel.status === 'disponivel' && <Botao variante="secundario" onClick={() => mudar('bloqueado')}>Bloquear</Botao>}
              {ehAdmin(usuario) && sel.status === 'bloqueado' && <Botao variante="secundario" onClick={() => mudar('disponivel')}>Liberar</Botao>}
              {podeEditar(usuario) && sel.status === 'disponivel' && <Botao variante="laranja" onClick={() => nav(`/painel/propostas/nova?estande=${sel.id}`)}>Fazer proposta com este estande</Botao>}
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
