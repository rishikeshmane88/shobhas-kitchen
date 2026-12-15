-- Shobha's Kitchen Intelligent System — Initial PostgreSQL Schema (Phase 0)
-- All currency amounts stored as integer paise (bigint).
-- Soft-delete immutability enforced on financial/transactional tables.

create extension if not exists pgcrypto;

-- ============================================================================
-- 1. ENUM TYPES
-- ============================================================================

create type branch_code as enum ('SHOP_69', 'SHOP_118', 'BOTH_COMMON', 'STAFF_ROOM');
create type dietary_type as enum ('VEG', 'NON_VEG');
create type staff_role as enum ('FLOOR_STAFF', 'CASHIER', 'OWNER');
create type shift_type as enum ('MORNING', 'EVENING');
create type payment_mode as enum ('CASH', 'UPI', 'SPLIT', 'UDHAR');
create type vendor_payment_status as enum ('PAID_CASH', 'PAID_UPI', 'PENDING_CREDIT');
create type wholesale_unit as enum (
  'PATRA',
  'EGG_CRATE',
  'EGG_CENTURY',
  'MILK_CRATE',
  'OIL_TIN',
  'BORLA',
  'PIECE',
  'KG',
  'LITER'
);
create type base_unit as enum ('PAV', 'EGG', 'LITER', 'KG', 'PIECE');
create type payout_status as enum ('UNPAID', 'PARTIALLY_PAID', 'FULLY_SETTLED');
create type overhead_category as enum ('RENT', 'ELECTRICITY_MSEDCL', 'LPG', 'OTHER');
create type udhar_bill_status as enum ('OPEN', 'PARTIALLY_SETTLED', 'SETTLED');
create type cylinder_status as enum ('FULL', 'IN_USE', 'EMPTY');

-- ============================================================================
-- 2. TRIGGER FUNCTIONS (UPDATED_AT & SOFT-DELETE IMMUTABILITY)
-- ============================================================================

create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function prevent_hard_delete()
returns trigger
language plpgsql
as $$
begin
  raise exception 'Hard deletes are forbidden on table %. Use soft delete (is_deleted = true, deleted_at = now()).', tg_table_name;
end;
$$;

-- ============================================================================
-- 3. REFERENCE TABLES (BRANCHES & WHOLESALE UNITS)
-- ============================================================================

create table branches (
  code branch_code primary key,
  label text not null,
  is_pure_veg boolean not null,
  monthly_rent_paise bigint not null check (monthly_rent_paise >= 0),
  constraint branches_shop69_pure_veg check (code <> 'SHOP_69' or is_pure_veg = true)
);

insert into branches (code, label, is_pure_veg, monthly_rent_paise) values
  ('SHOP_69', 'Shop 69 - Pure Veg', true, 4200000),
  ('SHOP_118', 'Shop 118 - Veg & Non-Veg', false, 7500000),
  ('BOTH_COMMON', 'Both (Common)', false, 0),
  ('STAFF_ROOM', 'Staff Room', false, 1500000)
on conflict (code) do nothing;

create table wholesale_units (
  unit wholesale_unit primary key,
  base_unit base_unit not null,
  base_qty numeric(10, 3) not null check (base_qty > 0),
  weight_kg numeric(10, 3) null check (weight_kg is null or weight_kg > 0),
  description text not null
);

-- ============================================================================
-- 4. CORE DOMAIN TABLES
-- ============================================================================

create table menu_items (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  branch branch_code not null references branches(code) check (branch in ('SHOP_69', 'SHOP_118')),
  dietary_type dietary_type not null,
  price_paise bigint not null check (price_paise >= 0),
  category text not null,
  is_active boolean not null default true,
  is_deleted boolean not null default false,
  deleted_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by text not null default 'system',
  updated_by text null,
  constraint menu_items_shop69_pure_veg check (not (branch = 'SHOP_69' and dietary_type = 'NON_VEG')),
  constraint menu_items_id_branch_dietary_unique unique (id, branch, dietary_type)
);

