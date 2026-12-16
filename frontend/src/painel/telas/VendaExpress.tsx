import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { PLANTA_LADO, PLANTA_POS, codigoSistema } from '../../data/planta';
import { abrirPdf, api } from '../api';
import { Botao, brl, Campo, Carregando, Cartao, entrada, Erro, hojeIso, lerReais, Titulo, useAviso, useDados } from '../ui';
import { fmt, mesQueVem, novaLinha, paraForma, PlanoPagamento, type Linha } from './Propostas';

const VAZIO = { tipo_pessoa: 'pj', documento: '', razao_social: '', telefone: '', email: '', cep: '', logradouro: '', numero: '', bairro: '', cidade: 'Mossoró', uf: 'RN', rep_nome: '', rep_cpf: '' };
const so = (v: string) => v.replace(/\D/g, '');

function Passo({ n, titulo, children, extra }: { n: number; titulo: string; children: React.ReactNode; extra?: React.ReactNode }) {
  return (
    <Cartao>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-3 font-display text-lg font-semibold text-marinho">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-laranja text-sm font-bold text-white">{n}</span>{titulo}
        </h2>
        {extra}
      </div>
      {children}
    </Cartao>
  );
}

export function VendaExpress() {
  const aviso = useAviso();
  const est = useDados<any>('/estandes');
  const cotas = useDados<any[]>('/cotas');
  const meios = useDados<any[]>('/meios-pagamento');
  const expos = useDados<any[]>('/expositores');

  const [sel, setSel] = useState<string[]>([]);               // ids dos estandes
  const [modo, setModo] = useState<'novo' | 'existente'>('novo');
  const [exId, setExId] = useState('');
  const [c, setC] = useState({ ...VAZIO });
  const [buscando, setBuscando] = useState(false);
  const [cotaId, setCotaId] = useState('');
  const [valor, setValor] = useState('');
  const [motivo, setMotivo] = useState('');
  const [linhas, setLinhas] = useState<Linha[]>([novaLinha('avista')]);
  const [obs, setObs] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [feito, setFeito] = useState<any>(null);

  const estandes: any[] = est.dados?.estandes || [];
  const porCodigo = useMemo(() => Object.fromEntries(estandes.map((e) => [e.codigo, e])), [estandes]);
  const cotasVenda = (cotas.dados || []).filter((x) => x.ativa && x.inclui_estande);
  const cota = cotasVenda.find((x) => x.id === cotaId) || cotasVenda[0];
  const tabela = cota ? Number(cota.valor) * Math.max(sel.length, 1) : 0;
  const v = valor ? lerReais(valor) : tabela;
  const diferente = !!cota && Math.round(v * 100) !== Math.round(tabela * 100);

  const alternar = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const set = (k: keyof typeof VAZIO, val: string) => setC((x) => ({ ...x, [k]: val }));

  const buscarCnpj = async () => {
    const d = so(c.documento);
    if (d.length !== 14) return setErro('Digite os 14 números do CNPJ para buscar.');
    setErro(''); setBuscando(true);
    try {
      const r = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${d}`);
      if (!r.ok) throw new Error('CNPJ não encontrado na Receita.');
      const j = await r.json();
      setC((x) => ({
        ...x, razao_social: j.razao_social || x.razao_social, cep: j.cep || x.cep,
        logradouro: [j.descricao_tipo_de_logradouro, j.logradouro].filter(Boolean).join(' ') || x.logradouro,
        numero: j.numero || x.numero, bairro: j.bairro || x.bairro, cidade: j.municipio ? j.municipio.charAt(0) + j.municipio.slice(1).toLowerCase() : x.cidade,
        uf: j.uf || x.uf, telefone: x.telefone || so(j.ddd_telefone_1 || ''), email: x.email || (j.email || '').toLowerCase(),
        rep_nome: x.rep_nome || (j.qsa?.[0]?.nome_socio ? j.qsa[0].nome_socio : ''),
      }));
    } catch (e: any) { setErro(e.message || 'Não foi possível buscar o CNPJ. Preencha à mão.'); } finally { setBuscando(false); }
  };

  const preset = (tipo: string) => {
    const total = v || 0;
    if (tipo === 'pix') return setLinhas([{ ...novaLinha('avista', fmt(total)), meio: 'pix' }]);
    if (tipo === 'cartao') return setLinhas([{ ...novaLinha('parcelas', fmt(total)), meio: 'cartao', qtd: 1 }]);
    if (tipo === 'boleto') return setLinhas([{ ...novaLinha('parcelas', fmt(total)), meio: 'boleto', qtd: 4, primeiro_vencimento: mesQueVem() }]);
    const ent = Math.round(total * 30) / 100;
    setLinhas([{ ...novaLinha('entrada', fmt(ent)), meio: 'pix' }, { ...novaLinha('parcelas', fmt(total - ent)), meio: 'boleto', qtd: 3, primeiro_vencimento: mesQueVem() }]);
  };

  const fechar = async () => {
    setErro('');
    if (!sel.length) return setErro('Escolha pelo menos um estande na planta.');
    if (modo === 'existente' && !exId) return setErro('Escolha o expositor.');
    if (modo === 'novo' && (!c.razao_social.trim() || !so(c.documento) || !so(c.telefone))) return setErro('Preencha nome/razão social, CNPJ ou CPF e telefone.');
    if (diferente && motivo.trim().length < 5) return setErro('O valor está diferente da tabela: escreva o motivo da condição especial.');
    setEnviando(true);
    try {
      const expositor = modo === 'novo' ? {
        tipo_pessoa: c.tipo_pessoa, razao_social: c.razao_social.trim(), documento: so(c.documento), telefone: so(c.telefone), email: c.email.trim(),
        contato_nome: c.rep_nome.trim(), endereco: { cep: so(c.cep), logradouro: c.logradouro, numero: c.numero, bairro: c.bairro, cidade: c.cidade, uf: c.uf },
        representante: c.tipo_pessoa === 'pj' && c.rep_nome ? { nome: c.rep_nome.trim(), cpf: so(c.rep_cpf) } : {},
      } : {};
      const r: any = await api('/venda-express', { corpo: {
        expositor_id: modo === 'existente' ? exId : null, expositor, cota_id: cota.id, estandes: sel, valor_proposto: v,
        motivo_desconto: motivo, forma_pagamento: paraForma(linhas, obs),
      } });
      setFeito(r);
      if (r.contrato) abrirPdf(`/propostas/${r.proposta_id}/contrato/ultimo`).catch(() => aviso('Abra o contrato pela proposta.', 'erro'));
      est.recarregar();
    } catch (e: any) { setErro(e.message); } finally { setEnviando(false); }
  };

  const novaVenda = () => { setFeito(null); setSel([]); setC({ ...VAZIO }); setExId(''); setValor(''); setMotivo(''); setLinhas([novaLinha('avista')]); setObs(''); window.scrollTo({ top: 0 }); };

  if (!est.dados || !cotas.dados || !meios.dados || !expos.dados) return <Carregando />;

  if (feito) {
    return (
      <>
        <Titulo>Venda express</Titulo>
        <Cartao className="text-center">
          <p className="text-5xl">✓</p>
          <h2 className="mt-3 font-display text-2xl font-semibold text-marinho">Venda fechada · proposta {feito.numero}</h2>
          <p className="mt-2 text-tinta/70">{feito.contrato ? `Contrato nº ${String(feito.numero_contrato).padStart(3, '0')} gerado. Os estandes já estão como vendidos.` : 'A venda foi registrada, mas o contrato não saiu. Gere pela proposta.'}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {feito.contrato && <Botao variante="secundario" onClick={() => abrirPdf(`/propostas/${feito.proposta_id}/contrato/ultimo`)}>Imprimir contrato de novo</Botao>}
            <Link to={`/painel/propostas/${feito.proposta_id}`}><Botao variante="secundario">Ver proposta</Botao></Link>
            <Botao variante="laranja" onClick={novaVenda}>Nova venda</Botao>
          </div>
        </Cartao>
      </>
    );
  }

  const codigos = sel.map((id) => estandes.find((e) => e.id === id)?.codigo).filter(Boolean);
  const numPlanta = (cod: string) => { const [b, n] = cod.split('-'); return String(Number(n) + (b === 'B' ? 54 : 0)).padStart(2, '0'); };

  return (
    <>
      <Titulo sub="Para o dia do lançamento: escolhe o estande, preenche o cliente, define o pagamento e o contrato sai pronto para assinar.">Venda express</Titulo>
      <div className="space-y-5">
        <Passo n={1} titulo="Estandes" extra={<span className="text-sm text-tinta/60">{sel.length ? `Selecionados: ${codigos.map((x) => numPlanta(x as string)).join(', ')}` : 'Toque nos estandes livres'}</span>}>
          <div className="overflow-x-auto rounded-2xl ring-1 ring-marinho/10">
            <div className="relative aspect-[1477/1024] min-w-[640px]">
              <img src="/img/piso-inferior.webp" alt="Planta do piso inferior" className="absolute inset-0 h-full w-full select-none object-fill" draggable={false} />
              {Object.entries(PLANTA_POS).map(([k, [x, y]]) => {
                const n = Number(k);
                const e = porCodigo[codigoSistema(n)];
                const livre = e?.status === 'disponivel';
                const marcado = e && sel.includes(e.id);
                return (
                  <button key={k} type="button" disabled={!e || (!livre && !marcado)} onClick={() => e && alternar(e.id)}
                    title={`Estande ${String(n).padStart(2, '0')}${!livre ? ' · ' + (e?.detentor?.expositor || 'indisponível') : ''}`}
                    aria-label={`Estande ${String(n).padStart(2, '0')}${livre ? ', livre' : ', indisponível'}`} aria-pressed={!!marcado}
                    style={{ left: `${x}%`, top: `${y}%`, width: `${PLANTA_LADO.w}%`, height: `${PLANTA_LADO.h}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-[3px] transition ${marcado ? 'bg-emerald-500/70 ring-2 ring-emerald-600' : livre ? 'bg-laranja/10 ring-1 ring-laranja/70 hover:bg-laranja/40' : 'cursor-not-allowed bg-slate-500/75'}`} />
                );
              })}
            </div>
          </div>
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-tinta/70">
            <li className="flex items-center gap-2"><span className="h-3.5 w-3.5 rounded-[4px] bg-laranja/20 ring-1 ring-laranja" />Livre</li>
            <li className="flex items-center gap-2"><span className="h-3.5 w-3.5 rounded-[4px] bg-emerald-500" />Selecionado</li>
            <li className="flex items-center gap-2"><span className="h-3.5 w-3.5 rounded-[4px] bg-slate-500" />Reservado ou vendido</li>
          </ul>
        </Passo>

        <Passo n={2} titulo="Cliente" extra={
          <div className="flex rounded-xl bg-creme p-1 text-sm">
            {(['novo', 'existente'] as const).map((m) => <button key={m} type="button" onClick={() => setModo(m)} className={`rounded-lg px-3 py-1.5 ${modo === m ? 'bg-white font-semibold text-marinho shadow-sm' : 'text-tinta/60'}`}>{m === 'novo' ? 'Novo cliente' : 'Já cadastrado'}</button>)}
          </div>}>
          {modo === 'existente' ? (
            <Campo rotulo="Expositor"><select className={entrada} value={exId} onChange={(e) => setExId(e.target.value)}>
              <option value="">Escolha…</option>{expos.dados.map((x) => <option key={x.id} value={x.id}>{x.razao_social}</option>)}</select></Campo>
          ) : (
            <div className="grid gap-3 sm:grid-cols-6">
              <Campo rotulo="Tipo" className="sm:col-span-1"><select className={entrada} value={c.tipo_pessoa} onChange={(e) => set('tipo_pessoa', e.target.value)}><option value="pj">Empresa</option><option value="pf">Pessoa física</option></select></Campo>
              <Campo rotulo={c.tipo_pessoa === 'pj' ? 'CNPJ' : 'CPF'} className="sm:col-span-2">
                <div className="flex gap-2">
                  <input className={entrada} inputMode="numeric" value={c.documento} onChange={(e) => set('documento', e.target.value)} placeholder={c.tipo_pessoa === 'pj' ? '00.000.000/0000-00' : '000.000.000-00'} />
                  {c.tipo_pessoa === 'pj' && <Botao type="button" variante="secundario" disabled={buscando} onClick={buscarCnpj}>{buscando ? '…' : 'Buscar'}</Botao>}
                </div>
              </Campo>
              <Campo rotulo={c.tipo_pessoa === 'pj' ? 'Razão social' : 'Nome completo'} className="sm:col-span-3"><input className={entrada} value={c.razao_social} onChange={(e) => set('razao_social', e.target.value)} /></Campo>
              <Campo rotulo="Telefone / WhatsApp" className="sm:col-span-2"><input className={entrada} inputMode="tel" value={c.telefone} onChange={(e) => set('telefone', e.target.value)} /></Campo>
              <Campo rotulo="E-mail" className="sm:col-span-2"><input className={entrada} type="email" value={c.email} onChange={(e) => set('email', e.target.value)} /></Campo>
              <Campo rotulo="CEP" className="sm:col-span-2"><input className={entrada} inputMode="numeric" value={c.cep} onChange={(e) => set('cep', e.target.value)} /></Campo>
              <Campo rotulo="Rua / avenida" className="sm:col-span-3"><input className={entrada} value={c.logradouro} onChange={(e) => set('logradouro', e.target.value)} /></Campo>
              <Campo rotulo="Número" className="sm:col-span-1"><input className={entrada} value={c.numero} onChange={(e) => set('numero', e.target.value)} /></Campo>
              <Campo rotulo="Bairro" className="sm:col-span-2"><input className={entrada} value={c.bairro} onChange={(e) => set('bairro', e.target.value)} /></Campo>
              <Campo rotulo="Cidade" className="sm:col-span-4"><input className={entrada} value={c.cidade} onChange={(e) => set('cidade', e.target.value)} /></Campo>
              <Campo rotulo="UF" className="sm:col-span-2"><input className={entrada} maxLength={2} value={c.uf} onChange={(e) => set('uf', e.target.value.toUpperCase())} /></Campo>
              {c.tipo_pessoa === 'pj' && <>
                <Campo rotulo="Representante legal (quem assina)" className="sm:col-span-4"><input className={entrada} value={c.rep_nome} onChange={(e) => set('rep_nome', e.target.value)} /></Campo>
                <Campo rotulo="CPF do representante" className="sm:col-span-2"><input className={entrada} inputMode="numeric" value={c.rep_cpf} onChange={(e) => set('rep_cpf', e.target.value)} /></Campo>
              </>}
            </div>
          )}
        </Passo>

        <Passo n={3} titulo="Cota e valor">
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {cotasVenda.map((x) => (
              <button key={x.id} type="button" onClick={() => { setCotaId(x.id); setValor(''); }}
                className={`rounded-2xl p-4 text-left ring-1 transition ${cota?.id === x.id ? 'bg-marinho text-white ring-marinho' : 'bg-white ring-marinho/15 hover:ring-marinho/40'}`}>
                <span className="block font-display text-xl font-semibold">{x.nome}</span>
                <span className="block tabular-nums">{brl(x.valor)} por estande</span>
              </button>
            ))}
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-[240px_1fr] sm:items-end">
            <Campo rotulo="Valor total (R$)" dica={`Tabela: ${brl(tabela)} (${Math.max(sel.length, 1)} × ${brl(cota?.valor || 0)})`}>
              <input className={entrada} inputMode="decimal" value={valor || fmt(tabela)} onChange={(e) => setValor(e.target.value)} onBlur={() => Number.isFinite(v) && setValor(fmt(v))} />
            </Campo>
            {diferente && <Campo rotulo="Motivo da condição especial"><input className={entrada} value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Ex.: condição de lançamento, 2 estandes" /></Campo>}
          </div>
        </Passo>

        <Passo n={4} titulo="Pagamento">
          <div className="mb-4 flex flex-wrap gap-2">
            {[['pix', 'PIX à vista'], ['cartao', 'Cartão'], ['boleto', 'Boleto 4x'], ['entrada', 'Entrada 30% + 3x boleto']].map(([k, t]) => (
              <Botao key={k} type="button" variante="secundario" onClick={() => preset(k)}>{t}</Botao>
            ))}
          </div>
          <PlanoPagamento linhas={linhas} setLinhas={setLinhas} valor={v || 0} meios={meios.dados} obs={obs} setObs={setObs} />
          <p className="mt-2 text-xs text-tinta/50">Para condições especiais, ajuste as linhas acima (tipo, meio, vezes, valor e vencimento) e use as observações. Hoje é {hojeIso().split('-').reverse().join('/')}.</p>
        </Passo>

        <Cartao>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm text-tinta/60">{codigos.length ? `${codigos.length} estande(s): ${codigos.map((x) => numPlanta(x as string)).join(', ')}` : 'Nenhum estande escolhido'} · {cota?.nome}</p>
              <p className="font-display text-3xl font-semibold text-marinho tabular-nums">{brl(v || 0)}</p>
            </div>
            <Botao variante="laranja" className="h-14 px-8 text-base" disabled={enviando} onClick={fechar}>{enviando ? 'Fechando…' : 'Fechar venda e imprimir contrato'}</Botao>
          </div>
          <Erro msg={erro} />
        </Cartao>
      </div>
    </>
  );
}
