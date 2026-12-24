-- Turn on Supabase's built-in scheduler (pg_cron)
create extension if not exists pg_cron with schema pg_catalog;
grant usage on schema cron to postgres;

-- The job: delete chat questions older than 90 days.
-- Returns how many rows it deleted (handy for testing).
create function public.delete_old_chat_log()
returns integer
language sql
set search_path = ''
as $$
  with deleted as (
    delete from public.chat_log
    where created_at < now() - interval '90 days'
    returning 1
  )
  select count(*)::integer from deleted;
$$;

-- Only the database itself and our server can run it
revoke execute on function public.delete_old_chat_log() from public, anon, authenticated;
grant execute on function public.delete_old_chat_log() to service_role;

-- The alarm clock: every day at 08:00 UTC (2am in Puerto Escondido)
select cron.schedule(
  'delete-old-chat-log',
  '0 8 * * *',
  $$ select public.delete_old_chat_log(); $$
);