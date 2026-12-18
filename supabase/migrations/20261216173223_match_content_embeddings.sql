-- Search: given a question's embedding, return the closest content rows.
-- English and Spanish are searched together, with no language filter (DECISIONS.md).
create function match_content_embeddings(
  query_embedding extensions.vector(1536),
  match_count int
)
returns table (
  id bigint,
  source_id text,
  source_type text,
  language text,
  title text,
  content text,
  similarity float
)
language sql stable
set search_path = ''
as $$
  select
    ce.id,
    ce.source_id,
    ce.source_type,
    ce.language,
    ce.title,
    ce.content,
    1 - (ce.embedding operator(extensions.<=>) query_embedding) as similarity
  from public.content_embeddings ce
  order by ce.embedding operator(extensions.<=>) query_embedding
  limit match_count;
$$;

-- Only the server key may call it, like the table itself
revoke execute on function match_content_embeddings from public, anon, authenticated;
grant execute on function match_content_embeddings to service_role;