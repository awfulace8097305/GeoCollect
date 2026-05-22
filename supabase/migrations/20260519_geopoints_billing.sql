create table if not exists public.stripe_checkout_grants (
  session_id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  purchase_type text not null,
  granted_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.stripe_checkout_grants enable row level security;

drop policy if exists "Users can view own checkout grants" on public.stripe_checkout_grants;
create policy "Users can view own checkout grants"
on public.stripe_checkout_grants
for select
to authenticated
using (auth.uid() = user_id);

drop policy if exists "Users cannot write checkout grants" on public.stripe_checkout_grants;
create policy "Users cannot write checkout grants"
on public.stripe_checkout_grants
for all
to authenticated
using (false)
with check (false);
