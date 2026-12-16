-- ===== The three report tables =====

-- Totals per month (kept long-term: counts only)
create table public.chat_report_monthly (
  month_start     date primary key,
  total_questions integer not null,
  english         integer not null,
  spanish         integer not null,
  created_at      timestamptz not null default now()
);

-- Which content answers used most (kept long-term: counts only)
create table public.chat_report_topics (
  month_start date not null,
  topic       text not null,     -- class, price, faq...
  title       text not null,     -- e.g. "Bike & Beats"
  answers     integer not null,
  primary key (month_start, topic, title)
);

-- The real top questions (deleted after 90 days, like chat_log)
create table public.chat_report_top_questions (
  month_start date not null,
  question    text not null,
  times_asked integer not null,
  created_at  timestamptz not null default now(),
  primary key (month_start, question)
);

alter table public.chat_report_monthly enable row level security;
alter table public.chat_report_topics enable row level security;
alter table public.chat_report_top_questions enable row level security;
grant select, insert, update, delete
  on public.chat_report_monthly, public.chat_report_topics, public.chat_report_top_questions
  to service_role;

-- ===== The job that fills them for one month =====
-- With no month given, it does last month.
create function public.build_monthly_chat_report(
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

  -- Top 20 questions, word for word (ignoring capitals and extra spaces)
  insert into public.chat_report_top_questions (month_start, question, times_asked)
  select p_month, lower(trim(question)), count(*)
  from public.chat_log
  where created_at >= v_start and created_at < v_end
  group by lower(trim(question))
  order by count(*) desc
  limit 20;
end;
$$;

revoke execute on function public.build_monthly_chat_report(date) from public, anon, authenticated;
grant execute on function public.build_monthly_chat_report(date) to service_role;

-- ===== Daily clean-up now also removes old report questions =====
create or replace function public.delete_old_chat_log()
returns integer
language sql
set search_path = ''
as $$
  delete from public.chat_report_top_questions
  where month_start < (now() - interval '90 days')::date;

  with deleted as (
    delete from public.chat_log
    where created_at < now() - interval '90 days'
    returning 1
  )
  select count(*)::integer from deleted;
$$;

-- ===== Monthly alarm: the 1st of each month, 08:00 UTC (2am Puerto Escondido) =====
select cron.schedule(
  'monthly-chat-report',
  '0 8 1 * *',
  $$ select public.build_monthly_chat_report(); $$
);
