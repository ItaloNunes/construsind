# Construsind 2027 — Frontend (landing page)

Primeira etapa da plataforma nova: a landing page pública da feira.
As próximas etapas (CRM de expositores, propostas, contratos e financeiro) entram neste mesmo projeto.

## Stack
React 18 + Vite + TypeScript + Tailwind · Framer Motion (transições) · Lenis (rolagem suave) · fontes Outfit e Inter.

## Rodar no seu computador (PowerShell)
```powershell
cd "C:\Users\italo\OneDrive\Desktop\FEIRA CONSTRUSIND\plataforma\frontend"
npm install
npm run dev
```
Abra http://localhost:5173

Antes de publicar: `npm run build` (roda o typecheck e gera a pasta `dist`).

## Onde mudar o conteúdo
Todos os textos, números, programação e cotas ficam em `src/data/feira.ts`.

## Estrutura
```
src/
  data/feira.ts          conteúdo oficial (tirado da apresentação 2027)
  lib/                   formatação BR, envio de leads, hooks (contagem, rolagem)
  components/            navegação, abertura animada e peças visuais (títulos, contadores, skyline)
  sections/              cada bloco da página: Hero, Feira, Números, Planta, Programação,
                         Cotas, Marca (amplificação, SEMPAT, cultura), Galeria, Contato, Rodapé
public/img, public/logos imagens otimizadas (webp) e logos com fundo transparente
```

## Formulário "Quero expor"
Valida nome, empresa, celular e e-mail; tem antispam (campo invisível + tempo mínimo).
- Sem backend: guarda o contato no navegador e mostra um protocolo (modo prévia).
- Com `VITE_API_URL` definido (arquivo `.env`): envia para `POST {VITE_API_URL}/publico/leads`, que será a porta de entrada do CRM.

## Variáveis (`.env`)
```
VITE_API_URL=https://seu-backend.onrender.com
VITE_PAINEL_URL=/login
```
