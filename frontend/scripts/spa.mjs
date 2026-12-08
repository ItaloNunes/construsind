// Depois do build: copia o index.html para as rotas do painel e para 404.html,
// assim links diretos e F5 funcionam em hospedagem estática (Render).
import { copyFileSync, mkdirSync } from 'node:fs';
const rotas = ['login', 'primeiro-acesso', 'portal', 'painel', 'painel/contatos', 'painel/expositores', 'painel/estandes', 'painel/propostas',
  'painel/propostas/nova', 'painel/financeiro', 'painel/usuarios', 'painel/configuracoes', 'painel/historico'];
for (const r of rotas) { mkdirSync(`dist/${r}`, { recursive: true }); copyFileSync('dist/index.html', `dist/${r}/index.html`); }
copyFileSync('dist/index.html', 'dist/404.html');
console.log(`SPA: ${rotas.length} rotas + 404.html`);
