-- Construsind — estrutura base do banco (feira, estandes, CRM, propostas, financeiro, auditoria).
-- Só o backend (service role) acessa: RLS ligado em todas as tabelas e nenhuma policy para anon/authenticated.

create extension if not exists pgcrypto;
set search_path = public;

-- ---------------------------------------------------------------- utilidades
create or replace function public.tg_atualizado_em() returns trigger
language plpgsql set search_path = public as $$ begin new.atualizado_em := now(); return new; end $$;

-- ---------------------------------------------------------------- edições da feira
create table public.edicoes (
  id                uuid primary key default gen_random_uuid(),
  slug              text not null unique,                 -- ex.: construsind-2027
  nome              text not null,
  ano               int  not null,
  data_inicio       date not null,
  data_fim          date not null,
  local             text,
  cidade            text,
  vendas_bloqueadas boolean not null default false,       -- visível, mas corretor não vende
  planta            jsonb not null default '{}'::jsonb,   -- largura, altura, decoração, imagem de fundo
  ativa             boolean not null default true,
  criado_em         timestamptz not null default now(),
  atualizado_em     timestamptz not null default now(),
  check (data_fim >= data_inicio)
);

-- ---------------------------------------------------------------- catálogo de cotas
create table public.cotas (
  id            uuid primary key default gen_random_uuid(),
  edicao_id     uuid not null references public.edicoes(id) on delete cascade,
  perfil        text not null check (perfil in ('expositor','instituicao')),
  nome          text not null,                            -- Ouro, Prata...
  valor         numeric(12,2) not null check (valor >= 0),
  inclui_estande boolean not null default true,
  itens         jsonb not null default '[]'::jsonb,       -- [{texto, incluso}]
  ordem         int not null default 0,
  ativa         boolean not null default true,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (edicao_id, perfil, nome)
);

create table public.cotas_precos_historico (
  id          uuid primary key default gen_random_uuid(),
  cota_id     uuid not null references public.cotas(id) on delete cascade,
  valor_anterior numeric(12,2) not null,
  valor_novo  numeric(12,2) not null,
  vigencia_de timestamptz,
  vigencia_ate timestamptz not null default now(),
  origem      text,                                       -- manual, campanha, importação
  alterado_por uuid,
  criado_em   timestamptz not null default now()
);

-- ---------------------------------------------------------------- estandes
create table public.estandes (
  id                uuid primary key default gen_random_uuid(),
  edicao_id         uuid not null references public.edicoes(id) on delete cascade,
  codigo            text not null,                         -- A-01
  piso              text not null default 'inferior' check (piso in ('inferior','superior','externa')),
  setor             text,                                  -- Bloco A, Bloco B, Decor, Rua...
  area_m2           numeric(8,2) not null default 9,
  status            text not null default 'disponivel' check (status in ('disponivel','reservado','vendido','bloqueado')),
  poligono          jsonb,                                 -- pontos na planta
  poligono_definido boolean not null default false,
  observacoes       text,
  criado_em         timestamptz not null default now(),
  atualizado_em     timestamptz not null default now(),
  unique (edicao_id, codigo)
);
create index on public.estandes (edicao_id, status);

-- ---------------------------------------------------------------- usuários do painel (login próprio, sem Supabase Auth)
create table public.usuarios (
  id                 uuid primary key default gen_random_uuid(),
  nome               text not null,
  usuario            text not null unique,                 -- login
  senha_hash         text not null,                        -- bcrypt
  senha_customizada  boolean not null default false,       -- false = ainda com a senha inicial
  papel              text not null check (papel in ('corretor','admin','sinduscon','developer')),
  ativo              boolean not null default true,
  telefone           text,
  email              text,
  cpf_cnpj           text,
  banco              text,
  agencia            text,
  conta              text,
  pix                text,
  tentativas_falhas  int not null default 0,
  bloqueado_ate      timestamptz,
  ultimo_acesso_em   timestamptz,
  criado_em          timestamptz not null default now(),
  atualizado_em      timestamptz not null default now()
);
-- papel 'developer' só é atribuído direto no banco (o backend recusa pela API).

