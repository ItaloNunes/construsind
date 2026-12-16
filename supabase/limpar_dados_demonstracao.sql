-- Construsind 2027 · apaga TODOS os dados de demonstração antes de começar a usar de verdade.
-- Rode no Supabase: SQL Editor → New query → cole tudo → Run.
--
-- APAGA: contatos do site (leads), expositores e acessos ao portal, propostas e versões,
--        parcelas, reservas, documentos, contratos emitidos, numeração de contrato,
--        histórico (logs) e os corretores de demonstração (rafael.demo, juliana.demo).
-- MANTÉM: usuários reais (italo, gabriela.vilela, melissa.marques), edição, cotas e preços,
--         formas de pagamento e os 90 estandes (voltam todos para "livre"; bloqueados continuam bloqueados).
-- Não dá para desfazer.

begin;

truncate table
  public.documentos,
  public.contratos_emissoes,
  public.parcelas,
  public.propostas_versoes,
  public.reservas,
  public.propostas,
  public.expositor_acessos,
  public.leads,
  public.expositores,
  public.contrato_numeracao,
  public.logs_auditoria
restart identity;

-- numeração das propostas volta a começar do 1
alter sequence public.propostas_numero_seq restart with 1;

-- estandes vendidos ou reservados na demonstração voltam a ficar livres
update public.estandes set status = 'disponivel', atualizado_em = now()
 where status in ('vendido', 'reservado');

-- corretores de demonstração
delete from public.usuarios where usuario in ('rafael.demo', 'juliana.demo');

commit;

-- Conferência (tudo deve dar 0, e estandes livres = 90 menos os bloqueados):
select 'contatos' as tabela, count(*) from public.leads
union all select 'expositores', count(*) from public.expositores
union all select 'propostas', count(*) from public.propostas
union all select 'parcelas', count(*) from public.parcelas
union all select 'contratos', count(*) from public.contratos_emissoes
union all select 'estandes livres', count(*) from public.estandes where status = 'disponivel'
union all select 'usuários', count(*) from public.usuarios;
