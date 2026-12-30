-- Outbound mail log for the Tsplits™ admin Email Sent tab.
-- Service role only. Apply this file to the database; do not grant anon access.
-- to_search is maintained by trigger because array_to_string is STABLE, not IMMUTABLE.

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
  to_search text,
  constraint sent_emails_resend_email_id_key unique (resend_email_id),
  constraint sent_emails_from_email_len check (char_length(btrim(from_email)) between 3 and 320),
  constraint sent_emails_kind_check check (kind in ('reply', 'outreach', 'transactional', 'test')),
  constraint sent_emails_status_check check (status in ('sent', 'failed'))
);

alter table public.sent_emails
  add column if not exists to_search text;

create or replace function public.sent_emails_set_to_search()
returns trigger
language plpgsql
as $$
begin
  new.to_search := lower(coalesce(array_to_string(new.to_emails, ' '), ''));
  return new;
end;
$$;

drop trigger if exists sent_emails_set_to_search on public.sent_emails;
create trigger sent_emails_set_to_search
before insert or update of to_emails, to_search
on public.sent_emails
for each row
execute function public.sent_emails_set_to_search();

update public.sent_emails
set to_search = lower(coalesce(array_to_string(to_emails, ' '), ''))
where to_search is distinct from lower(coalesce(array_to_string(to_emails, ' '), ''));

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
revoke all on function public.sent_emails_set_to_search() from public, anon, authenticated;
grant execute on function public.sent_emails_set_to_search() to service_role;

comment on table public.sent_emails is
  'Outbound mail logged for the Tsplits™ admin Email Sent tab. Service role only.';
comment on column public.sent_emails.resend_email_id is
  'Resend send id when the provider accepted the message. Unique when present.';
comment on column public.sent_emails.kind is
  'reply | outreach | transactional | test';
comment on column public.sent_emails.in_reply_to_inbound_id is
  'Inbound message this reply belongs to. Null for non-reply sends.';
comment on column public.sent_emails.to_search is
  'Lowercased recipient list used for Sent tab search. Set by trigger on insert or update.';
comment on column public.sent_emails.raw_metadata is
  'Optional send metadata such as headers or the calling helper name.';
