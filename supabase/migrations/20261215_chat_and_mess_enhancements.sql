-- HostelFit AI Migration: Conversation Memory & Multiple Mess Menus
-- Safe, additive migration preserving all existing user data.

create table if not exists public.chat_conversations (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.users(id) on delete cascade,
  title text not null default 'New Conversation',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.chat_messages (
  id uuid primary key default uuid_generate_v4(),
  conversation_id uuid not null references public.chat_conversations(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  source text,
  created_at timestamptz not null default now()
);

alter table public.mess_menus
  add column if not exists is_active boolean not null default true;

alter table public.chat_conversations enable row level security;
alter table public.chat_messages enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where tablename = 'chat_conversations' and policyname = 'Users manage own chat conversations'
  ) then
    create policy "Users manage own chat conversations"
      on public.chat_conversations for all
      using (auth.uid() = user_id)
      with check (auth.uid() = user_id);
  end if;

  if not exists (
    select 1 from pg_policies
    where tablename = 'chat_messages' and policyname = 'Users manage own chat messages'
  ) then
    create policy "Users manage own chat messages"
      on public.chat_messages for all
      using (auth.uid() = user_id)
      with check (auth.uid() = user_id);
  end if;
end $$;
