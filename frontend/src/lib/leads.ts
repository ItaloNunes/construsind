// Envio do formulário "Quero expor". Na próxima etapa este lead entra direto no CRM.
// Com VITE_API_URL definido, envia para o backend (POST /publico/leads).
// Sem backend (prévia), guarda no navegador para não perder o teste.

export type Lead = {
  nome: string;
  empresa: string;
  telefone: string;
  email: string;
  perfil: 'expositor' | 'instituicao';
  cota: 'ouro' | 'prata' | 'indefinida';
  mensagem: string;
  // Antispam: campo invisível que pessoas não preenchem e tempo de preenchimento.
  site: string;
  tempo_ms: number;
};

export type Resultado = { ok: true; protocolo: string } | { ok: false; erro: string };

const emailOk = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.trim());

export function validar(l: Lead): Record<string, string> {
  const e: Record<string, string> = {};
  if (l.nome.trim().split(/\s+/).length < 2) e.nome = 'Escreva seu nome e sobrenome.';
  if (l.empresa.trim().length < 2) e.empresa = 'Diga o nome da empresa ou instituição.';
  const tel = l.telefone.replace(/\D/g, '');
  if (tel.length < 10 || tel.length > 11) e.telefone = 'Informe o celular com DDD, por exemplo (84) 99999-9999.';
  if (!emailOk(l.email)) e.email = 'Confira o e-mail: ele precisa ter @ e domínio.';
  return e;
}

export async function enviarLead(l: Lead): Promise<Resultado> {
  if (l.site) return { ok: true, protocolo: '—' }; // robô: finge sucesso e descarta
  if (l.tempo_ms < 3000) return { ok: false, erro: 'Foi rápido demais. Confira os dados e envie de novo.' };

  const api = import.meta.env.VITE_API_URL;
  if (api) {
    try {
      const r = await fetch(`${api.replace(/\/$/, '')}/publico/leads`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(l),
      });
      const corpo = await r.json().catch(() => ({}));
      if (!r.ok) return { ok: false, erro: corpo.detail || 'Não conseguimos registrar agora. Tente de novo em instantes.' };
      return { ok: true, protocolo: corpo.protocolo ?? '' };
    } catch {
      return { ok: false, erro: 'A conexão falhou. Verifique a internet e tente de novo.' };
    }
  }

  await new Promise((r) => setTimeout(r, 900));
  const protocolo = `CS27-${Date.now().toString(36).toUpperCase().slice(-6)}`;
  try {
    const k = 'construsind.leads';
    const lista = JSON.parse(localStorage.getItem(k) || '[]');
    lista.push({ ...l, protocolo, criado_em: new Date().toISOString() });
    localStorage.setItem(k, JSON.stringify(lista));
  } catch { /* navegador sem armazenamento: segue sem guardar */ }
  return { ok: true, protocolo };
}
