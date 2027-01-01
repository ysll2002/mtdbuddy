-- Signing up with an email address now needs a code that we send to it. Until
-- the code is typed in there is no account: the sign-up waits here.
--
-- pending_signups             one row per address. Signing up again replaces
--                             the row and its id, so only the browser that
--                             made the newest attempt can finish it. Used by
--                             lib/signup.ts with the service key; rows are
--                             deleted after 7 days.
-- profiles.email_verified_at  when we knew the address belongs to the account
--                             holder: the code, Google, or a password reset
--                             link. Null: an account from before the codes.
--
-- Additive: code from before this migration keeps working.

create table if not exists public.pending_signups (
  id              uuid primary key default gen_random_uuid(),
  email           text not null unique,
  name            text not null,
  password_hash   text not null,
  account_type    text not null default 'individual' check (account_type in ('individual', 'agent')),
  firm_name       text,
  anon_id         text,
  ip_hash         text,
  code_salt       text,
  code_expires_at timestamptz,
  tries           integer not null default 0,
  sent_at         timestamptz,
  sends           integer not null default 0,
  sends_since     timestamptz,
  created_at      timestamptz not null default now()
);

create index if not exists idx_pending_signups_ip on public.pending_signups (ip_hash, created_at);
create index if not exists idx_pending_signups_created on public.pending_signups (created_at);

-- No policies: only the service key can read or write it.
alter table public.pending_signups enable row level security;

alter table public.profiles add column if not exists email_verified_at timestamptz;

-- Accounts made with Google, which checks the address: they have no password,
-- or a picture and a password set later with a reset link.
update public.profiles
   set email_verified_at = coalesce(created_at, now())
 where email_verified_at is null and (password_hash is null or avatar_url is not null);
