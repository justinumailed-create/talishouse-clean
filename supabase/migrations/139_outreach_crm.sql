-- Tsplits™ admin outreach CRM. One contact per brokerage owner.
-- Service role only. Apply this file to the database; do not grant anon access.

create table if not exists public.outreach_crm_contacts (
  id uuid primary key default gen_random_uuid(),
  owner_name text not null,
  role text not null default 'other',
  cell_phone text,
  office_phone text,
  email text,
  brokerage_name text not null,
  brokerage_key text not null,
  market text,
  province text,
  country text not null default 'Canada',
  address text,
  notes text,
  status text not null default 'new',
  last_contacted_at timestamptz,
  research_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint outreach_crm_contacts_owner_name_len check (char_length(btrim(owner_name)) between 1 and 200),
  constraint outreach_crm_contacts_brokerage_name_len check (char_length(btrim(brokerage_name)) between 1 and 240),
  constraint outreach_crm_contacts_brokerage_key_len check (char_length(btrim(brokerage_key)) between 1 and 280),
  constraint outreach_crm_contacts_role_check check (role in ('owner-broker', 'founder-owner', 'other')),
  constraint outreach_crm_contacts_status_check check (status in ('new', 'emailed', 'replied', 'sms_due', 'call_booked', 'not_interested')),
  constraint outreach_crm_contacts_brokerage_key_key unique (brokerage_key)
);

create table if not exists public.outreach_crm_listings (
  id uuid primary key default gen_random_uuid(),
  contact_id uuid not null references public.outreach_crm_contacts(id) on delete cascade,
  address text not null,
  url text,
  sort_order integer not null default 0,
  constraint outreach_crm_listings_address_len check (char_length(btrim(address)) between 1 and 400)
);

create table if not exists public.outreach_crm_sources (
  id uuid primary key default gen_random_uuid(),
  contact_id uuid not null references public.outreach_crm_contacts(id) on delete cascade,
  url text not null,
  label text not null default '',
  fetched_on date,
  constraint outreach_crm_sources_url_len check (char_length(btrim(url)) between 1 and 800)
);

create table if not exists public.outreach_crm_settings (
  id integer primary key default 1,
  nova_scotia_hold_until date not null default '2027-02-15',
  updated_at timestamptz not null default now(),
  constraint outreach_crm_settings_singleton check (id = 1)
);

insert into public.outreach_crm_settings (id, nova_scotia_hold_until)
values (1, '2027-02-15')
on conflict (id) do nothing;

alter table public.sent_emails
  add column if not exists outreach_contact_id uuid references public.outreach_crm_contacts(id) on delete set null;

create index if not exists outreach_crm_contacts_market_idx
  on public.outreach_crm_contacts (market);
create index if not exists outreach_crm_contacts_province_idx
  on public.outreach_crm_contacts (province);
create index if not exists outreach_crm_contacts_status_idx
  on public.outreach_crm_contacts (status);
create index if not exists outreach_crm_contacts_role_idx
  on public.outreach_crm_contacts (role);
create index if not exists outreach_crm_listings_contact_id_idx
  on public.outreach_crm_listings (contact_id, sort_order);
create index if not exists outreach_crm_sources_contact_id_idx
  on public.outreach_crm_sources (contact_id);
create index if not exists sent_emails_outreach_contact_id_idx
  on public.sent_emails (outreach_contact_id, sent_at desc)
  where outreach_contact_id is not null;

alter table public.outreach_crm_contacts enable row level security;
alter table public.outreach_crm_listings enable row level security;
alter table public.outreach_crm_sources enable row level security;
alter table public.outreach_crm_settings enable row level security;

revoke all on table public.outreach_crm_contacts from public, anon, authenticated;
revoke all on table public.outreach_crm_listings from public, anon, authenticated;
revoke all on table public.outreach_crm_sources from public, anon, authenticated;
revoke all on table public.outreach_crm_settings from public, anon, authenticated;

grant select, insert, update, delete on table public.outreach_crm_contacts to service_role;
grant select, insert, update, delete on table public.outreach_crm_listings to service_role;
grant select, insert, update, delete on table public.outreach_crm_sources to service_role;
grant select, insert, update on table public.outreach_crm_settings to service_role;

comment on table public.outreach_crm_contacts is
  'Tsplits™ admin outreach CRM. One row per brokerage owner. Unique brokerage_key is name plus province.';
comment on column public.outreach_crm_contacts.brokerage_key is
  'Normalized brokerage name plus province. Blocks a second contact and a second outreach email for the same brokerage.';
comment on column public.outreach_crm_settings.nova_scotia_hold_until is
  'Nova Scotia outreach stays held until this date. Default 2027-02-15.';
comment on column public.sent_emails.outreach_contact_id is
  'Outreach CRM contact this send belongs to. Null for non-CRM mail.';
