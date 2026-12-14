-- Turn on pgvector, which adds the "vector" column type
create extension if not exists vector;

-- The library: one row per Sanity document per language
create table content_embeddings (
  id          bigint generated always as identity primary key,
  source_id   text not null,
  source_type text not null,
  language    text not null check (language in ('en', 'es')),
  title       text,
  content     text not null,
  embedding   vector(1536) not null,
  fts         tsvector generated always as (
                to_tsvector(
                  case when language = 'es' then 'spanish'::regconfig
                       else 'english'::regconfig end,
                  coalesce(title, '') || ' ' || content
                )
              ) stored,
  updated_at  timestamptz not null default now(),
  unique (source_id, language)
);

create index on content_embeddings using gin (fts);


-- The diary: one row per question asked
create table chat_log (
  id              bigint generated always as identity primary key,
  created_at      timestamptz not null default now(),
  conversation_id uuid not null,
  page_language   text not null check (page_language in ('en', 'es')),
  question        text not null,
  answer          text not null,
  embedding_ids   bigint[],
  model           text not null
);

-- Lock both tables: only the server key can read or write
alter table content_embeddings enable row level security;
alter table chat_log enable row level security;
grant select, insert, update, delete on content_embeddings, chat_log to service_role;