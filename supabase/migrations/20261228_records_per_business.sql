-- A person can have several self-employment businesses, and HMRC wants a
-- separate quarterly update for each. Records and filings are now kept per
-- business.
--
-- business_records.business_id   HMRC's id of the self-employment business a
--                                record belongs to. Null: not decided yet. With
--                                one business, null counts as that business.
-- self_employments               the businesses HMRC last listed, as
--                                [{ "businessId": "...", "name": "..." }], so
--                                names can be shown without asking HMRC again.
--
-- Additive: code from before this migration keeps working.

alter table public.business_records add column if not exists business_id text;
alter table public.hmrc_connections add column if not exists self_employments jsonb;
alter table public.agent_clients add column if not exists self_employments jsonb;

-- One quarterly filing per business and period, not one per period.
drop index if exists idx_sa_filings_unique_quarter;
create unique index idx_sa_filings_unique_quarter on public.sa_filings (
  user_id,
  coalesce(client_id, '00000000-0000-0000-0000-000000000000'::uuid),
  coalesce(income_source, 'self-employment'),
  coalesce(business_id, ''),
  tax_year,
  period_start,
  period_end
) where filing_type = 'quarterly';

-- A filed update locks the records of its own business. A filing or a record
-- with no business is matched to all of them, so nothing filed is left open.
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
        f.income_source <> 'self-employment'
        or f.business_id is null
        or p_business is null
        or f.business_id = p_business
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
