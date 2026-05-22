create table if not exists public.player_entitlements (
  user_id uuid primary key references auth.users (id) on delete cascade,
  geopass_plus_active boolean not null default false,
  stripe_customer_id text unique,
  stripe_checkout_session_id text,
  activated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.stripe_event_log (
  event_id text primary key,
  event_type text not null,
  processed_at timestamptz not null default now()
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists player_entitlements_set_updated_at on public.player_entitlements;
create trigger player_entitlements_set_updated_at
before update on public.player_entitlements
for each row
execute function public.set_updated_at();

alter table public.player_entitlements enable row level security;

drop policy if exists "Users can view own entitlement" on public.player_entitlements;
create policy "Users can view own entitlement"
on public.player_entitlements
for select
to authenticated
using (auth.uid() = user_id);

drop policy if exists "Users cannot write entitlement" on public.player_entitlements;
create policy "Users cannot write entitlement"
on public.player_entitlements
for all
to authenticated
using (false)
with check (false);
