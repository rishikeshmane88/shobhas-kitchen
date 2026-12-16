-- Shobha's Kitchen Intelligence System (SKIS v2.0) — Sprint 3 Money, Views & Guardrails
-- NOTE: ALTER TYPE ... ADD VALUE must run in its own committed transaction before
-- SQL statements or views reference the new enum values ('UDHARI_SETTLEMENT', 'electricity_msedcl').

-- ============================================================================
-- PART A (run in separate transaction first): Enum Value Additions
-- ============================================================================
alter type public.payment_mode add value if not exists 'UDHARI_SETTLEMENT';
alter type public.staple_tag add value if not exists 'electricity_msedcl';

-- ============================================================================
-- PART B: Constraints, Pure-Veg / Soft-Delete Triggers, and Security-Invoker Views
-- ============================================================================

alter table public.money_transactions
  add column if not exists settlement_via text
  check (settlement_via is null or settlement_via in ('CASH', 'UPI'));

alter table public.money_transactions
  drop constraint if exists money_txn_udhari_requires_vendor;

alter table public.money_transactions
  add constraint money_txn_udhari_requires_vendor
  check (payment_mode not in ('CREDIT_UDHARI', 'UDHARI_SETTLEMENT') or vendor_id is not null);

alter table public.cash_custody_transfers
  drop constraint if exists cash_transfer_distinct_holders;

alter table public.cash_custody_transfers
  add constraint cash_transfer_distinct_holders
  check (from_holder <> to_holder);

create or replace function public.enforce_money_txn_pure_veg()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_category text;
  v_is_non_veg boolean;
begin
  if new.vendor_id is not null then
    select category, is_non_veg
    into v_category, v_is_non_veg
    from public.vendors
    where id = new.vendor_id;

    if (v_category = 'meat_118' or coalesce(v_is_non_veg, false)) and new.branch <> 'SHOP_118' then
      raise exception 'Pure Veg Violation: meat/non-veg vendor % can only be booked to SHOP_118 (got %).', new.vendor_id, new.branch;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_money_txns_pure_veg on public.money_transactions;
create trigger trg_money_txns_pure_veg
  before insert or update on public.money_transactions
  for each row execute function public.enforce_money_txn_pure_veg();

create or replace function public.prevent_vendor_nv_flip_with_veg_txns()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (new.category = 'meat_118' or new.is_non_veg)
     and not (old.category = 'meat_118' or old.is_non_veg) then
    if exists (
      select 1
      from public.money_transactions
      where vendor_id = new.id
        and is_deleted = false
        and branch <> 'SHOP_118'
    ) then
      raise exception 'Pure Veg Violation: vendor % has active non-SHOP_118 transactions and cannot become meat_118/non_veg.', new.id;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_vendors_prevent_nv_flip on public.vendors;
create trigger trg_vendors_prevent_nv_flip
  before update on public.vendors
  for each row execute function public.prevent_vendor_nv_flip_with_veg_txns();

create or replace function public.normalize_soft_delete_timestamp()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.is_deleted then
    new.deleted_at = coalesce(new.deleted_at, now());
  else
    new.deleted_at = null;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_vendors_soft_delete_ts on public.vendors;
create trigger trg_vendors_soft_delete_ts
  before update on public.vendors
  for each row execute function public.normalize_soft_delete_timestamp();

drop trigger if exists trg_money_txns_soft_delete_ts on public.money_transactions;
create trigger trg_money_txns_soft_delete_ts
  before update on public.money_transactions
  for each row execute function public.normalize_soft_delete_timestamp();

drop trigger if exists trg_cash_custody_soft_delete_ts on public.cash_custody_transfers;
create trigger trg_cash_custody_soft_delete_ts
  before update on public.cash_custody_transfers
  for each row execute function public.normalize_soft_delete_timestamp();

drop trigger if exists trg_weekly_audits_soft_delete_ts on public.weekly_audits;
create trigger trg_weekly_audits_soft_delete_ts
  before update on public.weekly_audits
  for each row execute function public.normalize_soft_delete_timestamp();

