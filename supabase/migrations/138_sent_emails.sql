-- Outbound mail log for the Tsplits™ admin Email Sent tab.
-- Service role only. Apply this file to the database; do not grant anon access.

create table if not exists public.sent_emails (
  id uuid primary key default gen_random_uuid(),
  resend_email_id text,
  from_email text not null,
  to_emails text[] not null default '{}'::text[],
  cc_emails text[],
  bcc_emails text[],
  reply_to text[],
  subject text,
  text_body text,
  html_body text,
  kind text not null default 'transactional',
  in_reply_to_inbound_id uuid references public.inbound_emails(id) on delete set null,
  status text not null default 'sent',
  error text,
  sent_at timestamptz not null default now(),
  raw_metadata jsonb not null default '{}'::jsonb,
  to_search text generated always as (lower(coalesce(array_to_string(to_emails, ' '), ''))) stored,
  constraint sent_emails_resend_email_id_key unique (resend_email_id),
  constraint sent_emails_from_email_len check (char_length(btrim(from_email)) between 3 and 320),
  constraint sent_emails_kind_check check (kind in ('reply', 'outreach', 'transactional', 'test')),
  constraint sent_emails_status_check check (status in ('sent', 'failed'))
);

create index if not exists sent_emails_sent_at_idx
  on public.sent_emails (sent_at desc);
create index if not exists sent_emails_to_search_idx
  on public.sent_emails (to_search);
create index if not exists sent_emails_to_emails_gin_idx
  on public.sent_emails using gin (to_emails);
create index if not exists sent_emails_kind_sent_at_idx
  on public.sent_emails (kind, sent_at desc);
create index if not exists sent_emails_in_reply_to_inbound_id_idx
  on public.sent_emails (in_reply_to_inbound_id, sent_at asc)
  where in_reply_to_inbound_id is not null;

alter table public.sent_emails enable row level security;
revoke all on table public.sent_emails from public, anon, authenticated;
grant select, insert, update on table public.sent_emails to service_role;

comment on table public.sent_emails is
  'Outbound mail logged for the Tsplits™ admin Email Sent tab. Service role only.';
comment on column public.sent_emails.resend_email_id is
  'Resend send id when the provider accepted the message. Unique when present.';
comment on column public.sent_emails.kind is
  'reply | outreach | transactional | test';
comment on column public.sent_emails.in_reply_to_inbound_id is
  'Inbound message this reply belongs to. Null for non-reply sends.';
comment on column public.sent_emails.to_search is
  'Lowercased recipient list used for Sent tab search.';
comment on column public.sent_emails.raw_metadata is
  'Optional send metadata such as headers or the calling helper name.';
