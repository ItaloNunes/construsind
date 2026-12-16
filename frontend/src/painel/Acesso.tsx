import { motion } from 'framer-motion';
import { useState, type FormEvent, type KeyboardEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { logo } from '../lib/formato';
import { Skyline } from '../components/ui';
import { api } from './api';
import { useSessao } from './sessao';
import { Botao, Campo, entrada, Erro } from './ui';

function CampoSenha({ valor, onChange, id, autoComplete }: { valor: string; onChange: (v: string) => void; id: string; autoComplete: string }) {
  const [ver, setVer] = useState(false);
  const [caps, setCaps] = useState(false);
  const tecla = (e: KeyboardEvent<HTMLInputElement>) => setCaps(e.getModifierState('CapsLock'));
  return (
    <div>
      <div className="relative">
        <input id={id} type={ver ? 'text' : 'password'} className={`${entrada} pr-20`} value={valor} onChange={(e) => onChange(e.target.value)} onKeyUp={tecla} onKeyDown={tecla} autoComplete={autoComplete} required />
        <button type="button" onClick={() => setVer((v) => !v)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg px-2 py-1 text-sm text-marinho/70 hover:bg-marinho/5">{ver ? 'Ocultar' : 'Mostrar'}</button>
      </div>
      {caps && <p className="mt-1 text-sm text-amber-600">Caps Lock está ligado.</p>}
    </div>
  );
}

function Moldura({ children, titulo, sub }: { children: React.ReactNode; titulo: string; sub: string }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_520px]">
      <div className="relative hidden overflow-hidden bg-marinho-950 lg:block">
        <img src={`${import.meta.env.BASE_URL}img/feira-corredor.webp`} alt="" className="absolute inset-0 h-full w-full object-cover opacity-40" />
        <div className="absolute inset-0 bg-gradient-to-t from-marinho-950 via-marinho-950/40" />
        <div className="absolute bottom-16 left-14 right-14 text-white">
          <img src={logo('logo-construsind-noite')} alt="Construsind 2027" className="h-16 w-auto" />
          <p className="mt-6 max-w-md font-display text-4xl font-semibold leading-tight">O setor se encontra. <span className="text-laranja">Os negócios acontecem.</span></p>
        </div>
        <Skyline className="absolute inset-x-0 bottom-0 h-12 w-full" predios={50} />
      </div>
      <div className="flex items-center justify-center bg-creme px-6 py-12">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="w-full max-w-sm">
          <img src={logo('logo-construsind')} alt="Construsind 2027" className="mb-8 h-12 w-auto lg:hidden" />
          <h1 className="font-display text-3xl font-semibold text-marinho">{titulo}</h1>
          <p className="mt-2 text-tinta/60">{sub}</p>
          <div className="mt-8">{children}</div>
        </motion.div>
      </div>
    </div>
  );
}

export function Login() {
  const { usuario, entrar } = useSessao();
  const nav = useNavigate();
  const [u, setU] = useState('');
  const [s, setS] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  if (usuario) return <Navigate to="/painel" replace />;
  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setErro(''); setEnviando(true);
    try { await entrar(u, s); nav('/painel'); } catch (er: any) { setErro(er.message); } finally { setEnviando(false); }
  };
  return (
    <Moldura titulo="Entrar no painel" sub="Equipe comercial, financeiro e Sinduscon.">
      <form onSubmit={enviar} className="space-y-4">
        <Campo rotulo="Usuário"><input className={entrada} value={u} onChange={(e) => setU(e.target.value)} autoComplete="username" autoCapitalize="none" required /></Campo>
        <Campo rotulo="Senha"><CampoSenha id="senha" valor={s} onChange={setS} autoComplete="current-password" /></Campo>
        <Erro msg={erro} />
        <Botao className="w-full" variante="laranja" disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</Botao>
        <p className="text-center text-sm text-tinta/50">Esqueceu a senha? Peça ao administrador para redefinir.</p>
      </form>
      <a href="/portal" className="mt-8 block text-center text-sm text-marinho underline-offset-4 hover:underline">Sou expositor: acessar o portal</a>
    </Moldura>
  );
}