create or replace view public.v_vendor_udhari_balances
with (security_invoker = true) as
select
  v.id as vendor_id,
  v.name,
  v.phone,
  v.category,
  v.branch_scope,
  v.is_non_veg,
  v.opening_balance_paise,
  coalesce(sum(t.amount_paise) filter (where t.payment_mode = 'CREDIT_UDHARI'), 0)::bigint as credit_bills_paise,
  coalesce(sum(t.amount_paise) filter (where t.payment_mode = 'UDHARI_SETTLEMENT'), 0)::bigint as settlements_paise,
  coalesce(sum(t.amount_paise) filter (where t.payment_mode in ('CASH', 'UPI')), 0)::bigint as direct_paid_paise,
  (
    v.opening_balance_paise
    + coalesce(sum(t.amount_paise) filter (where t.payment_mode = 'CREDIT_UDHARI'), 0)
    - coalesce(sum(t.amount_paise) filter (where t.payment_mode = 'UDHARI_SETTLEMENT'), 0)
  )::bigint as outstanding_paise,
  count(t.id)::int as txn_count,
  max(t.txn_date) as last_txn_date
from public.vendors v
left join public.money_transactions t
  on t.vendor_id = v.id and t.is_deleted = false
where v.is_deleted = false
group by v.id;

create or replace view public.v_family_cash_custody
with (security_invoker = true) as
with holders as (
  select
    email as holder_key,
    display_name as holder_label,
    'owner'::text as holder_type,
    1 as sort_order
  from public.allowed_owners
  union all
  values
    ('SHOP_69_COUNTER', 'Shop 69 Counter', 'counter', 2),
    ('SHOP_118_COUNTER', 'Shop 118 Counter', 'counter', 3),
    ('BANK_DEPOSIT', 'Bank Deposit', 'bank', 4)
),
transfers_in as (
  select
    to_holder as holder_key,
    coalesce(sum(amount_paise), 0)::bigint as amount_paise
  from public.cash_custody_transfers
  where is_deleted = false
  group by to_holder
),
transfers_out as (
  select
    from_holder as holder_key,
    coalesce(sum(amount_paise), 0)::bigint as amount_paise
  from public.cash_custody_transfers
  where is_deleted = false
  group by from_holder
),
cash_txns as (
  select
    branch,
    amount_paise
  from public.money_transactions
  where is_deleted = false
    and (
      payment_mode = 'CASH'
      or (payment_mode = 'UDHARI_SETTLEMENT' and coalesce(settlement_via, 'CASH') = 'CASH')
    )
),
cash_expenses as (
  select
    holder_key,
    coalesce(sum(expense_paise), 0)::bigint as amount_paise
  from (
    select
      case
        when branch = 'SHOP_69' then 'SHOP_69_COUNTER'
        when branch = 'SHOP_118' then 'SHOP_118_COUNTER'
      end as holder_key,
      amount_paise as expense_paise
    from cash_txns
    where branch in ('SHOP_69', 'SHOP_118')
    union all
    select
      'SHOP_69_COUNTER' as holder_key,
      (amount_paise - (amount_paise / 2)) as expense_paise
    from cash_txns
    where branch in ('BOTH', 'STAFF_ROOM')
    union all
    select
      'SHOP_118_COUNTER' as holder_key,
      (amount_paise / 2) as expense_paise
    from cash_txns
    where branch in ('BOTH', 'STAFF_ROOM')
  ) split_expenses
  group by holder_key
)
select
  h.holder_key,
  h.holder_label,
  h.holder_type,
  h.sort_order,
  coalesce(ti.amount_paise, 0)::bigint as transfers_in_paise,
  coalesce(to_t.amount_paise, 0)::bigint as transfers_out_paise,
  coalesce(ce.amount_paise, 0)::bigint as cash_expenses_paise,
  (
    coalesce(ti.amount_paise, 0)
    - coalesce(to_t.amount_paise, 0)
    - coalesce(ce.amount_paise, 0)
  )::bigint as net_cash_paise
from holders h
left join transfers_in ti on ti.holder_key = h.holder_key
left join transfers_out to_t on to_t.holder_key = h.holder_key
left join cash_expenses ce on ce.holder_key = h.holder_key
order by h.sort_order, h.holder_label;

revoke all on public.v_vendor_udhari_balances, public.v_family_cash_custody from public, anon;
grant select on public.v_vendor_udhari_balances, public.v_family_cash_custody to authenticated;
