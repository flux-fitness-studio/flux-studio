-- Automatically delete chat text after 90 days (FLU-86).
create extension if not exists pg_cron with schema extensions;

create or replace function public.delete_expired_chat_logs()
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  deleted_count bigint;
begin
  delete from public.chat_log
  where created_at < now() - interval '90 days';

  get diagnostics deleted_count = row_count;
  return deleted_count;
end;
$$;

revoke all on function public.delete_expired_chat_logs() from public;
grant execute on function public.delete_expired_chat_logs() to postgres;

-- Run once nightly at 03:00 UTC.
select cron.schedule(
  'chat_log_retention',
  '0 3 * * *',
  'select public.delete_expired_chat_logs();'
);