-- ---------------------------------------------------------------- expositores (empresas e instituições)
create table public.expositores (
  id              uuid primary key default gen_random_uuid(),
  tipo            text not null default 'expositor' check (tipo in ('expositor','instituicao')),
  tipo_pessoa     text not null default 'pj' check (tipo_pessoa in ('pf','pj')),
  razao_social    text not null,                           -- ou nome completo quando PF
  nome_fantasia   text,
  documento       text,                                    -- CNPJ (14) ou CPF (11), só dígitos
  segmento        text,
  contato_nome    text,
  contato_cargo   text,
  telefone        text,
  email           text,
  endereco        jsonb not null default '{}'::jsonb,
  representante   jsonb not null default '{}'::jsonb,      -- nome, CPF, RG, cargo do representante legal
  corretor_id     uuid references public.usuarios(id),
  origem          text,                                    -- landing, indicação, edição anterior...
  observacoes     text,
  criado_em       timestamptz not null default now(),
  atualizado_em   timestamptz not null default now()
);
create unique index expositores_documento_unico on public.expositores (documento) where documento is not null;
create index on public.expositores (corretor_id);

-- acesso do próprio expositor ao portal (contrato, parcelas, documentos)
create table public.expositor_acessos (
  id                uuid primary key default gen_random_uuid(),
  expositor_id      uuid not null references public.expositores(id) on delete cascade,
  login             text not null unique,                  -- e-mail ou CNPJ
  senha_hash        text not null,
  senha_customizada boolean not null default false,
  ativo             boolean not null default true,
  tentativas_falhas int not null default 0,
  bloqueado_ate     timestamptz,
  ultimo_acesso_em  timestamptz,
  criado_em         timestamptz not null default now()
);

-- ---------------------------------------------------------------- leads (formulário da landing page)
create table public.leads (
  id             uuid primary key default gen_random_uuid(),
  protocolo      text not null unique,
  edicao_id      uuid references public.edicoes(id),
  nome           text not null,
  empresa        text not null,
  telefone       text not null,
  email          text not null,
  perfil         text not null check (perfil in ('expositor','instituicao')),
  cota_interesse text not null default 'indefinida' check (cota_interesse in ('ouro','prata','indefinida')),
  mensagem       text,
  status         text not null default 'novo' check (status in ('novo','em_contato','convertido','descartado')),
  corretor_id    uuid references public.usuarios(id),
  expositor_id   uuid references public.expositores(id),
  ip_hash        text,                                     -- para limite por IP, sem guardar o IP
  user_agent     text,
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now()
);
create index on public.leads (status, criado_em desc);

-- ---------------------------------------------------------------- formas de pagamento (lista editável pelo admin)
create table public.meios_pagamento (
  codigo     text primary key,                             -- pix, ted, boleto, cheque, dinheiro, cartao, permuta...
  nome       text not null,
  ativo      boolean not null default true,
  ordem      int not null default 0
);

-- ---------------------------------------------------------------- reservas
create table public.reservas (
  id              uuid primary key default gen_random_uuid(),
  edicao_id       uuid not null references public.edicoes(id),
  estande_id      uuid not null references public.estandes(id),
  expositor_id    uuid references public.expositores(id),
  lead_id         uuid references public.leads(id),
  corretor_id     uuid references public.usuarios(id),
  status          text not null default 'pendente'
                  check (status in ('pendente','em_atendimento','confirmada','cancelada','expirada')),
  expira_em       timestamptz not null default now() + interval '72 hours',
  proposta_id     uuid,                                    -- FK adicionada abaixo
  preco_congelado jsonb not null default '{}'::jsonb,      -- cota e valor de tabela no momento da reserva
  motivo_cancelamento text,
  criado_em       timestamptz not null default now(),
  atualizado_em   timestamptz not null default now()
);
create index on public.reservas (estande_id) where status in ('pendente','em_atendimento','confirmada');
create index on public.reservas (expira_em) where status in ('pendente','em_atendimento');

-- ---------------------------------------------------------------- propostas
create sequence public.propostas_numero_seq;