create table customers (
  id uuid primary key default gen_random_uuid(),
  customer_id text not null unique,
  name text not null,
  mobile text not null check (mobile ~ '^[6-9][0-9]{9}$'),
  credit_limit_paise bigint not null check (credit_limit_paise >= 0),
  home_branch branch_code not null references branches(code) check (home_branch in ('SHOP_69', 'SHOP_118')),
  is_deleted boolean not null default false,
  deleted_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by text not null default 'system',
  updated_by text null
);

create table sales (
  id uuid primary key default gen_random_uuid(),
  bill_id text not null unique,
  branch branch_code not null references branches(code) check (branch in ('SHOP_69', 'SHOP_118')),
  shift shift_type not null,
  business_date date not null,
  payment_mode payment_mode not null,
  upi_ref text null,
  cash_paise bigint not null check (cash_paise >= 0),
  upi_paise bigint not null check (upi_paise >= 0),
  udhar_paise bigint not null check (udhar_paise >= 0),
  total_paise bigint not null check (total_paise >= 0),
  customer_id text null references customers(customer_id),
  is_deleted boolean not null default false,
  deleted_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by text not null default 'system',
  updated_by text null,
  constraint sales_id_branch_unique unique (id, branch),
  constraint sales_amounts_sum_check check (cash_paise + upi_paise + udhar_paise = total_paise),
  constraint sales_upi_ref_required check (payment_mode <> 'UPI' or (upi_ref is not null and length(trim(upi_ref)) > 0)),
  constraint sales_udhar_customer_required check (payment_mode <> 'UDHAR' or customer_id is not null),
  constraint sales_split_requires_multiple check (
    payment_mode <> 'SPLIT' or (
      (case when cash_paise > 0 then 1 else 0 end) +
      (case when upi_paise > 0 then 1 else 0 end) +
      (case when udhar_paise > 0 then 1 else 0 end)
    ) >= 2
  )
);

create table sale_items (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null,
  branch branch_code not null references branches(code) check (branch in ('SHOP_69', 'SHOP_118')),
  menu_item_id uuid not null,
  dietary_type dietary_type not null,
  qty integer not null check (qty > 0),
  unit_price_paise bigint not null check (unit_price_paise >= 0),
  line_total_paise bigint not null check (line_total_paise >= 0),
  is_deleted boolean not null default false,
  deleted_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by text not null default 'system',
  updated_by text null,
  constraint sale_items_sale_branch_fk foreign key (sale_id, branch) references sales(id, branch),
  constraint sale_items_menu_branch_dietary_fk foreign key (menu_item_id, branch, dietary_type) references menu_items(id, branch, dietary_type),
  constraint sale_items_shop69_pure_veg check (not (branch = 'SHOP_69' and dietary_type = 'NON_VEG')),
  constraint sale_items_line_total_check check (line_total_paise = qty * unit_price_paise)
);

create table shift_reconciliations (
  id uuid primary key default gen_random_uuid(),
  branch branch_code not null references branches(code) check (branch in ('SHOP_69', 'SHOP_118')),
  shift shift_type not null,
  business_date date not null,
  opening_float_paise bigint not null check (opening_float_paise >= 0),
  cash_sales_paise bigint not null check (cash_sales_paise >= 0),
  udhar_cash_recoveries_paise bigint not null check (udhar_cash_recoveries_paise >= 0),
  petty_cash_outflows_paise bigint not null check (petty_cash_outflows_paise >= 0),
  theoretical_cash_paise bigint not null,
  physical_cash_paise bigint not null check (physical_cash_paise >= 0),
  variance_paise bigint not null,
  is_flagged boolean not null default false,
  closed_by text not null,
  is_deleted boolean not null default false,
  deleted_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by text not null default 'system',
  updated_by text null,
  constraint shift_reconciliations_unique unique (branch, shift, business_date)
);

