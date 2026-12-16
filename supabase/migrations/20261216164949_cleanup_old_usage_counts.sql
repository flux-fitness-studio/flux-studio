-- Daily clean-up now also removes old per-visitor counts (FLU-87 review):
-- the limit only needs the current hour, so anything older than a day goes.
create or replace function public.delete_old_chat_log()
returns integer
language sql
set search_path = ''
as $$
  delete from public.chat_usage_hourly
  where hour_start < now() - interval '1 day';

  delete from public.chat_report_top_questions
  where month_start < (now() - interval '90 days')::date;

  with deleted as (
    delete from public.chat_log
    where created_at < now() - interval '90 days'
    returning 1
  )
  select count(*)::integer from deleted;
$$;