-- Billing for accounting firms (agent accounts). Individuals never have a row.
-- Additive only. Written by the Stripe webhook and /api/billing/*, always with
-- state re-read from Stripe, so a row is a cache of Stripe and not the source.
create table if not exists public.billing_subscriptions (
  profile_id             uuid primary key references public.profiles(id) on delete cascade,
  stripe_customer_id     text not null unique,
  stripe_subscription_id text unique,
  status                 text,
  quantity               integer,
  price_id               text,
  current_period_end     timestamptz,
  cancel_at_period_end   boolean not null default false,
  updated_at             timestamptz not null default now()
);

-- Events already handled. Stripe delivers at least once.
create table if not exists public.stripe_events (
  id          text primary key,
  type        text not null,
  created_at  timestamptz not null default now()
);

-- No policies: only the service role reads or writes these.
alter table public.billing_subscriptions enable row level security;
alter table public.stripe_events enable row level security;
