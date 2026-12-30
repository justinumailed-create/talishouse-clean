-- Inbound mail for the Tsplits™ admin Email inbox (welcome@tsplits.com).
-- Service role only. Apply this file to the database; do not grant anon access.

create table if not exists public.inbound_emails (
  id uuid primary key default gen_random_uuid(),
  resend_email_id text not null,
  from_email text not null,
  from_name text,
  to_email text not null,
  subject text,
  text_body text,
  html_body text,
  message_id text,
  in_reply_to text,
  references_header text,
  received_at timestamptz not null default now(),
  read_at timestamptz,
  is_unsubscribe boolean not null default false,
  replied_at timestamptz,
  linked_prospect_id uuid,
  raw_metadata jsonb not null default '{}'::jsonb,
  constraint inbound_emails_resend_email_id_key unique (resend_email_id),
  constraint inbound_emails_from_email_len check (char_length(btrim(from_email)) between 3 and 320),
  constraint inbound_emails_to_email_len check (char_length(btrim(to_email)) between 3 and 320)
);

create index if not exists inbound_emails_received_at_idx
  on public.inbound_emails (received_at desc);
create index if not exists inbound_emails_unread_idx
  on public.inbound_emails (received_at desc)
  where read_at is null;
create index if not exists inbound_emails_from_email_idx
  on public.inbound_emails (lower(from_email));
create index if not exists inbound_emails_unsubscribe_idx
  on public.inbound_emails (lower(from_email))
  where is_unsubscribe = true;
create index if not exists inbound_emails_linked_prospect_id_idx
  on public.inbound_emails (linked_prospect_id)
  where linked_prospect_id is not null;

alter table public.inbound_emails enable row level security;
revoke all on table public.inbound_emails from public, anon, authenticated;
grant select, insert, update on table public.inbound_emails to service_role;

comment on table public.inbound_emails is
  'Inbound mail received at welcome@tsplits.com for the Tsplits™ admin Email inbox. Service role only.';
comment on column public.inbound_emails.resend_email_id is
  'Resend received-email id. Unique so webhook retries stay idempotent.';
comment on column public.inbound_emails.linked_prospect_id is
  'Optional future link to a brokerage or prospect row. Null until that link is wired.';
comment on column public.inbound_emails.raw_metadata is
  'Webhook metadata plus attachment names and sizes from the Resend received-emails API.';
comment on column public.inbound_emails.is_unsubscribe is
  'True when the subject or opening lines ask to unsubscribe, in English or German.';
