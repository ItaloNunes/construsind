import { useEffect } from 'react';
import { FEIRA } from './data/feira';

const CONTROLADOR = {
  nome: 'Sindicato das Indústrias da Construção Civil de Mossoró (Sinduscon Oeste RN)',
  cnpj: '40.772.410/0001-75',
  email: 'secretaria@sindusconmossoro.com.br',
};

const ATUALIZADA = '15 de dezembro de 2026';

function Bloco({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-marinho/10 pt-8">
      <h2 className="font-display text-2xl font-semibold text-marinho">{titulo}</h2>
      <div className="mt-3 space-y-3 text-[16px] leading-relaxed text-tinta/80">{children}</div>
    </section>
  );
}

export default function Privacidade() {
  useEffect(() => { window.scrollTo(0, 0); document.title = 'Política de privacidade · Construsind 2027'; }, []);
  return (
    <main className="min-h-screen bg-creme text-tinta">
      <header className="bg-marinho-950 text-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-5 py-5">
          <a href="/" className="text-sm font-semibold hover:underline">← Voltar ao site da Construsind</a>
        </div>
        <div className="mx-auto max-w-3xl px-5 pb-12 pt-6">
          <p className="text-sm font-semibold text-laranja">Construsind 2027</p>
          <h1 className="mt-2 font-display text-[clamp(32px,5vw,48px)] font-semibold leading-tight">Política de privacidade</h1>
          <p className="mt-3 text-white/70">Como tratamos os dados que você informa no site, de acordo com a Lei Geral de Proteção de Dados (Lei 13.709/2018). Atualizada em {ATUALIZADA}.</p>
        </div>
      </header>

      <div className="mx-auto grid max-w-3xl gap-8 px-5 py-12">
        <Bloco titulo="Quem é responsável pelos seus dados">
          <p>O controlador dos dados é o {CONTROLADOR.nome}, CNPJ {CONTROLADOR.cnpj}, com sede na Av. João da Escóssia, nº 3375, sala 4, bairro Nova Betânia, Mossoró/RN, realizador e responsável pela comercialização da Construsind.</p>
          <p>A plataforma do site e do painel é desenvolvida e mantida por um prestador de tecnologia contratado, que trata os dados só para operar o sistema, seguindo as instruções do Sinduscon.</p>
        </Bloco>

        <Bloco titulo="Quais dados coletamos">
          <ul className="list-disc space-y-1.5 pl-5">
            <li><strong>Formulário de participação:</strong> nome, empresa ou instituição, celular (WhatsApp), e-mail, cota de interesse e a mensagem que você escrever.</li>
            <li><strong>Reserva pela planta:</strong> nome, celular (WhatsApp), empresa (opcional) e os estandes escolhidos.</li>
            <li><strong>Dados técnicos de segurança:</strong> uma versão cifrada do endereço de internet (não guardamos o IP em si) e o tipo de navegador, usados só para barrar robôs e envios abusivos.</li>
            <li><strong>Expositores com contrato:</strong> os dados da empresa e do responsável necessários para proposta, contrato, cobrança e recibos.</li>
          </ul>
        </Bloco>

        <Bloco titulo="Para que usamos">
          <ul className="list-disc space-y-1.5 pl-5">
            <li>Responder ao seu pedido de contato ou de reserva e apresentar as condições de participação.</li>
            <li>Preparar propostas, contratos, cobranças e recibos de quem fecha participação.</li>
            <li>Proteger o site contra fraudes e envios automáticos.</li>
          </ul>
          <p>Não vendemos seus dados e não os usamos para publicidade de terceiros.</p>
        </Bloco>

        <Bloco titulo="Base legal">
          <p>Tratamos os dados para atender a um pedido seu, como procedimento preliminar a um contrato (art. 7º, V, da LGPD), para cumprir obrigações legais e fiscais (art. 7º, II) e, nos dados técnicos de segurança, pelo legítimo interesse de proteger o site (art. 7º, IX).</p>
        </Bloco>

        <Bloco titulo="Com quem compartilhamos">
          <ul className="list-disc space-y-1.5 pl-5">
            <li><strong>Equipe comercial e secretaria executiva do Sinduscon</strong>, para atender você.</li>
            <li><strong>Serviços de hospedagem e banco de dados</strong> (Render e Supabase), que guardam as informações com acesso restrito e conexão criptografada.</li>
            <li><strong>WhatsApp:</strong> quando você escolhe continuar pelo WhatsApp, a conversa segue as regras de privacidade do próprio WhatsApp.</li>
          </ul>
          <p>Alguns desses serviços podem armazenar dados fora do Brasil, com as garantias previstas na LGPD.</p>
        </Bloco>

        <Bloco titulo="Por quanto tempo guardamos">
          <ul className="list-disc space-y-1.5 pl-5">
            <li><strong>Contatos que não viraram participação:</strong> até 12 meses depois do envio. Depois disso, os dados pessoais são apagados.</li>
            <li><strong>Propostas, contratos e pagamentos:</strong> pelo prazo exigido pela legislação fiscal e civil (em geral, 5 anos).</li>
          </ul>
        </Bloco>

        <Bloco titulo="Cookies">
          <p>O site da feira não usa cookies de publicidade nem de rastreamento. O painel e a área do expositor guardam no seu navegador apenas o necessário para manter você conectado, e essa informação some quando você sai da conta.</p>
        </Bloco>

        <Bloco titulo="Seus direitos">
          <p>Você pode, a qualquer momento e sem custo, pedir para confirmar se tratamos seus dados, acessar, corrigir, receber uma cópia, apagar dados desnecessários ou tratados em desconformidade, saber com quem foram compartilhados e revogar um consentimento (art. 18 da LGPD). Também pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD).</p>
        </Bloco>

        <Bloco titulo="Como falar com a gente">
          <p>Envie seu pedido para <a className="font-semibold text-marinho underline" href={`mailto:${CONTROLADOR.email}`}>{CONTROLADOR.email}</a> ou fale com a secretaria executiva pelo WhatsApp <a className="font-semibold text-marinho underline" href={`https://wa.me/${FEIRA.whatsapp}`} target="_blank" rel="noreferrer">{FEIRA.telefone}</a>. Respondemos em até 15 dias.</p>
        </Bloco>
      </div>
    </main>
  );
}
