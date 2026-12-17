-- Shobha's Kitchen Intelligence System (SKIS v2.0) — Sprint 3+ Add-Ons:
-- Party & Bulk Orders, 18-Worker Present-by-Default Payroll, and Customer Udhar FIFO Ledger.

-- ============================================================================
-- 1. PARTY & BULK ORDERS
-- ============================================================================

create table public.party_orders (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null,
  customer_phone text,
  branch public.branch_code not null check (branch in ('SHOP_69', 'SHOP_118', 'BOTH')),
  is_non_veg boolean not null default false,
  event_date date not null,
  event_time text,
  guest_count integer check (guest_count is null or guest_count > 0),
  items_summary text not null,
  total_amount_paise bigint not null check (total_amount_paise >= 0),
  advance_paid_paise bigint not null default 0 check (advance_paid_paise >= 0),
  status text not null default 'confirmed' check (status in ('inquiry', 'confirmed', 'completed', 'cancelled')),
  note text,
  is_deleted boolean not null default false,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint party_orders_shop69_pure_veg check (not (branch = 'SHOP_69' and is_non_veg = true)),
  constraint party_orders_advance_lte_total check (advance_paid_paise <= total_amount_paise)
);

create index idx_party_orders_event_date
  on public.party_orders (event_date)
  where is_deleted = false;

-- ============================================================================
-- 2. WORKERS, PRESENT-BY-DEFAULT ATTENDANCE & SALARY ADVANCES
-- ============================================================================

create table public.workers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  role text not null default 'Kitchen Staff',
  phone text,
  branch public.branch_code not null default 'SHOP_118' check (branch in ('SHOP_69', 'SHOP_118', 'BOTH')),
  monthly_salary_paise bigint not null check (monthly_salary_paise >= 0),
  paid_leaves_per_month smallint not null default 2 check (paid_leaves_per_month between 0 and 10),
  is_active boolean not null default true,
  is_deleted boolean not null default false,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.worker_attendance (
  id uuid primary key default gen_random_uuid(),
  worker_id uuid not null references public.workers(id) on delete cascade,
  attendance_date date not null,
  status text not null check (status in ('absent', 'half_day', 'paid_leave')),
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (worker_id, attendance_date)
);

create index idx_worker_attendance_date
  on public.worker_attendance (attendance_date, worker_id);

