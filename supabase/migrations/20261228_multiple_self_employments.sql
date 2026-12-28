-- More than one self-employment per person.
--
-- HMRC gives every self-employment its own businessId, and each one gets its
-- own quarterly updates. Until now a person's self-employment records were
-- one pool, sent to the first business HMRC listed (reported by a customer
-- with several businesses, 2026-12-28).
--
-- business_records.business_id     the HMRC businessId a self-employment
--                                  record belongs to. Null: not chosen. With
--                                  one business that is fine (it is that
--                                  one); with several, the update is refused
--                                  until every record has a business.
-- sa_filings.covers_unassigned     true when the person had only one
--                                  business at the time, so the filing also
--                                  covers (and locks) records with no
--                                  business_id. False when they had several.
--
-- Additive: the code already live keeps working after this is applied.
-- APPLY THIS BEFORE DEPLOYING THE CODE THAT READS THE NEW COLUMNS.

alter table public.business_records add column if not exists business_id text;
alter table public.business_records drop constraint if exists business_records_business_id_check;
alter table public.business_records
  add constraint business_records_business_id_check
  check (business_id is null or (income_source = 'self-employment' and business_id ~ '^X[a-zA-Z0-9]IS[0-9]{11}$'));

alter table public.sa_filings add column if not exists covers_unassigned boolean not null default true;

-- One quarterly filing per business and period, not one per income source.
drop index if exists public.idx_sa_filings_unique_quarter;
create unique index idx_sa_filings_unique_quarter on public.sa_filings (
  user_id,
  coalesce(client_id, '00000000-0000-0000-0000-000000000000'::uuid),
  coalesce(income_source, 'self-employment'),
  coalesce(business_id, ''),
  tax_year,
  period_start,
  period_end
) where filing_type = 'quarterly';

-- The filed-quarter lock, now per business: sending business A's update must
-- not lock business B's records for the same dates. Same rules as
-- lib/records-lock.ts.
create or replace function public.business_record_in_filed_quarter(
  p_user uuid, p_client uuid, p_date date, p_source text, p_record_id uuid, p_business text
)
returns boolean language sql stable as $$
  select exists (
    select 1 from public.sa_filings f
    where f.user_id = p_user
      and f.client_id is not distinct from p_client
      and f.filing_type = 'quarterly'
      and f.income_source = coalesce(p_source, 'self-employment')
      and (
        f.business_id is null
        or f.business_id = p_business
        or (p_business is null and f.covers_unassigned)
      )
      and p_date between f.period_start and f.period_end
      and (
        f.early_submission_on is null
        or p_date < f.early_submission_on
        or p_record_id = any(f.record_ids)
      )
  );
$$;

create or replace function public.business_records_lock()
returns trigger language plpgsql as $$
begin
  if tg_op in ('UPDATE', 'DELETE')
     and public.business_record_in_filed_quarter(old.user_id, old.client_id, old.txn_date, old.income_source, old.id, old.business_id) then
    raise exception 'RECORD_LOCKED: record % is protected by an update already filed with HMRC', old.id using errcode = 'P0001';
  end if;
  if tg_op in ('INSERT', 'UPDATE')
     and public.business_record_in_filed_quarter(new.user_id, new.client_id, new.txn_date, new.income_source, new.id, new.business_id) then
    raise exception 'RECORD_LOCKED: % is protected by an update already filed with HMRC', new.txn_date using errcode = 'P0001';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;