create table handi_transfers (
  id uuid primary key default gen_random_uuid(),
  transfer_id text not null unique,
  from_branch branch_code not null references branches(code) check (from_branch = 'SHOP_69'),
  to_branch branch_code not null references branches(code) check (to_branch = 'SHOP_118'),
  dish_name text not null,
  dietary_type dietary_type not null check (dietary_type = 'VEG'),
  dispatched_kg numeric(10, 3) not null check (dispatched_kg > 0),
  received_kg numeric(10, 3) null check (received_kg is null or received_kg >= 0),
  variance_pct numeric(6, 2) generated always as (
    case
      when received_kg is null then null
      else round(((dispatched_kg - received_kg) / dispatched_kg) * 100, 2)
    end
  ) stored,
  is_flagged boolean not null default false,
  dispatched_at timestamptz not null,
  received_at timestamptz null,
  is_deleted boolean not null default false,
  deleted_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by text not null default 'system',
  updated_by text null
);

create table vendor_expenses (
  id uuid primary key default gen_random_uuid(),
  expense_id text not null unique,
  vendor_name text not null,
  branch_tag branch_code not null references branches(code) check (branch_tag in ('SHOP_69', 'SHOP_118', 'BOTH_COMMON')),
  item_name text not null,
  dietary_type dietary_type not null,
  wholesale_unit wholesale_unit not null references wholesale_units(unit),
  wholesale_qty numeric(10, 3) not null check (wholesale_qty > 0),
  base_unit base_unit not null,
  base_qty numeric(10, 3) not null check (base_qty > 0),
  amount_paise bigint not null check (amount_paise >= 0),
  payment_status vendor_payment_status not null,
  slip_photo_path text null,
  business_date date not null,
  is_deleted boolean not null default false,
  deleted_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by text not null default 'system',
  updated_by text null,
  constraint vendor_expenses_shop69_pure_veg check (not (branch_tag = 'SHOP_69' and dietary_type = 'NON_VEG'))
);

create table udhar_bills (
  id uuid primary key default gen_random_uuid(),
  bill_id text not null unique,
  customer_id text not null references customers(customer_id),
  branch branch_code not null references branches(code) check (branch in ('SHOP_69', 'SHOP_118')),
  amount_paise bigint not null check (amount_paise > 0),
  outstanding_paise bigint not null check (outstanding_paise >= 0 and outstanding_paise <= amount_paise),
  status udhar_bill_status not null default 'OPEN',
  bill_date date not null,
  is_deleted boolean not null default false,
  deleted_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by text not null default 'system',
  updated_by text null
);

create table udhar_settlements (
  id uuid primary key default gen_random_uuid(),
  entry_id text not null unique,
  customer_id text not null references customers(customer_id),
  amount_paise bigint not null check (amount_paise > 0),
  payment_mode payment_mode not null check (payment_mode in ('CASH', 'UPI')),
  upi_ref text null check (payment_mode <> 'UPI' or (upi_ref is not null and length(trim(upi_ref)) > 0)),
  settled_at timestamptz not null,
  is_deleted boolean not null default false,
  deleted_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by text not null default 'system',
  updated_by text null
);

create table udhar_settlement_allocations (
  id uuid primary key default gen_random_uuid(),
  settlement_id uuid not null references udhar_settlements(id),
  udhar_bill_id uuid not null references udhar_bills(id),
  applied_paise bigint not null check (applied_paise > 0),
  is_deleted boolean not null default false,
  deleted_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by text not null default 'system',
  updated_by text null
);

create table employees (
  worker_id text primary key check (worker_id ~ '^SK-EMP-(0[1-9]|1[0-8])$'),
  id uuid not null unique default gen_random_uuid(),
  full_name text not null,
  home_branch branch_code not null references branches(code) check (home_branch in ('SHOP_69', 'SHOP_118')),
  role staff_role not null,
  base_salary_paise bigint not null check (base_salary_paise >= 0),
  mobile text null check (mobile is null or mobile ~ '^[6-9][0-9]{9}$'),
  is_active boolean not null default true,
  joined_on date not null,
  is_deleted boolean not null default false,
  deleted_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by text not null default 'system',
  updated_by text null
);

