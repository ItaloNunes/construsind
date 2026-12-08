import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base '/' para a Vercel (rotas /painel, /portal). Para a prévia em artefato: VITE_BASE=./ npm run build
export default defineConfig({
  plugins: [react()],
  base: process.env.VITE_BASE ?? '/',
  build: { assetsInlineLimit: 0 },
});
