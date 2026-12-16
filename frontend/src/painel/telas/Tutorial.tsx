import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Titulo } from '../ui';

type Etapa = {
  nome: string; quem: string; onde: [string, string];
  passos: string[]; estande: [string, string]; proposta?: string; obs?: string;
};

const COR: Record<string, string> = {
  Livre: 'bg-white text-tinta ring-1 ring-marinho/20',
  Reservado: 'bg-amber-100 text-amber-800',
  Vendido: 'bg-emerald-100 text-emerald-800',
};

const ETAPAS: Etapa[] = [
  {
    nome: 'Contato', quem: 'Equipe', onde: ['/painel/contatos', 'Contatos do site'],
    passos: [
      'Clique em "Assumir" no contato que chegou pelo site.',
      'Converse pelo WhatsApp e marque se a pessoa realmente falou.',
      'Clique em "Virar expositor" e complete CNPJ, endereço e representante legal (é o que vai no contrato).',
    ],
    estande: ['Livre', 'O estande ainda não está preso a ninguém.'],
  },
  {
    nome: 'Proposta', quem: 'Equipe', onde: ['/painel/propostas/nova', 'Nova proposta'],
    passos: [
      'Escolha o expositor, a cota e o(s) estande(s).',
      'Confira o valor (se mudar da tabela, escreva o motivo) e monte a forma de pagamento.',
      'Envie para aprovação. Use "PDF da proposta" se quiser mandar ao cliente antes.',
    ],
    estande: ['Reservado', 'Fica segurado para esse cliente.'],
    proposta: 'Aguardando aprovação',
    obs: 'Se salvar só como rascunho, o estande fica segurado por 72 horas e depois é liberado. Proposta enviada não expira.',
  },
  {
    nome: 'Aprovação', quem: 'Administrativo', onde: ['/painel/propostas', 'Propostas'],
    passos: [
      'Em Propostas, abra a proposta "Aguardando aprovação" e confira expositor, estande, valor e parcelas.',
      'Clique em "Aprovar". Se algo estiver errado, "Recusar" com o motivo.',
    ],
    estande: ['Vendido', 'As parcelas já aparecem no Financeiro.'],
    proposta: 'Aprovada',
    obs: 'Se recusar, o estande volta a ficar livre.',
  },
  {
    nome: 'Contrato', quem: 'Administrativo', onde: ['/painel/propostas', 'Propostas'],
    passos: [
      'Na proposta aprovada, clique em "Gerar contrato (PDF)": sai no modelo do Sinduscon, já numerado.',
      'Imprima e colha as assinaturas.',
      'Com ele assinado, clique em "Registrar contrato assinado".',
    ],
    estande: ['Vendido', ''],
    proposta: 'Contrato assinado',
    obs: 'Precisou mudar algo? Use "Corrigir dados" e gere o contrato de novo: sai uma nova versão com o mesmo número.',
  },
  {
    nome: 'Financeiro', quem: 'Administrativo', onde: ['/painel/financeiro', 'Financeiro'],
    passos: [
      'Acompanhe as parcelas em "Em aberto", "Vencidas" e "A vencer".',
      'Quando o pagamento cair, clique em "Dar baixa" e confirme a data e a forma.',
      'Clique em "Recibo" para gerar o comprovante. Baixa errada: "Estornar".',
    ],
    estande: ['Vendido', ''],
    obs: 'O expositor também baixa o contrato e os recibos no portal (Expositores → abrir o expositor → "Criar acesso ao portal").',
  },
];

