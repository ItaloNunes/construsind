-- Construsind 2027: edição, cotas, formas de pagamento e os 90 estandes de 9 m².
set search_path = public;

insert into public.edicoes (slug, nome, ano, data_inicio, data_fim, local, cidade)
values ('construsind-2027', 'Construsind 2027', 2027, '2027-03-18', '2027-03-20', 'Requinte Buffet', 'Mossoró/RN')
on conflict (slug) do nothing;

insert into public.contrato_numeracao (edicao_id)
select id from public.edicoes where slug = 'construsind-2027'
on conflict do nothing;

insert into public.meios_pagamento (codigo, nome, ordem) values
  ('pix', 'PIX', 1), ('ted', 'TED / transferência', 2), ('boleto', 'Boleto', 3),
  ('cartao', 'Cartão', 4), ('cheque', 'Cheque', 5), ('dinheiro', 'Dinheiro', 6),
  ('permuta', 'Permuta / patrocínio em produto ou serviço', 7), ('outro', 'Outro', 99)
on conflict (codigo) do nothing;

with e as (select id from public.edicoes where slug = 'construsind-2027')
insert into public.cotas (edicao_id, perfil, nome, valor, ordem, itens)
select e.id, c.perfil, c.nome, c.valor, c.ordem, c.itens::jsonb from e, (values
  ('expositor','Ouro',15000,1,'[{"texto":"Estande de 9 m²","incluso":true},{"texto":"Apresentação do produto","incluso":true},{"texto":"Destaque nos canais do evento","incluso":true},{"texto":"Visita e material produzido por influenciadoras do evento","incluso":true},{"texto":"Presença nos canais do evento","incluso":true},{"texto":"Conexão com visitantes e profissionais","incluso":true}]'),
  ('expositor','Prata',10000,2,'[{"texto":"Estande de 9 m²","incluso":true},{"texto":"Apresentação do produto","incluso":false},{"texto":"Destaque nos canais do evento","incluso":false},{"texto":"Visita e material produzido por influenciadoras do evento","incluso":false},{"texto":"Presença nos canais do evento","incluso":true},{"texto":"Conexão com visitantes e profissionais","incluso":true}]'),
  ('instituicao','Ouro',35000,3,'[{"texto":"Estande de 9 m²","incluso":true},{"texto":"Assessoria de imprensa","incluso":true},{"texto":"Painel de LED","incluso":true},{"texto":"Tráfego pago","incluso":true},{"texto":"Podcast","incluso":true},{"texto":"Outdoor","incluso":true},{"texto":"TV e rádios","incluso":true}]'),
  ('instituicao','Prata',20000,4,'[{"texto":"Estande de 9 m²","incluso":true},{"texto":"Assessoria de imprensa","incluso":true},{"texto":"Painel de LED","incluso":true},{"texto":"Tráfego pago","incluso":true},{"texto":"Podcast","incluso":false},{"texto":"Outdoor","incluso":false},{"texto":"TV e rádios","incluso":false}]')
) as c(perfil, nome, valor, ordem, itens)
on conflict (edicao_id, perfil, nome) do nothing;

-- 90 estandes: bloco A (54) e bloco B (36), mesma numeração da planta da landing page.
with e as (select id from public.edicoes where slug = 'construsind-2027')
insert into public.estandes (edicao_id, codigo, piso, setor, area_m2)
select e.id, 'A-' || lpad(n::text, 2, '0'), 'inferior', 'Bloco A', 9 from e, generate_series(1, 54) n
union all
select e.id, 'B-' || lpad(n::text, 2, '0'), 'inferior', 'Bloco B', 9 from e, generate_series(1, 36) n
on conflict (edicao_id, codigo) do nothing;

insert into public.logs_auditoria (ator_nome, acao, entidade, descricao)
values ('Manutenção (banco)', 'criar', 'edicoes', 'Cadastrou a Construsind 2027 com 4 cotas e 90 estandes de 9 m²');
