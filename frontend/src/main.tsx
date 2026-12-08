import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/outfit';
import '@fontsource-variable/inter';
import './styles/index.css';
import App from './App';
import Landing from './Landing';

// Na prévia (build com VITE_BASE=./) só existe a landing; no site real entram painel e portal.
const Raiz = import.meta.env.BASE_URL === './' ? Landing : App;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Raiz />
  </StrictMode>,
);