export function PrimeiroAcesso() {
  const { usuario, atualizar, sair } = useSessao();
  const [atual, setAtual] = useState('');
  const [nova, setNova] = useState('');
  const [conf, setConf] = useState('');
  const [sigilo, setSigilo] = useState(false);
  const [cad, setCad] = useState({ nome: usuario?.nome || '', cpf_cnpj: usuario?.cpf_cnpj || '', telefone: usuario?.telefone || '', email: usuario?.email || '', pix: usuario?.pix || '', banco: usuario?.banco || '', agencia: usuario?.agencia || '', conta: usuario?.conta || '' });
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  if (!usuario) return <Navigate to="/login" replace />;
  if (usuario.senha_customizada && usuario.cadastro_completo) return <Navigate to="/painel" replace />;
  const trocar = !usuario.senha_customizada;

  const enviarSenha = async (e: FormEvent) => {
    e.preventDefault(); setErro('');
    if (nova !== conf) return setErro('A confirmação não bate com a nova senha.');
    setEnviando(true);
    try { await api('/auth/trocar-senha', { corpo: { senha_atual: atual, nova_senha: nova } }); await atualizar(); } catch (er: any) { setErro(er.message); } finally { setEnviando(false); }
  };
  const enviarCadastro = async (e: FormEvent) => {
    e.preventDefault(); setErro(''); setEnviando(true);
    try { await api('/auth/completar-cadastro', { corpo: { ...cad, aceite_sigilo: sigilo } }); await atualizar(); } catch (er: any) { setErro(er.message); } finally { setEnviando(false); }
  };
  const c = (k: keyof typeof cad) => ({ value: cad[k], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setCad({ ...cad, [k]: e.target.value }) });

  return trocar ? (
    <Moldura titulo="Crie sua senha" sub="No primeiro acesso, troque a senha inicial por uma só sua.">
      <form onSubmit={enviarSenha} className="space-y-4">
        <Campo rotulo="Senha atual (a que você recebeu)"><CampoSenha id="a" valor={atual} onChange={setAtual} autoComplete="current-password" /></Campo>
        <Campo rotulo="Nova senha" dica="Pelo menos 8 caracteres, com letras e números."><CampoSenha id="n" valor={nova} onChange={setNova} autoComplete="new-password" /></Campo>
        <Campo rotulo="Repita a nova senha"><CampoSenha id="c" valor={conf} onChange={setConf} autoComplete="new-password" /></Campo>
        <Erro msg={erro} />
        <Botao className="w-full" variante="laranja" disabled={enviando}>Salvar senha</Botao>
        <button type="button" onClick={sair} className="w-full text-sm text-tinta/50 hover:text-tinta">Sair</button>
      </form>
    </Moldura>
  ) : (
    <Moldura titulo="Complete seu cadastro" sub="Precisamos destes dados para registrar suas vendas e pagar sua comissão.">
      <form onSubmit={enviarCadastro} className="space-y-3">
        <Campo rotulo="Nome completo"><input className={entrada} {...c('nome')} required /></Campo>
        <div className="grid grid-cols-2 gap-3">
          <Campo rotulo="CPF ou CNPJ"><input className={entrada} {...c('cpf_cnpj')} inputMode="numeric" required /></Campo>
          <Campo rotulo="Celular"><input className={entrada} {...c('telefone')} inputMode="tel" required /></Campo>
        </div>
        <Campo rotulo="E-mail"><input className={entrada} {...c('email')} type="email" /></Campo>
        <Campo rotulo="Chave PIX" dica="Ou preencha banco e conta abaixo."><input className={entrada} {...c('pix')} /></Campo>
        <div className="grid grid-cols-3 gap-3">
          <Campo rotulo="Banco"><input className={entrada} {...c('banco')} /></Campo>
          <Campo rotulo="Agência"><input className={entrada} {...c('agencia')} /></Campo>
          <Campo rotulo="Conta"><input className={entrada} {...c('conta')} /></Campo>
        </div>
        <label className="flex items-start gap-3 rounded-xl bg-creme/70 p-3 text-sm leading-snug text-tinta/80">
          <input type="checkbox" required className="mt-0.5 h-4 w-4 flex-none accent-laranja" checked={sigilo} onChange={(e) => setSigilo(e.target.checked)} />
          <span>Concordo em usar os dados de contatos e expositores só para o trabalho da Construsind, não copiar nem repassar para terceiros e seguir a <a href="/privacidade" target="_blank" className="font-semibold underline">política de privacidade</a>.</span>
        </label>
        <Erro msg={erro} />
        <Botao className="w-full" variante="laranja" disabled={enviando}>Salvar e entrar</Botao>
      </form>
    </Moldura>
  );
}
