-- Top questions now also ignore repeated spaces inside the question
-- (FLU-94 review), so "when is  spin?" and "When is spin?" count as one.
create or replace function public.build_monthly_chat_report(
  p_month date default (date_trunc('month', now()) - interval '1 month')::date
)
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_start timestamptz := p_month;
  v_end   timestamptz := p_month + interval '1 month';
begin
  -- Running it twice for the same month replaces that month's report
  delete from public.chat_report_monthly where month_start = p_month;
  delete from public.chat_report_topics where month_start = p_month;
  delete from public.chat_report_top_questions where month_start = p_month;

  -- Totals and languages
  insert into public.chat_report_monthly (month_start, total_questions, english, spanish)
  select p_month,
         count(*),
         count(*) filter (where page_language = 'en'),
         count(*) filter (where page_language = 'es')
  from public.chat_log
  where created_at >= v_start and created_at < v_end;

  -- Topics: the library content each answer used
  insert into public.chat_report_topics (month_start, topic, title, answers)
  select p_month, ce.source_type, coalesce(ce.title, '(untitled)'), count(distinct cl.id)
  from public.chat_log cl
  cross join lateral unnest(cl.embedding_ids) as used(embedding_id)
  join public.content_embeddings ce on ce.id = used.embedding_id
  where cl.created_at >= v_start and cl.created_at < v_end
  group by ce.source_type, coalesce(ce.title, '(untitled)');

  -- Top 20 questions, word for word, ignoring capitals and extra spaces
  -- (at the ends and inside)
  insert into public.chat_report_top_questions (month_start, question, times_asked)
  select p_month, q.question, count(*)
  from public.chat_log cl
  cross join lateral (
    select lower(regexp_replace(trim(cl.question), '\s+', ' ', 'g')) as question
  ) q
  where cl.created_at >= v_start and cl.created_at < v_end
  group by q.question
  order by count(*) desc
  limit 20;
end;
$$;