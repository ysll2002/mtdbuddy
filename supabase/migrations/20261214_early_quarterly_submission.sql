-- Keep the full HMRC reporting period and record when a filing was sent early.
-- A later transaction can then be recorded on its actual date while the
-- original filing retains its digital link to the records used to build it.

alter table public.sa_filings
  add column early_submission_on date,
  add constraint sa_filings_early_submission_on_check check (
    early_submission_on is null or (
      filing_type = 'quarterly'
      and period_start is not null
      and period_end is not null
      and early_submission_on between greatest(period_start, period_end - 10) and period_end
    )
  );

create or replace function public.business_record_in_filed_quarter(
  p_user uuid, p_client uuid, p_date date, p_source text, p_record_id uuid
)
returns boolean language sql stable as $$
  select exists (
    select 1 from public.sa_filings f
    where f.user_id = p_user
      and f.client_id is not distinct from p_client
      and f.filing_type = 'quarterly'
      and f.income_source = coalesce(p_source, 'self-employment')
      and p_date between f.period_start and f.period_end
      and (
        f.early_submission_on is null
        or p_date < f.early_submission_on
        or p_record_id = any(f.record_ids)
      )
  );
$$;

create or replace function public.business_record_in_filed_quarter(
  p_user uuid, p_client uuid, p_date date, p_source text default 'self-employment'
)
returns boolean language sql stable as $$
  select public.business_record_in_filed_quarter(p_user, p_client, p_date, p_source, null::uuid);
$$;

create or replace function public.business_records_lock()
returns trigger language plpgsql as $$
begin
  if tg_op in ('UPDATE', 'DELETE')
     and public.business_record_in_filed_quarter(old.user_id, old.client_id, old.txn_date, old.income_source, old.id) then
    raise exception 'RECORD_LOCKED: record % is protected by an update already filed with HMRC', old.id using errcode = 'P0001';
  end if;
  if tg_op in ('INSERT', 'UPDATE')
     and public.business_record_in_filed_quarter(new.user_id, new.client_id, new.txn_date, new.income_source, new.id) then
    raise exception 'RECORD_LOCKED: % is protected by an update already filed with HMRC', new.txn_date using errcode = 'P0001';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;
