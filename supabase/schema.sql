-- ============================================================================
-- Simulador de Entrenamiento en Mediación (MASC México · LGMASC)
-- Esquema SQL idempotente para Supabase (PostgreSQL + pgvector + RLS)
--
-- Ejecuta este archivo completo en: Supabase Dashboard → SQL Editor → New query
-- Dimensiones de embedding: 768 (compatible con gemini-embedding-001)
-- ============================================================================

create extension if not exists pgcrypto;
create extension if not exists vector;

-- ----------------------------------------------------------------------------
-- 1. Base de conocimiento RAG (fragmentos oficiales globales + notas por usuario)
--    user_id IS NULL  => bloque oficial global (solo lectura para usuarios)
--    user_id = uid    => bloque sincronizado/subido por ese usuario
-- ----------------------------------------------------------------------------
create table if not exists public.rag_knowledge_chunks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  source_name text not null default 'base_oficial_masc_nl',
  stage integer not null default 0 check (stage between 0 and 6),
  category text not null default 'notebooklm',
  title text not null,
  content text not null,
  embedding vector(768) not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_rag_knowledge_stage
  on public.rag_knowledge_chunks (stage);

create index if not exists idx_rag_knowledge_source_user
  on public.rag_knowledge_chunks (source_name, user_id);

create index if not exists idx_rag_knowledge_embedding_hnsw
  on public.rag_knowledge_chunks
  using hnsw (embedding vector_cosine_ops);

alter table public.rag_knowledge_chunks enable row level security;

drop policy if exists "rag_knowledge_select_own_or_global" on public.rag_knowledge_chunks;
create policy "rag_knowledge_select_own_or_global"
  on public.rag_knowledge_chunks
  for select
  to authenticated
  using (user_id is null or auth.uid() = user_id);

drop policy if exists "rag_knowledge_insert_own" on public.rag_knowledge_chunks;
create policy "rag_knowledge_insert_own"
  on public.rag_knowledge_chunks
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "rag_knowledge_update_own" on public.rag_knowledge_chunks;
create policy "rag_knowledge_update_own"
  on public.rag_knowledge_chunks
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "rag_knowledge_delete_own" on public.rag_knowledge_chunks;
create policy "rag_knowledge_delete_own"
  on public.rag_knowledge_chunks
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 2. Aprendizajes y correcciones continuas enseñadas por cada usuario
-- ----------------------------------------------------------------------------
create table if not exists public.rag_learnings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  stage integer not null default 0 check (stage between 0 and 6),
  kind text not null default 'avatar_correction'
    check (kind in ('avatar_correction', 'evaluator_rule', 'rubric_note', 'style_preference')),
  title text not null,
  lesson text not null,
  source_turn_excerpt text,
  active boolean not null default true,
  embedding vector(768) not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_rag_learnings_user_active_stage
  on public.rag_learnings (user_id, active, stage);

create index if not exists idx_rag_learnings_embedding_hnsw
  on public.rag_learnings
  using hnsw (embedding vector_cosine_ops);

alter table public.rag_learnings enable row level security;

drop policy if exists "rag_learnings_select_own" on public.rag_learnings;
create policy "rag_learnings_select_own"
  on public.rag_learnings
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "rag_learnings_insert_own" on public.rag_learnings;
create policy "rag_learnings_insert_own"
  on public.rag_learnings
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "rag_learnings_update_own" on public.rag_learnings;
create policy "rag_learnings_update_own"
  on public.rag_learnings
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "rag_learnings_delete_own" on public.rag_learnings;
create policy "rag_learnings_delete_own"
  on public.rag_learnings
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 3. Función RPC de búsqueda semántica combinada (knowledge + learnings)
--    Respeta RLS mediante SECURITY INVOKER
-- ----------------------------------------------------------------------------
create or replace function public.match_rag_context(
  query_embedding vector(768),
  target_stage integer default 0,
  match_count integer default 4,
  min_similarity double precision default 0.42
)
returns table (
  id uuid,
  origin text,
  stage integer,
  category text,
  title text,
  content text,
  similarity double precision
)
language sql
stable
security invoker
as $$
  with combined as (
    select
      k.id,
      'knowledge'::text as origin,
      k.stage,
      k.category,
      k.title,
      k.content,
      (1 - (k.embedding <=> query_embedding))::double precision as similarity
    from public.rag_knowledge_chunks k
    where (k.user_id is null or k.user_id = auth.uid())
      and (target_stage = 0 or k.stage = 0 or k.stage = target_stage)

    union all

    select
      l.id,
      'learning'::text as origin,
      l.stage,
      l.kind as category,
      l.title,
      l.lesson as content,
      -- Pequeño impulso de prioridad a las correcciones enseñadas por el usuario
      least(1.0, (1 - (l.embedding <=> query_embedding)) + 0.05)::double precision as similarity
    from public.rag_learnings l
    where l.user_id = auth.uid()
      and l.active = true
      and (target_stage = 0 or l.stage = 0 or l.stage = target_stage)
  )
  select
    c.id,
    c.origin,
    c.stage,
    c.category,
    c.title,
    c.content,
    c.similarity
  from combined c
  where c.similarity >= min_similarity
  order by c.similarity desc
  limit greatest(1, least(match_count, 20));
$$;

grant execute on function public.match_rag_context(vector, integer, integer, double precision)
  to authenticated;
