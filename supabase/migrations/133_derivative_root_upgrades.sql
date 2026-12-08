-- 133 (Ralf, Dec 8 2026): Derivative to Root upgrade.
--
-- A Derivative Account holder can open their own Root-level account (Root,
-- Adpro or FSBO) in any market, from inside their Mapsite. They either keep
-- their Derivative status under their Root Account in the home market (two
-- FAST Codes) or give it up (only the new FAST Code stays active).
--
-- One row per upgrade request. The new FAST Code is reserved in fast_codes
-- when the request is made; the row moves to 'completed' after payment.
-- Written only by server actions with the service role. No public policies.
-- Additive: no existing table or row changes.

create table if not exists public.derivative_root_upgrades (
  id uuid primary key default gen_random_uuid(),
  derivative_fast_code text not null
    check (derivative_fast_code = lower(btrim(derivative_fast_code)) and derivative_fast_code <> ''),
  derivative_mapsite_id uuid references public.mapsites(id) on delete set null,
  root_fast_code text
    check (root_fast_code is null or root_fast_code = lower(btrim(root_fast_code))),
  mode text not null check (mode in ('keep', 'give-up')),
  new_account_type text not null check (new_account_type in ('root', 'adpro', 'fsbo')),
  new_fast_code text not null unique
    check (new_fast_code = lower(btrim(new_fast_code)) and new_fast_code <> ''),
  new_market text not null check (char_length(new_market) between 1 and 120),
  new_country text not null check (char_length(new_country) between 1 and 120),
  email text,
  status text not null default 'pending_payment'
    check (status in ('pending_payment', 'completed', 'cancelled')),
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create index if not exists derivative_root_upgrades_derivative_idx
  on public.derivative_root_upgrades (derivative_fast_code);
create index if not exists derivative_root_upgrades_status_idx
  on public.derivative_root_upgrades (status, created_at desc);

alter table public.derivative_root_upgrades enable row level security;
revoke all on table public.derivative_root_upgrades from anon, authenticated;

comment on table public.derivative_root_upgrades is
  'Derivative to Root upgrades (Ralf, Dec 8 2026). mode keep = two FAST Codes; give-up = only new_fast_code stays active after payment.';
