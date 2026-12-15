-- The bouncer: count one question for this visitor this hour, unless they're at the limit.
-- Returns true = allowed and counted, false = limit hit (nothing changes).
create function public.use_question(p_visitor_id text, p_limit integer)
returns boolean
language plpgsql
set search_path = ''
as $$
begin
  insert into public.chat_usage_hourly (visitor_id, hour_start, question_count)
  values (p_visitor_id, date_trunc('hour', now()), 1)
  on conflict (visitor_id, hour_start)
  do update set question_count = public.chat_usage_hourly.question_count + 1
  where public.chat_usage_hourly.question_count < p_limit;

  return found;
end;
$$;

-- The till: add what one answer cost to this month's total.
create function public.add_ai_spend(p_cost_usd numeric)
returns void
language sql
set search_path = ''
as $$
  insert into public.ai_spend_monthly (month_start, spent_usd)
  values (date_trunc('month', now())::date, p_cost_usd)
  on conflict (month_start)
  do update set spent_usd = public.ai_spend_monthly.spent_usd + excluded.spent_usd;
$$;

-- Lock them: only our server can call these
revoke execute on function public.use_question(text, integer) from public, anon, authenticated;
revoke execute on function public.add_ai_spend(numeric) from public, anon, authenticated;
grant execute on function public.use_question(text, integer) to service_role;
grant execute on function public.add_ai_spend(numeric) to service_role;
