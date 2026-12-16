import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Landing from './Landing';
import Privacidade from './Privacidade';
import { ProvedorSessao } from './painel/sessao';
import { Carregando, ProvedorAvisos } from './painel/ui';

// O painel só é baixado quando alguém entra nele: a landing continua leve.
const Login = lazy(() => import('./painel/Acesso').then((m) => ({ default: m.Login })));
const PrimeiroAcesso = lazy(() => import('./painel/Acesso').then((m) => ({ default: m.PrimeiroAcesso })));
const Layout = lazy(() => import('./painel/Layout'));
const Portal = lazy(() => import('./painel/Portal'));
const C = () => import('./painel/telas/Comercial');
const P = () => import('./painel/telas/Propostas');
const G = () => import('./painel/telas/Gestao');
const VisaoGeral = lazy(() => C().then((m) => ({ default: m.VisaoGeral })));
const Contatos = lazy(() => C().then((m) => ({ default: m.Contatos })));
const Expositores = lazy(() => C().then((m) => ({ default: m.Expositores })));
const Estandes = lazy(() => C().then((m) => ({ default: m.Estandes })));
const Propostas = lazy(() => P().then((m) => ({ default: m.Propostas })));
const Tutorial = lazy(() => import('./painel/telas/Tutorial').then((m) => ({ default: m.Tutorial })));
const VendaExpress = lazy(() => import('./painel/telas/VendaExpress').then((m) => ({ default: m.VendaExpress })));
const NovaProposta = lazy(() => P().then((m) => ({ default: m.NovaProposta })));
const DetalheProposta = lazy(() => P().then((m) => ({ default: m.DetalheProposta })));
const Financeiro = lazy(() => G().then((m) => ({ default: m.Financeiro })));
const Usuarios = lazy(() => G().then((m) => ({ default: m.Usuarios })));
const Configuracoes = lazy(() => G().then((m) => ({ default: m.Configuracoes })));
const Historico = lazy(() => G().then((m) => ({ default: m.Historico })));

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL.startsWith('/') ? import.meta.env.BASE_URL : '/'}>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/privacidade" element={<Privacidade />} />
        <Route path="*" element={
          <ProvedorAvisos>
            <ProvedorSessao>
              <Suspense fallback={<Carregando />}>
                <Routes>
                  <Route path="/login" element={<Login />} />
                  <Route path="/primeiro-acesso" element={<PrimeiroAcesso />} />
                  <Route path="/portal" element={<Portal />} />
                  <Route path="/painel" element={<Layout />}>
                    <Route index element={<VisaoGeral />} />
                    <Route path="contatos" element={<Contatos />} />
                    <Route path="expositores" element={<Expositores />} />
                    <Route path="estandes" element={<Estandes />} />
                    <Route path="propostas" element={<Propostas />} />
                    <Route path="propostas/nova" element={<NovaProposta />} />
                    <Route path="venda-express" element={<VendaExpress />} />
                    <Route path="como-usar" element={<Tutorial />} />
                    <Route path="propostas/:id" element={<DetalheProposta />} />
                    <Route path="financeiro" element={<Financeiro />} />
                    <Route path="usuarios" element={<Usuarios />} />
                    <Route path="configuracoes" element={<Configuracoes />} />
                    <Route path="historico" element={<Historico />} />
                  </Route>
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Suspense>
            </ProvedorSessao>
          </ProvedorAvisos>
        } />
      </Routes>
    </BrowserRouter>
  );
}