create table public.propostas (
  id                    uuid primary key default gen_random_uuid(),
  numero                int  not null default nextval('public.propostas_numero_seq'),
  versao                int  not null default 1,
  edicao_id             uuid not null references public.edicoes(id),
  estande_id            uuid references public.estandes(id),      -- principal (instituição pode não ter)
  estandes_adicionais   uuid[] not null default '{}',
  expositor_id          uuid not null references public.expositores(id),
  corretor_id           uuid references public.usuarios(id),
  cota_id               uuid references public.cotas(id),
  valor_tabela          numeric(12,2) not null,            -- tabela da época, gravada na proposta
  valor_proposto        numeric(12,2) not null check (valor_proposto >= 0),
  status                text not null default 'rascunho'
                        check (status in ('rascunho','aguardando_aprovacao','aprovada','enviada','aceita','recusada','cancelada')),
  forma_pagamento       jsonb not null default '{}'::jsonb, -- plano estruturado (componentes que somam o valor)
  resumo_pagamento      text,                               -- gerado: "Entrada R$ 3.000,00 + 6x de R$ 2.000,00"
  dados_cadastro        jsonb not null default '{}'::jsonb,
  documentos_completos_em timestamptz,
  desconto_valor        numeric(12,2),
  desconto_motivo       text,
  desconto_aprovado_por uuid references public.usuarios(id),
  desconto_aprovado_em  timestamptz,
  numero_contrato       int,
  contrato_externo      boolean not null default false,
  aprovada_por          uuid references public.usuarios(id),
  aprovada_em           timestamptz,
  motivo_recusa         text,
  criado_em             timestamptz not null default now(),
  atualizado_em         timestamptz not null default now(),
  unique (numero, versao)
);
create index on public.propostas (status);
create index on public.propostas (expositor_id);
create index on public.propostas using gin (estandes_adicionais);

alter table public.reservas
  add constraint reservas_proposta_fk foreign key (proposta_id) references public.propostas(id);

create table public.propostas_versoes (
  id           uuid primary key default gen_random_uuid(),
  proposta_id  uuid not null references public.propostas(id) on delete cascade,
  versao       int not null,
  dados        jsonb not null,                              -- foto completa da proposta naquela versão
  alteracoes   jsonb not null default '[]'::jsonb,          -- [{campo, antes, depois}]
  motivo       text,
  criado_por   uuid references public.usuarios(id),
  criado_em    timestamptz not null default now(),
  unique (proposta_id, versao)
);

-- ---------------------------------------------------------------- financeiro: parcelas a receber
create table public.parcelas (
  id            uuid primary key default gen_random_uuid(),
  proposta_id   uuid not null references public.propostas(id) on delete cascade,
  numero        int not null,
  descricao     text not null,                              -- Entrada, Parcela 2/6, Permuta...
  meio          text not null references public.meios_pagamento(codigo),
  valor         numeric(12,2) not null check (valor > 0),
  vencimento    date not null,
  status        text not null default 'aberta' check (status in ('aberta','paga','cancelada')),
  pago_em       date,
  valor_pago    numeric(12,2),
  comprovante_path text,                                    -- caminho no Storage (bucket privado)
  baixado_por   uuid references public.usuarios(id),
  observacao    text,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (proposta_id, numero)
);
create index on public.parcelas (vencimento) where status = 'aberta';

-- ---------------------------------------------------------------- documentos anexados
create table public.documentos (
  id            uuid primary key default gen_random_uuid(),
  proposta_id   uuid references public.propostas(id) on delete cascade,
  expositor_id  uuid references public.expositores(id) on delete cascade,
  tipo          text not null check (tipo in ('contrato_social','cartao_cnpj','rg','cpf','comprovante_endereco',
                                              'procuracao','comprovante_pagamento','contrato_assinado','logo','outro')),
  nome_arquivo  text not null,
  caminho       text not null,                              -- Storage
  tamanho_bytes bigint,
  enviado_por   text,                                       -- usuário do painel, expositor ou link público
  criado_em     timestamptz not null default now(),
  check (proposta_id is not null or expositor_id is not null)
);

