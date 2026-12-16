import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ehAdmin, useSessao } from '../sessao';
import { Titulo } from '../ui';

type Etapa = { id: string; titulo: string; tela?: [string, string]; resumo: string; passos: string[]; dica?: string; so_admin?: boolean };

const ETAPAS: Etapa[] = [
  {
    id: 'visao', titulo: 'O caminho de uma venda', resumo: 'Todo estande vendido passa por estas etapas, nesta ordem:',
    passos: [
      'O interessado chega pelo site (planta, WhatsApp ou formulário) e aparece em Contatos do site.',
      'Alguém da equipe assume o contato, conversa e transforma em Expositor.',
      'Faz a Proposta (estande, cota, valor e forma de pagamento) e envia para aprovação.',
      'O administrativo aprova: o estande fica vendido e as parcelas vão para o Financeiro.',
      'Gera o contrato em PDF, imprime, colhe a assinatura e registra o contrato assinado.',
      'O Financeiro acompanha as parcelas, dá baixa nos pagamentos e emite os recibos.',
    ],
    dica: 'No dia do lançamento, a Venda express faz as etapas 2 a 5 de uma vez só.',
  },
  {
    id: 'contatos', titulo: 'Contatos do site', tela: ['/painel/contatos', 'Abrir Contatos do site'],
    resumo: 'Todo mundo que deixou nome e WhatsApp no site. Ninguém se perde, mesmo quem desistiu antes de mandar mensagem.',
    passos: [
      'Use os filtros verdes: "Reservas pela planta" (escolheu estande), "Botão do WhatsApp" (quis só conversar) e "WhatsApp a conferir".',
      'Em "WhatsApp a conferir", compare com as conversas do WhatsApp da secretaria e marque "Sim, conversou" ou "Não chegou". Quem não chegou é o primeiro a ser chamado.',
      'Clique em "Assumir" para ficar responsável pelo contato. O telefone completo aparece para quem assume.',
      'Quando a conversa avançar, clique em "Virar expositor": o cadastro já vem preenchido com o que a pessoa informou.',
      'Se não tiver interesse, use "Descartar".',
    ],
    dica: 'Se a pessoa pedir para apagar os dados dela, use "Apagar dados (LGPD)". Não dá para desfazer.',
  },
  {
    id: 'expositores', titulo: 'Expositores', tela: ['/painel/expositores', 'Abrir Expositores'],
    resumo: 'O cadastro de cada empresa ou pessoa que vai expor. É daqui que saem os dados do contrato.',
    passos: [
      'Clique em "Novo expositor" ou chegue aqui pelo "Virar expositor" de um contato.',
      'Preencha com cuidado CNPJ (ou CPF), razão social, endereço e o representante legal com CPF: é exatamente o que vai no contrato.',
      'Dentro do expositor você vê as propostas dele e pode gerar o acesso ao portal, onde ele baixa contrato e recibos.',
    ],
  },
  {
    id: 'estandes', titulo: 'Estandes', tela: ['/painel/estandes', 'Abrir Estandes'],
    resumo: 'A situação de cada um dos 90 estandes: livre, reservado, vendido ou bloqueado.',
    passos: [
      'No sistema os estandes aparecem como A-01 a A-54 e B-01 a B-36. Na planta e no contrato eles são 01 a 90 (B-01 é o 55).',
      'Clique em um estande livre e em "Fazer proposta com este estande" para começar a venda a partir dele.',
      'O administrativo pode "Bloquear" um estande que não deve ser vendido e "Liberar" depois.',
    ],
  },
  {
    id: 'propostas', titulo: 'Propostas', tela: ['/painel/propostas', 'Abrir Propostas'],
    resumo: 'É a negociação: estande, cota, valor e como o cliente vai pagar.',
    passos: [
      'Clique em "Nova proposta", escolha o expositor, a cota e o estande (dá para incluir mais de um).',
      'O valor vem da tabela da cota. Se for diferente, o sistema pede o motivo, e desconto especial depende do administrativo.',
      'Monte o pagamento: à vista, entrada, parcelas no boleto, cartão, PIX ou condição especial. O botão "Modelo 30% + 3x" monta o mais comum.',
      'Pode "Salvar rascunho" e continuar depois. Quando estiver certo, envie para aprovação.',
      'Use "PDF da proposta" para mandar a proposta ao cliente antes de fechar.',
    ],
  },
  {
    id: 'aprovacao', titulo: 'Aprovação e contrato', tela: ['/painel/propostas', 'Abrir a fila de aprovação'], so_admin: true,
    resumo: 'Só o administrativo aprova. É a aprovação que transforma a proposta em venda.',
    passos: [
      'Em Propostas, clique em "Fila de aprovação" e abra cada proposta pendente.',
      'Confira expositor, estande, valor e parcelas. Clique em "Aprovar" (ou "Recusar" explicando o motivo).',
      'Ao aprovar, o estande fica vendido e as parcelas entram no Financeiro automaticamente.',
      'Clique em "Gerar contrato (PDF)": ele sai no modelo oficial do Sinduscon, com número próprio. Imprima e colha as assinaturas.',
      'Com o contrato assinado em mãos, clique em "Registrar contrato assinado".',
    ],
    dica: 'Se algo mudar depois, use "Corrigir dados" na proposta e gere o contrato de novo: ele sai como nova versão, com o mesmo número.',
  },
  {
    id: 'express', titulo: 'Venda express (dia do lançamento)', tela: ['/painel/venda-express', 'Abrir Venda express'], so_admin: true,
    resumo: 'Para vender na hora, com o cliente na sua frente. Uma tela só, e o contrato sai pronto para assinar.',
    passos: [
      'Toque nos estandes livres na planta (pode escolher mais de um).',
      'Cliente novo: digite o CNPJ e clique em "Buscar" para puxar os dados da Receita. Confira e complete o representante legal e o CPF dele.',
      'Escolha a cota. O valor se calcula sozinho; se mudar, escreva o motivo.',
      'Toque no pagamento combinado (PIX à vista, Cartão, Boleto 4x ou Entrada + 3x) ou monte uma condição especial.',
      'Clique em "Fechar venda e imprimir contrato". O contrato abre numa aba nova para imprimir.',
      'Se a aba não abrir, use "Imprimir contrato de novo". Depois clique em "Nova venda".',
    ],
    dica: 'Deixe o computador ligado à impressora e com internet garantida (roteador ou celular como ponto de acesso).',
  },
  {
    id: 'financeiro', titulo: 'Financeiro', tela: ['/painel/financeiro', 'Abrir Financeiro'],
    resumo: 'Todas as parcelas a receber, com vencimento e situação.',
    passos: [
      'Use os filtros "Em aberto", "Vencidas" e "A vencer" para saber quem cobrar. A aba "Reservas ativas" mostra os estandes segurados.',
      'Quando o pagamento cair, clique em "Dar baixa", informe a data e a forma, e "Confirmar baixa".',
      'Clique em "Recibo" para gerar o recibo daquela parcela. O expositor também consegue baixar pelo portal.',
      'Baixa feita por engano: use "Estornar".',
    ],
  },
  {
    id: 'admin', titulo: 'Usuários, cotas e histórico', tela: ['/painel/usuarios', 'Abrir Usuários'], so_admin: true,
    resumo: 'Configurações que só o administrativo vê.',
    passos: [
      'Usuários: "Novo acesso" cria o login de alguém da equipe. A senha inicial é o telefone; no primeiro acesso a pessoa cria a própria senha e aceita o termo de sigilo.',
      'Se alguém esquecer a senha, use "Redefinir senha".',
      'Cotas e pagamentos: valores e itens de cada cota e as formas de pagamento aceitas.',
      'Histórico: tudo o que foi feito no sistema, por quem e quando.',
    ],
  },
  {
    id: 'cuidados', titulo: 'Cuidados com os dados (LGPD)',
    resumo: 'Os dados dos clientes são do Sinduscon. Ao entrar no sistema você aceitou o termo de sigilo.',
    passos: [
      'Use os dados só para o trabalho da Construsind. Não copie listas nem repasse para ninguém.',
      'Não compartilhe sua senha. Cada pessoa tem o próprio login e tudo fica registrado no Histórico.',
      'Saia do sistema ("Sair", no menu) quando usar um computador que não é seu.',
    ],
  },
];

