-- Questions per visitor per hour (for the per-visitor limit)
create table chat_usage_hourly (
  visitor_id     text not null,
  hour_start     timestamptz not null,
  question_count integer not null default 0,
  primary key (visitor_id, hour_start)
);

-- Money spent on the AI per month (for the monthly cap)
create table ai_spend_monthly (
  month_start date primary key,
  spent_usd   numeric(10, 6) not null default 0
);

-- Lock both tables, same as FLU-80: only the server can use them
alter table chat_usage_hourly enable row level security;
alter table ai_spend_monthly enable row level security;
grant select, insert, update, delete on chat_usage_hourly, ai_spend_monthly to service_role;