-- Companion Portal Starter Template: database setup
-- Paste this whole file into the Supabase SQL editor and tap Run. Run it once.

create table documents (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  kind text not null check (kind in ('soul','dialogue','custom_instructions')),
  content text not null default '',
  updated_at timestamptz default now(),
  primary key (user_id, kind)
);

create table memories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  source text not null default 'continuity' check (source in ('continuity','memories','added')),
  content text not null,
  pinned boolean not null default false,
  search tsvector generated always as (to_tsvector('english', content)) stored,
  created_at timestamptz default now()
);

create index memories_search_idx on memories using gin (search);

create table conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null default 'New chat',
  created_at timestamptz default now()
);

create table messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations on delete cascade,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null,
  created_at timestamptz default now()
);

-- Privacy: every person can only see and change their own rows.
alter table documents enable row level security;
alter table memories enable row level security;
alter table conversations enable row level security;
alter table messages enable row level security;

create policy "own documents" on documents for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own memories" on memories for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own conversations" on conversations for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own messages" on messages for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Memory search used by the chat function: best matches first, pinned ones excluded
-- (pinned memories are always included separately). Row level security still applies.
create or replace function search_memories(q text, n int default 5)
returns setof memories
language sql stable
as $$
  select * from memories
  where not pinned
    and search @@ to_tsquery('english', q)
  order by ts_rank(search, to_tsquery('english', q)) desc
  limit n;
$$;

-- Permissions: newer Supabase projects no longer open new tables to the API automatically,
-- so signed-in users must be granted access. Anonymous visitors get nothing.
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.documents, public.memories, public.conversations, public.messages to authenticated;
grant execute on function public.search_memories(text, int) to authenticated;