create table attendance_logs (
  id uuid primary key default gen_random_uuid(),
  worker_id text not null references employees(worker_id),
  business_date date not null,
  shift shift_type null,
  absence_units numeric(2, 1) not null check (absence_units in (0, 0.5, 1)),
  branch branch_code not null references branches(code) check (branch in ('SHOP_69', 'SHOP_118')),
  note text null,
  is_deleted boolean not null default false,
  deleted_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by text not null default 'system',
  updated_by text null,
  constraint attendance_logs_unique_worker_date_shift unique (worker_id, business_date, shift)
);

create table salary_advances (
  id uuid primary key default gen_random_uuid(),
  worker_id text not null references employees(worker_id),
  amount_paise bigint not null check (amount_paise > 0),
  branch branch_code not null references branches(code) check (branch in ('SHOP_69', 'SHOP_118')),
  business_date date not null,
  petty_cash_shift_id uuid null references shift_reconciliations(id),
  is_deleted boolean not null default false,
  deleted_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by text not null default 'system',
  updated_by text null
);

create table payroll_cycles (
  id uuid primary key default gen_random_uuid(),
  worker_id text not null references employees(worker_id),
  period_month text not null check (period_month ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  days_in_month integer not null check (days_in_month between 28 and 31),
  base_salary_paise bigint not null check (base_salary_paise >= 0),
  total_absence_units numeric(4, 1) not null check (total_absence_units >= 0),
  unpaid_days numeric(4, 1) not null check (unpaid_days >= 0),
  advances_paise bigint not null check (advances_paise >= 0),
  net_salary_paise bigint not null,
  paid_paise bigint not null default 0 check (paid_paise >= 0),
  status payout_status not null default 'UNPAID',
  arrears_paise bigint not null default 0 check (arrears_paise >= 0),
  is_deleted boolean not null default false,
  deleted_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by text not null default 'system',
  updated_by text null,
  constraint payroll_cycles_worker_month_unique unique (worker_id, period_month)
);

create table overheads (
  id uuid primary key default gen_random_uuid(),
  expense_id text not null unique,
  category overhead_category not null,
  branch branch_code not null references branches(code),
  period_month text not null check (period_month ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  amount_paise bigint not null check (amount_paise >= 0),
  units_consumed numeric(10, 2) null check (units_consumed is null or units_consumed >= 0),
  is_spike_flagged boolean not null default false,
  is_deleted boolean not null default false,
  deleted_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by text not null default 'system',
  updated_by text null
);

create table lpg_cylinders (
  id uuid primary key default gen_random_uuid(),
  cylinder_id text not null unique,
  branch branch_code not null references branches(code) check (branch in ('SHOP_69', 'SHOP_118')),
  size_kg integer not null check (size_kg = 19),
  status cylinder_status not null,
  installed_at timestamptz null,
  emptied_at timestamptz null,
  burn_hours numeric(8, 2) null check (burn_hours is null or burn_hours >= 0),
  is_flagged boolean not null default false,
  is_deleted boolean not null default false,
  deleted_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by text not null default 'system',
  updated_by text null
);

create table retail_drinks_audits (
  id uuid primary key default gen_random_uuid(),
  branch branch_code not null references branches(code) check (branch in ('SHOP_69', 'SHOP_118')),
  business_date date not null,
  shift shift_type not null,
  item_name text not null,
  opening_units integer not null check (opening_units >= 0),
  received_units integer not null check (received_units >= 0),
  pos_sold_units integer not null check (pos_sold_units >= 0),
  kitchen_use_units integer not null check (kitchen_use_units >= 0),
  physical_count integer not null check (physical_count >= 0),
  shrinkage_units integer generated always as ((opening_units + received_units - pos_sold_units - kitchen_use_units) - physical_count) stored,
  is_flagged boolean not null default false,
  is_deleted boolean not null default false,
  deleted_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by text not null default 'system',
  updated_by text null
);

-- ============================================================================
-- 5. INDEXES
-- ============================================================================

create index idx_sales_branch_date on sales (branch, business_date);
create index idx_attendance_branch_date on attendance_logs (branch, business_date);
create index idx_vendor_expenses_branch_date on vendor_expenses (branch_tag, business_date);
create index idx_customers_mobile on customers (mobile);
create index idx_udhar_bills_customer_status on udhar_bills (customer_id, status, bill_date);

-- ============================================================================
-- 6. TRIGGERS (UPDATED_AT & HARD-DELETE PROTECTION)
-- ============================================================================

create trigger trg_menu_items_updated_at before update on menu_items for each row execute function set_updated_at();
create trigger trg_customers_updated_at before update on customers for each row execute function set_updated_at();
create trigger trg_sales_updated_at before update on sales for each row execute function set_updated_at();
create trigger trg_sale_items_updated_at before update on sale_items for each row execute function set_updated_at();
create trigger trg_shift_reconciliations_updated_at before update on shift_reconciliations for each row execute function set_updated_at();
create trigger trg_handi_transfers_updated_at before update on handi_transfers for each row execute function set_updated_at();
create trigger trg_vendor_expenses_updated_at before update on vendor_expenses for each row execute function set_updated_at();
create trigger trg_udhar_bills_updated_at before update on udhar_bills for each row execute function set_updated_at();
create trigger trg_udhar_settlements_updated_at before update on udhar_settlements for each row execute function set_updated_at();
create trigger trg_udhar_allocations_updated_at before update on udhar_settlement_allocations for each row execute function set_updated_at();
create trigger trg_employees_updated_at before update on employees for each row execute function set_updated_at();
create trigger trg_attendance_logs_updated_at before update on attendance_logs for each row execute function set_updated_at();
create trigger trg_salary_advances_updated_at before update on salary_advances for each row execute function set_updated_at();
create trigger trg_payroll_cycles_updated_at before update on payroll_cycles for each row execute function set_updated_at();
create trigger trg_overheads_updated_at before update on overheads for each row execute function set_updated_at();
create trigger trg_lpg_cylinders_updated_at before update on lpg_cylinders for each row execute function set_updated_at();
create trigger trg_retail_drinks_audits_updated_at before update on retail_drinks_audits for each row execute function set_updated_at();

create trigger trg_sales_no_delete before delete on sales for each row execute function prevent_hard_delete();
create trigger trg_sale_items_no_delete before delete on sale_items for each row execute function prevent_hard_delete();
create trigger trg_shift_reconciliations_no_delete before delete on shift_reconciliations for each row execute function prevent_hard_delete();
create trigger trg_vendor_expenses_no_delete before delete on vendor_expenses for each row execute function prevent_hard_delete();
create trigger trg_udhar_bills_no_delete before delete on udhar_bills for each row execute function prevent_hard_delete();
create trigger trg_udhar_settlements_no_delete before delete on udhar_settlements for each row execute function prevent_hard_delete();
create trigger trg_udhar_allocations_no_delete before delete on udhar_settlement_allocations for each row execute function prevent_hard_delete();
create trigger trg_salary_advances_no_delete before delete on salary_advances for each row execute function prevent_hard_delete();
create trigger trg_payroll_cycles_no_delete before delete on payroll_cycles for each row execute function prevent_hard_delete();
create trigger trg_overheads_no_delete before delete on overheads for each row execute function prevent_hard_delete();

-- ============================================================================
-- 7. ROW LEVEL SECURITY (TODO: Add RBAC policies in lib/auth phase)
-- ============================================================================

alter table branches enable row level security;
alter table wholesale_units enable row level security;
alter table menu_items enable row level security;
alter table customers enable row level security;
alter table sales enable row level security;
alter table sale_items enable row level security;
alter table shift_reconciliations enable row level security;
alter table handi_transfers enable row level security;
alter table vendor_expenses enable row level security;
alter table udhar_bills enable row level security;
alter table udhar_settlements enable row level security;
alter table udhar_settlement_allocations enable row level security;
alter table employees enable row level security;
alter table attendance_logs enable row level security;
alter table salary_advances enable row level security;
alter table payroll_cycles enable row level security;
alter table overheads enable row level security;
alter table lpg_cylinders enable row level security;
alter table retail_drinks_audits enable row level security;
