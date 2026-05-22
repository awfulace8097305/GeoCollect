create table if not exists public.players (
  id uuid primary key references auth.users(id) on delete cascade,
  game_state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.players enable row level security;

drop policy if exists "Players can read their own game" on public.players;
create policy "Players can read their own game"
  on public.players
  for select
  using (auth.uid() = id);

drop policy if exists "Players can insert their own game" on public.players;
create policy "Players can insert their own game"
  on public.players
  for insert
  with check (auth.uid() = id);

drop policy if exists "Players can update their own game" on public.players;
create policy "Players can update their own game"
  on public.players
  for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Optional: enable this table for Supabase Realtime if you use multi-tab sync.
-- alter publication supabase_realtime add table public.players;