create table public.worker_advances (
  id uuid primary key default gen_random_uuid(),
  worker_id uuid not null references public.workers(id) on delete cascade,
  advance_date date not null,
  amount_paise bigint not null check (amount_paise > 0),
  payment_mode text not null default 'CASH' check (payment_mode in ('CASH', 'UPI')),
  note text,
  is_deleted boolean not null default false,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_worker_advances_worker_date
  on public.worker_advances (worker_id, advance_date)
  where is_deleted = false;

-- ============================================================================
-- 3. CUSTOMER UDHAR (CREDIT) FIFO LEDGER & BALANCE VIEW
-- ============================================================================

create table public.udhar_customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text,
  branch public.branch_code not null default 'SHOP_69' check (branch in ('SHOP_69', 'SHOP_118', 'BOTH')),
  note text,
  is_deleted boolean not null default false,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.customer_udhar_entries (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.udhar_customers(id) on delete cascade,
  entry_date date not null,
  entry_type text not null check (entry_type in ('CHARGE', 'PAYMENT')),
  amount_paise bigint not null check (amount_paise > 0),
  payment_mode text check (payment_mode is null or payment_mode in ('CASH', 'UPI')),
  note text,
  is_deleted boolean not null default false,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_customer_udhar_entries_cust_date
  on public.customer_udhar_entries (customer_id, entry_date)
  where is_deleted = false;

create or replace view public.v_customer_udhar_balances
with (security_invoker = true) as
select
  c.id as customer_id,
  c.name,
  c.phone,
  c.branch,
  c.note,
  coalesce(sum(e.amount_paise) filter (where e.entry_type = 'CHARGE'), 0)::bigint as total_charged_paise,
  coalesce(sum(e.amount_paise) filter (where e.entry_type = 'PAYMENT'), 0)::bigint as total_paid_paise,
  (
    coalesce(sum(e.amount_paise) filter (where e.entry_type = 'CHARGE'), 0)
    - coalesce(sum(e.amount_paise) filter (where e.entry_type = 'PAYMENT'), 0)
  )::bigint as balance_due_paise,
  count(e.id)::int as entry_count,
  max(e.entry_date) as last_entry_date
from public.udhar_customers c
left join public.customer_udhar_entries e
  on e.customer_id = c.id and e.is_deleted = false
where c.is_deleted = false
group by c.id;

-- ============================================================================
-- 4. TRIGGERS (UPDATED_AT, SOFT DELETE, NO HARD DELETE)
-- ============================================================================

create trigger trg_party_orders_updated_at
  before update on public.party_orders
  for each row execute function public.set_updated_at();

create trigger trg_workers_updated_at
  before update on public.workers
  for each row execute function public.set_updated_at();

create trigger trg_worker_attendance_updated_at
  before update on public.worker_attendance
  for each row execute function public.set_updated_at();

create trigger trg_worker_advances_updated_at
  before update on public.worker_advances
  for each row execute function public.set_updated_at();

create trigger trg_udhar_customers_updated_at
  before update on public.udhar_customers
  for each row execute function public.set_updated_at();

create trigger trg_customer_udhar_entries_updated_at
  before update on public.customer_udhar_entries
  for each row execute function public.set_updated_at();

create trigger trg_party_orders_soft_delete_ts
  before update on public.party_orders
  for each row execute function public.normalize_soft_delete_timestamp();

create trigger trg_workers_soft_delete_ts
  before update on public.workers
  for each row execute function public.normalize_soft_delete_timestamp();

create trigger trg_worker_advances_soft_delete_ts
  before update on public.worker_advances
  for each row execute function public.normalize_soft_delete_timestamp();

create trigger trg_udhar_customers_soft_delete_ts
  before update on public.udhar_customers
  for each row execute function public.normalize_soft_delete_timestamp();

create trigger trg_customer_udhar_entries_soft_delete_ts
  before update on public.customer_udhar_entries
  for each row execute function public.normalize_soft_delete_timestamp();

create trigger trg_party_orders_no_delete
  before delete on public.party_orders
  for each row execute function public.prevent_hard_delete();

create trigger trg_workers_no_delete
  before delete on public.workers
  for each row execute function public.prevent_hard_delete();

create trigger trg_worker_advances_no_delete
  before delete on public.worker_advances
  for each row execute function public.prevent_hard_delete();

create trigger trg_udhar_customers_no_delete
  before delete on public.udhar_customers
  for each row execute function public.prevent_hard_delete();

create trigger trg_customer_udhar_entries_no_delete
  before delete on public.customer_udhar_entries
  for each row execute function public.prevent_hard_delete();

-- ============================================================================
-- 5. GRANTS & OWNER-ONLY RLS
-- ============================================================================

grant select, insert, update, delete on
  public.party_orders,
  public.workers,
  public.worker_attendance,
  public.worker_advances,
  public.udhar_customers,
  public.customer_udhar_entries
to authenticated;

grant select on public.v_customer_udhar_balances to authenticated;

alter table public.party_orders enable row level security;
alter table public.workers enable row level security;
alter table public.worker_attendance enable row level security;
alter table public.worker_advances enable row level security;
alter table public.udhar_customers enable row level security;
alter table public.customer_udhar_entries enable row level security;

create policy "owner_select_party_orders" on public.party_orders for select to authenticated using ((select private.is_allowed_owner()));
create policy "owner_insert_party_orders" on public.party_orders for insert to authenticated with check ((select private.is_allowed_owner()));
create policy "owner_update_party_orders" on public.party_orders for update to authenticated using ((select private.is_allowed_owner())) with check ((select private.is_allowed_owner()));
create policy "owner_delete_party_orders" on public.party_orders for delete to authenticated using ((select private.is_allowed_owner()));

create policy "owner_select_workers" on public.workers for select to authenticated using ((select private.is_allowed_owner()));
create policy "owner_insert_workers" on public.workers for insert to authenticated with check ((select private.is_allowed_owner()));
create policy "owner_update_workers" on public.workers for update to authenticated using ((select private.is_allowed_owner())) with check ((select private.is_allowed_owner()));
create policy "owner_delete_workers" on public.workers for delete to authenticated using ((select private.is_allowed_owner()));

create policy "owner_select_worker_attendance" on public.worker_attendance for select to authenticated using ((select private.is_allowed_owner()));
create policy "owner_insert_worker_attendance" on public.worker_attendance for insert to authenticated with check ((select private.is_allowed_owner()));
create policy "owner_update_worker_attendance" on public.worker_attendance for update to authenticated using ((select private.is_allowed_owner())) with check ((select private.is_allowed_owner()));
create policy "owner_delete_worker_attendance" on public.worker_attendance for delete to authenticated using ((select private.is_allowed_owner()));

create policy "owner_select_worker_advances" on public.worker_advances for select to authenticated using ((select private.is_allowed_owner()));
create policy "owner_insert_worker_advances" on public.worker_advances for insert to authenticated with check ((select private.is_allowed_owner()));
create policy "owner_update_worker_advances" on public.worker_advances for update to authenticated using ((select private.is_allowed_owner())) with check ((select private.is_allowed_owner()));
create policy "owner_delete_worker_advances" on public.worker_advances for delete to authenticated using ((select private.is_allowed_owner()));

create policy "owner_select_udhar_customers" on public.udhar_customers for select to authenticated using ((select private.is_allowed_owner()));
create policy "owner_insert_udhar_customers" on public.udhar_customers for insert to authenticated with check ((select private.is_allowed_owner()));
create policy "owner_update_udhar_customers" on public.udhar_customers for update to authenticated using ((select private.is_allowed_owner())) with check ((select private.is_allowed_owner()));
create policy "owner_delete_udhar_customers" on public.udhar_customers for delete to authenticated using ((select private.is_allowed_owner()));

create policy "owner_select_customer_udhar_entries" on public.customer_udhar_entries for select to authenticated using ((select private.is_allowed_owner()));
create policy "owner_insert_customer_udhar_entries" on public.customer_udhar_entries for insert to authenticated with check ((select private.is_allowed_owner()));
create policy "owner_update_customer_udhar_entries" on public.customer_udhar_entries for update to authenticated using ((select private.is_allowed_owner())) with check ((select private.is_allowed_owner()));
create policy "owner_delete_customer_udhar_entries" on public.customer_udhar_entries for delete to authenticated using ((select private.is_allowed_owner()));