export function Tutorial() {
  const { usuario } = useSessao();
  const adm = ehAdmin(usuario);
  const etapas = ETAPAS.filter((e) => adm || !e.so_admin);
  const [aberta, setAberta] = useState<string>('visao');
  return (
    <>
      <Titulo sub="Como o sistema funciona, do primeiro contato ao recibo. Volte aqui sempre que precisar.">Como usar o sistema</Titulo>
      <nav className="mb-5 flex flex-wrap gap-2" aria-label="Etapas do tutorial">
        {etapas.map((e, i) => (
          <a key={e.id} href={`#${e.id}`} onClick={() => setAberta(e.id)} className={`rounded-full px-3.5 py-1.5 text-sm ${aberta === e.id ? 'bg-marinho text-white' : 'bg-white ring-1 ring-marinho/10 hover:ring-marinho/30'}`}>
            {i + 1}. {e.titulo.split(' (')[0]}
          </a>
        ))}
      </nav>
      <ol className="grid gap-3">
        {etapas.map((e, i) => {
          const on = aberta === e.id;
          return (
            <li key={e.id} id={e.id} className="scroll-mt-24 overflow-hidden rounded-2xl bg-white ring-1 ring-marinho/10">
              <button type="button" onClick={() => setAberta(on ? '' : e.id)} aria-expanded={on} className="flex w-full items-center gap-4 p-5 text-left">
                <span className={`grid h-10 w-10 flex-none place-items-center rounded-full font-display text-lg font-semibold ${on ? 'bg-laranja text-white' : 'bg-creme text-marinho'}`}>{i + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-lg font-semibold text-marinho">{e.titulo}</span>
                  <span className="block text-sm text-tinta/60">{e.resumo}</span>
                </span>
                <span className={`text-xl text-tinta/40 transition ${on ? 'rotate-180' : ''}`} aria-hidden="true">⌄</span>
              </button>
              {on && (
                <div className="border-t border-marinho/10 px-5 pb-5 pt-4 sm:pl-[76px]">
                  <ol className="grid gap-2.5">
                    {e.passos.map((p, k) => (
                      <li key={k} className="flex gap-3 text-[15px] leading-relaxed text-tinta">
                        <span className="mt-0.5 grid h-6 w-6 flex-none place-items-center rounded-full bg-marinho/10 text-xs font-bold text-marinho">{k + 1}</span>
                        <span>{p}</span>
                      </li>
                    ))}
                  </ol>
                  {e.dica && <p className="mt-4 rounded-xl bg-laranja/10 px-4 py-3 text-sm text-tinta"><strong className="text-laranja-600">Dica:</strong> {e.dica}</p>}
                  <div className="mt-4 flex flex-wrap gap-2">
                    {e.tela && <Link to={e.tela[0]} className="inline-flex h-10 items-center rounded-full bg-marinho px-4 text-sm font-semibold text-white hover:bg-marinho-900">{e.tela[1]} →</Link>}
                    {i < etapas.length - 1 && <a href={`#${etapas[i + 1].id}`} onClick={() => setAberta(etapas[i + 1].id)} className="inline-flex h-10 items-center rounded-full px-4 text-sm font-semibold text-marinho ring-1 ring-marinho/15 hover:ring-marinho/40">Próxima etapa</a>}
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </>
  );
}
