-- Tsplits™ FAST Code account passwords.
-- Apply this file to the database before merging the password-login release.
-- Public Mapsite pages keep working if this file is not applied yet; dashboard
-- login stays closed until the tables exist. Service role only.

create table if not exists public.fast_code_account_credentials (
  fast_code text primary key,
  password_hash text,
  password_set_at timestamptz,
  must_change_password boolean not null default false,
  failed_login_attempts integer not null default 0,
  locked_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint fast_code_account_credentials_code_shape
    check (fast_code = lower(fast_code) and char_length(fast_code) between 2 and 64),
  constraint fast_code_account_credentials_hash_shape
    check (password_hash is null or password_hash ~ '^\$2[aby]\$')
);

create table if not exists public.fast_code_account_sessions (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null,
  fast_code text not null,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  constraint fast_code_account_sessions_token_hash_key unique (token_hash),
  constraint fast_code_account_sessions_token_hash_shape check (token_hash ~ '^[0-9a-f]{64}$'),
  constraint fast_code_account_sessions_code_shape
    check (fast_code = lower(fast_code) and char_length(fast_code) between 2 and 64)
);

create index if not exists fast_code_account_sessions_code_idx
  on public.fast_code_account_sessions (fast_code);
create index if not exists fast_code_account_sessions_active_idx
  on public.fast_code_account_sessions (expires_at)
  where revoked_at is null;

create table if not exists public.fast_code_password_tokens (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null,
  fast_code text not null,
  purpose text not null,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now(),
  constraint fast_code_password_tokens_token_hash_key unique (token_hash),
  constraint fast_code_password_tokens_token_hash_shape check (token_hash ~ '^[0-9a-f]{64}$'),
  constraint fast_code_password_tokens_purpose_check check (purpose in ('set', 'reset')),
  constraint fast_code_password_tokens_code_shape
    check (fast_code = lower(fast_code) and char_length(fast_code) between 2 and 64)
);

create index if not exists fast_code_password_tokens_code_idx
  on public.fast_code_password_tokens (fast_code);

create table if not exists public.fast_code_auth_rate_limits (
  bucket_key text primary key,
  window_started_at timestamptz not null default now(),
  attempt_count integer not null default 0,
  locked_until timestamptz,
  updated_at timestamptz not null default now(),
  constraint fast_code_auth_rate_limits_key_len check (char_length(bucket_key) between 3 and 200)
);

comment on table public.fast_code_account_credentials is
  'FAST Code account password hashes. Never store a plain password. Service role only.';
comment on table public.fast_code_account_sessions is
  'FAST Code account sessions. Only a SHA-256 hash of the httpOnly cookie token is stored.';
comment on table public.fast_code_password_tokens is
  'One-time set/reset password tokens. Only a SHA-256 hash of the emailed token is stored.';
comment on table public.fast_code_auth_rate_limits is
  'Login and password-email rate limits for FAST Code accounts.';

alter table public.fast_code_account_credentials enable row level security;
alter table public.fast_code_account_sessions enable row level security;
alter table public.fast_code_password_tokens enable row level security;
alter table public.fast_code_auth_rate_limits enable row level security;

revoke all on table public.fast_code_account_credentials from anon, authenticated;
revoke all on table public.fast_code_account_sessions from anon, authenticated;
revoke all on table public.fast_code_password_tokens from anon, authenticated;
revoke all on table public.fast_code_auth_rate_limits from anon, authenticated;