function Selo({ s }: { s: string }) {
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${COR[s] || 'bg-marinho/10 text-marinho'}`}>{s}</span>;
}

export function Tutorial() {
  const [i, setI] = useState(0);
  const e = ETAPAS[i];
  return (
    <>
      <Titulo sub="O caminho de toda venda, em 5 etapas. Clique em cada uma.">Como usar o sistema</Titulo>
      <ol className="grid grid-cols-5 gap-1.5 sm:gap-2" aria-label="Etapas">
        {ETAPAS.map((x, k) => (
          <li key={x.nome}>
            <button type="button" onClick={() => setI(k)} aria-current={k === i ? 'step' : undefined}
              className={`flex h-full w-full flex-col items-center gap-1.5 rounded-2xl px-1 py-3 text-center transition sm:px-3 sm:py-4 ${k === i ? 'bg-marinho text-white shadow-lg' : k < i ? 'bg-marinho/10 text-marinho' : 'bg-white text-marinho ring-1 ring-marinho/10 hover:ring-marinho/30'}`}>
              <span className={`grid h-8 w-8 place-items-center rounded-full text-sm font-bold sm:h-9 sm:w-9 ${k === i ? 'bg-laranja text-white' : 'bg-marinho/10'}`}>{k + 1}</span>
              <span className="text-[11px] font-semibold leading-tight sm:text-[15px]">{x.nome}</span>
              <span className={`hidden text-xs sm:block ${k === i ? 'text-white/60' : 'text-tinta/50'}`}>{x.quem}</span>
            </button>
          </li>
        ))}
      </ol>
      <section className="mt-4 rounded-3xl bg-white p-5 ring-1 ring-marinho/10 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-laranja-600">Etapa {i + 1} de 5 · {e.quem}</p>
            <h2 className="mt-1 font-display text-2xl font-semibold text-marinho">{e.nome}</h2>
          </div>
          <Link to={e.onde[0]} className="inline-flex h-10 items-center rounded-full bg-marinho px-4 text-sm font-semibold text-white hover:bg-marinho-900">Abrir {e.onde[1]} →</Link>
        </div>
        <div className="mt-5 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <ol className="grid content-start gap-3">
            {e.passos.map((p, k) => (
              <li key={k} className="flex gap-3 text-[16px] leading-relaxed text-tinta">
                <span className="mt-0.5 grid h-7 w-7 flex-none place-items-center rounded-full bg-laranja/15 text-sm font-bold text-laranja-600">{k + 1}</span>
                <span>{p}</span>
              </li>
            ))}
          </ol>
          <div className="grid content-start gap-3 rounded-2xl bg-creme/70 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-tinta/50">Depois desta etapa</p>
            <p className="flex flex-wrap items-center gap-2 text-sm">Estande: <Selo s={e.estande[0]} /> <span className="text-tinta/60">{e.estande[1]}</span></p>
            {e.proposta && <p className="flex flex-wrap items-center gap-2 text-sm">Proposta: <Selo s={e.proposta} /></p>}
            {e.obs && <p className="border-t border-marinho/10 pt-3 text-sm text-tinta/70">{e.obs}</p>}
          </div>
        </div>
        <div className="mt-6 flex justify-between border-t border-marinho/10 pt-4">
          <button type="button" disabled={i === 0} onClick={() => setI(i - 1)} className="text-sm font-semibold text-marinho disabled:opacity-30">← Anterior</button>
          <button type="button" disabled={i === ETAPAS.length - 1} onClick={() => setI(i + 1)} className="text-sm font-semibold text-marinho disabled:opacity-30">Próxima →</button>
        </div>
      </section>
      <section className="mt-4 grid gap-3 rounded-3xl bg-laranja/10 p-5 sm:grid-cols-[1fr_auto] sm:items-center sm:p-6">
        <div>
          <p className="font-display text-lg font-semibold text-marinho">Atalho: Venda express (dia do lançamento)</p>
          <p className="mt-1 text-[15px] text-tinta/75">Faz as etapas 1 a 4 numa tela só: cadastra o cliente, cria e aprova a proposta, marca o estande como vendido e já imprime o contrato. Depois da assinatura, abra a proposta e clique em "Registrar contrato assinado".</p>
        </div>
        <Link to="/painel/venda-express" className="inline-flex h-10 items-center justify-center rounded-full bg-laranja px-4 text-sm font-semibold text-white">Abrir Venda express →</Link>
      </section>
      <p className="mt-4 text-sm text-tinta/55">Os dados dos clientes são do Sinduscon: use só para a Construsind, não repasse e não compartilhe sua senha. Tudo fica registrado no Histórico.</p>
    </>
  );
}
