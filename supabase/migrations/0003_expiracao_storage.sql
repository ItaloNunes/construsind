-- Expiração automática de reservas (pg_cron, a cada 15 min) e bucket privado de documentos.
set search_path = public;

-- Mesma regra de app/estoque.py: reserva sem proposta, ou com rascunho abandonado, expira em 72 h.
-- Proposta aguardando aprovação nunca expira.
create or replace function public.expirar_reservas() returns int
language plpgsql set search_path = public as $$
declare r record; v_prop record; v_ids uuid[]; v_id uuid; n int := 0;
begin
  for r in select * from public.reservas
           where status in ('pendente','em_atendimento') and expira_em <= now() for update skip locked loop
    v_ids := array[r.estande_id];
    if r.proposta_id is not null then
      select * into v_prop from public.propostas where id = r.proposta_id;
      if found and v_prop.status <> 'rascunho' then continue; end if;
      if found then
        update public.propostas set status = 'cancelada', motivo_recusa = 'Rascunho expirou junto com a reserva' where id = v_prop.id;
        v_ids := array_remove(array_prepend(v_prop.estande_id, v_prop.estandes_adicionais), null);
      end if;
    end if;
    update public.reservas set status = 'expirada' where id = r.id;
    foreach v_id in array v_ids loop perform public.liberar_estande_se_livre(v_id); end loop;
    insert into public.logs_auditoria (ator_nome, acao, entidade, entidade_id, descricao)
    values ('Rotina automática', 'expirar', 'reservas', r.id::text, 'Reserva expirou após 72 h sem proposta enviada');
    n := n + 1;
  end loop;
  return n;
end $$;
revoke execute on function public.expirar_reservas() from anon, authenticated, public;

create extension if not exists pg_cron;
select cron.schedule('construsind-expirar-reservas', '*/15 * * * *', $$select public.expirar_reservas()$$);

insert into storage.buckets (id, name, public, file_size_limit)
values ('documentos', 'documentos', false, 15728640)
on conflict (id) do nothing;
