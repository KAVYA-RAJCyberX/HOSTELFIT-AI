-- HostelFit AI Migration: pgvector RAG Knowledge Base & Private Storage
-- Safe, additive migration preserving all existing user tables and data.

-- 1. Enable pgvector extension
create extension if not exists vector;

-- 2. Shared Knowledge Documents (Food education, hostel hacks, exercise guidance)
create table if not exists public.knowledge_documents (
  id uuid primary key default uuid_generate_v4(),
  title text not null,
  category text not null, -- 'indian_food' | 'hostel_food' | 'nutrition_edu' | 'exercise' | 'mess_guide'
  source_label text not null,
  is_verified boolean not null default true,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);

-- 3. Text Chunks with pgvector embeddings (1536 dims for text-embedding-3-small)
create table if not exists public.knowledge_chunks (
  id uuid primary key default uuid_generate_v4(),
  document_id uuid not null references public.knowledge_documents(id) on delete cascade,
  chunk_index integer not null,
  content text not null,
  embedding vector(1536),
  token_count integer not null default 0,
  created_at timestamptz not null default now()
);

-- Vector similarity index (IVFFlat / HNSW)
create index if not exists idx_knowledge_chunks_embedding
  on public.knowledge_chunks
  using hnsw (embedding vector_cosine_ops);

-- 4. Timetable events table (if normalizing imported timetable slots)
create table if not exists public.timetable_events (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.users(id) on delete cascade,
  day_of_week text not null,
  subject text not null,
  event_type text not null default 'lecture',
  start_time text not null,
  end_time text not null,
  location text,
  source_file_path text,
  created_at timestamptz not null default now()
);

alter table public.knowledge_documents enable row level security;
alter table public.knowledge_chunks enable row level security;
alter table public.timetable_events enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where tablename = 'knowledge_documents' and policyname = 'Authenticated read knowledge_documents'
  ) then
    create policy "Authenticated read knowledge_documents"
      on public.knowledge_documents for select
      using (true);
  end if;

  if not exists (
    select 1 from pg_policies
    where tablename = 'knowledge_chunks' and policyname = 'Authenticated read knowledge_chunks'
  ) then
    create policy "Authenticated read knowledge_chunks"
      on public.knowledge_chunks for select
      using (true);
  end if;

  if not exists (
    select 1 from pg_policies
    where tablename = 'timetable_events' and policyname = 'Users manage own timetable_events'
  ) then
    create policy "Users manage own timetable_events"
      on public.timetable_events for all
      using (auth.uid() = user_id)
      with check (auth.uid() = user_id);
  end if;
end $$;

-- 5. Semantic similarity search RPC for pgvector
create or replace function public.match_knowledge_chunks(
  query_embedding vector(1536),
  match_threshold float default 0.55,
  match_count int default 4
)
returns table (
  id uuid,
  document_id uuid,
  title text,
  category text,
  source_label text,
  content text,
  similarity float
)
language sql stable
as $$
  select
    kc.id,
    kc.document_id,
    kd.title,
    kd.category,
    kd.source_label,
    kc.content,
    1 - (kc.embedding <=> query_embedding) as similarity
  from public.knowledge_chunks kc
  join public.knowledge_documents kd on kd.id = kc.document_id
  where kc.embedding is not null
    and 1 - (kc.embedding <=> query_embedding) >= match_threshold
  order by kc.embedding <=> query_embedding
  limit match_count;
$$;