-- ---------------------------------------------------------------- contratos
create table public.contrato_numeracao (
  edicao_id     uuid primary key references public.edicoes(id) on delete cascade,
  ultimo_numero int not null default 0
);

create table public.contratos_emissoes (
  id           uuid primary key default gen_random_uuid(),
  proposta_id  uuid not null references public.propostas(id) on delete cascade,
  numero       int not null,
  versao       int not null,
  caminho_pdf  text not null,
  emitido_por  uuid references public.usuarios(id),
  criado_em    timestamptz not null default now(),
  unique (proposta_id, versao)
);

-- Dá o próximo número de contrato da edição na primeira emissão; reemissão mantém o número.
create or replace function public.atribuir_numero_contrato(p_proposta uuid) returns int
language plpgsql set search_path = public as $$
declare v_edicao uuid; v_num int;
begin
  select edicao_id, numero_contrato into v_edicao, v_num
    from public.propostas where id = p_proposta for update;
  if v_edicao is null then raise exception 'Proposta % não encontrada', p_proposta; end if;
  if v_num is not null then return v_num; end if;

  insert into public.contrato_numeracao (edicao_id) values (v_edicao) on conflict do nothing;
  update public.contrato_numeracao set ultimo_numero = ultimo_numero + 1
   where edicao_id = v_edicao returning ultimo_numero into v_num;
  update public.propostas set numero_contrato = v_num where id = p_proposta;
  return v_num;
end $$;

-- ---------------------------------------------------------------- estoque atômico
-- Reserva vários estandes de uma vez: ou todos mudam para 'reservado', ou nenhum.
create or replace function public.travar_estandes(p_ids uuid[]) returns boolean
language plpgsql set search_path = public as $$
declare v_qtd int;
begin
  update public.estandes set status = 'reservado'
   where id = any(p_ids) and status = 'disponivel';
  get diagnostics v_qtd = row_count;
  if v_qtd <> coalesce(array_length(p_ids,1),0) then
    raise exception 'ESTANDE_INDISPONIVEL' using hint = 'Algum estande acabou de ser reservado por outra pessoa.';
  end if;
  return true;
end $$;

-- Volta o estande para disponível só se ninguém mais o segura (reserva ou proposta viva).
create or replace function public.liberar_estande_se_livre(p_id uuid) returns boolean
language plpgsql set search_path = public as $$
begin
  if exists (select 1 from public.reservas
              where estande_id = p_id and status in ('pendente','em_atendimento','confirmada'))
     or exists (select 1 from public.propostas
              where status in ('rascunho','aguardando_aprovacao','aprovada','enviada','aceita')
                and (estande_id = p_id or p_id = any(estandes_adicionais))) then
    return false;
  end if;
  update public.estandes set status = 'disponivel' where id = p_id and status in ('reservado','vendido');
  return true;
end $$;

-- ---------------------------------------------------------------- auditoria
create table public.logs_auditoria (
  id           bigint generated always as identity primary key,
  criado_em    timestamptz not null default now(),
  ator_id      uuid,
  ator_nome    text not null,                               -- 'Manutenção (banco)' para mudanças diretas
  ator_papel   text,
  acao         text not null,                               -- criar, editar, aprovar, cancelar...
  entidade     text not null,
  entidade_id  text,
  descricao    text not null,                               -- frase legível em português
  detalhes     jsonb not null default '{}'::jsonb           -- antes/depois
);
create index on public.logs_auditoria (entidade, entidade_id);
create index on public.logs_auditoria (criado_em desc);

-- ---------------------------------------------------------------- gatilhos de atualizado_em
do $$
declare t text;
begin
  foreach t in array array['edicoes','cotas','estandes','usuarios','expositores','leads','reservas','propostas','parcelas'] loop
    execute format('create trigger %I before update on public.%I for each row execute function public.tg_atualizado_em()', t || '_atualizado_em', t);
  end loop;
end $$;

-- ---------------------------------------------------------------- segurança: RLS em tudo, sem policies
do $$
declare r record;
begin
  for r in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', r.tablename);
  end loop;
end $$;

revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke execute on all functions in schema public from anon, authenticated, public;
grant execute on all functions in schema public to service_role;
