-- Shobha's Kitchen Intelligence System (SKIS v2.0) — Initial Schema
-- All financial amounts are integer paise (bigint).
-- Pure Veg lock enforced at DB level for SHOP_69 and shared_veg scopes.
-- Owner-only RLS gated by private.is_allowed_owner() -> public.allowed_owners.

create extension if not exists pgcrypto;
create schema if not exists private;

-- ============================================================================
-- 1. ENUM TYPES
-- ============================================================================

create type public.branch_code as enum ('SHOP_69', 'SHOP_118', 'BOTH', 'STAFF_ROOM');
create type public.menu_scope as enum ('shared_veg', 'SHOP_69', 'SHOP_118');
create type public.meal_slot as enum ('morning', 'afternoon', 'night');
create type public.diet_type as enum ('pure_veg', 'upvas', 'non_veg');
create type public.dish_type as enum ('nashta', 'dry_bhaji', 'gravy', 'dal', 'special', 'addon');
create type public.dish_status as enum ('core', 'trial', 'seasonal', 'backup');
create type public.panchang_lock_level as enum ('hard_nv_lock', 'upvas_focus', 'festive_surge', 'soft_veg_day');
create type public.override_action as enum ('add', 'remove', 'replace');
create type public.payment_mode as enum ('CASH', 'UPI', 'CREDIT_UDHARI');
create type public.staple_tag as enum ('lpg_cylinder', 'oil_tin', 'atta_sack');
create type public.day_rating as enum ('sold_out', 'normal', 'heavy_leftover');

-- ============================================================================
-- 2. CORE TABLES (11 TABLES FOR SPRINTS 1-3)
-- ============================================================================

create table public.allowed_owners (
  email text primary key check (email = lower(trim(email))),
  display_name text not null,
  created_at timestamptz not null default now()
);

create table public.dishes (
  id uuid primary key default gen_random_uuid(),
  name_en text not null,
  name_local text,
  photo_url text,
  meal_slot public.meal_slot not null,
  dish_type public.dish_type not null default 'dry_bhaji',
  diet_type public.diet_type not null,
  status public.dish_status not null default 'core',
  effort_level smallint not null default 2 check (effort_level between 1 and 3),
  t12_prep_cue text,
  core_ingredients text[] not null default '{}',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.menu_template_slots (
  id uuid primary key default gen_random_uuid(),
  day_number smallint not null check (day_number between 1 and 30),
  branch_scope public.menu_scope not null,
  meal_slot public.meal_slot not null,
  dish_id uuid not null references public.dishes(id) on delete cascade,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (day_number, branch_scope, meal_slot, dish_id)
);

create table public.menu_date_overrides (
  id uuid primary key default gen_random_uuid(),
  menu_date date not null,
  branch_scope public.menu_scope not null,
  meal_slot public.meal_slot not null,
  dish_id uuid not null references public.dishes(id) on delete cascade,
  action public.override_action not null default 'add',
  replaced_dish_id uuid references public.dishes(id) on delete set null,
  panchang_override boolean not null default false,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (menu_date, branch_scope, meal_slot, dish_id, action)
);

create table public.panchang_calendar (
  panchang_date date primary key,
  name_en text not null,
  name_mr text not null,
  lock_level public.panchang_lock_level not null,
  description text,
  created_at timestamptz not null default now()
);

create table public.month_intel_insights (
  id uuid primary key default gen_random_uuid(),
  month_number smallint not null check (month_number between 1 and 12),
  card_order smallint not null check (card_order between 1 and 4),
  category text not null,
  title text not null,
  summary text not null,
  action_tip text not null,
  created_at timestamptz not null default now(),
  unique (month_number, card_order)
);

create table public.vendors (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text,
  category text not null,
  branch_scope public.branch_code not null check (branch_scope in ('SHOP_69', 'SHOP_118', 'BOTH')),
  is_non_veg boolean not null default false,
  opening_balance_paise bigint not null default 0,
  is_deleted boolean not null default false,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint vendors_shop69_pure_veg check (not (branch_scope = 'SHOP_69' and is_non_veg = true))
);

create table public.money_transactions (
  id uuid primary key default gen_random_uuid(),
  txn_date date not null,
  branch public.branch_code not null,
  vendor_id uuid references public.vendors(id),
  amount_paise bigint not null check (amount_paise >= 0),
  payment_mode public.payment_mode not null,
  staple_tag public.staple_tag,
  chit_photo_url text,
  note text,
  is_deleted boolean not null default false,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.cash_custody_transfers (
  id uuid primary key default gen_random_uuid(),
  transfer_date date not null,
  from_holder text not null,
  to_holder text not null,
  amount_paise bigint not null check (amount_paise > 0),
  note text,
  is_deleted boolean not null default false,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.weekly_audits (
  id uuid primary key default gen_random_uuid(),
  week_start_date date not null,
  branch public.branch_code not null check (branch in ('SHOP_69', 'SHOP_118')),
  cash_total_paise bigint not null default 0 check (cash_total_paise >= 0),
  upi_total_paise bigint not null default 0 check (upi_total_paise >= 0),
  vendor_spend_paise bigint not null default 0 check (vendor_spend_paise >= 0),
  fixed_rent_share_paise bigint not null default 0 check (fixed_rent_share_paise >= 0),
  net_profit_paise bigint not null default 0,
  sheets_synced_at timestamptz,
  is_deleted boolean not null default false,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (week_start_date, branch)
);

create table public.day_signals (
  id uuid primary key default gen_random_uuid(),
  signal_date date not null,
  branch public.branch_code not null check (branch in ('SHOP_69', 'SHOP_118')),
  rating public.day_rating not null,
  context_chips text[] not null default '{}',
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (signal_date, branch)
);

-- ============================================================================
-- 3. INDEXES
-- ============================================================================

create index idx_dishes_slot_diet on public.dishes (meal_slot, diet_type, status) where is_active = true;
create index idx_template_slots_day_scope on public.menu_template_slots (day_number, branch_scope);
create index idx_date_overrides_date_scope on public.menu_date_overrides (menu_date, branch_scope);
create index idx_panchang_lock_level on public.panchang_calendar (lock_level);
create index idx_money_txns_branch_date on public.money_transactions (branch, txn_date) where is_deleted = false;
create index idx_money_txns_vendor on public.money_transactions (vendor_id) where is_deleted = false;
create index idx_money_txns_staple on public.money_transactions (staple_tag, branch, txn_date) where is_deleted = false;
create index idx_day_signals_date_branch on public.day_signals (signal_date, branch);

-- ============================================================================
-- 4. DOMAIN INVARIANT TRIGGERS (PURE VEG LOCK, UPDATED_AT, SOFT DELETE)
-- ============================================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.prevent_hard_delete()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'Hard deletes are forbidden on %. Use soft delete (is_deleted = true, deleted_at = now()).', tg_table_name;
end;
$$;

create or replace function public.enforce_pure_veg_scope()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_diet public.diet_type;
begin
  if new.branch_scope in ('SHOP_69', 'shared_veg') then
    select diet_type into v_diet from public.dishes where id = new.dish_id;
    if v_diet = 'non_veg' then
      raise exception 'Pure Veg Violation: non_veg dish (%) cannot be assigned to scope %.', new.dish_id, new.branch_scope;
    end if;
  end if;
  return new;
end;
$$;

create or replace function public.prevent_non_veg_flip_in_veg_scope()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.diet_type = 'non_veg' and old.diet_type <> 'non_veg' then
    if exists (
      select 1 from public.menu_template_slots
      where dish_id = new.id and branch_scope in ('SHOP_69', 'shared_veg')
    ) or exists (
      select 1 from public.menu_date_overrides
      where dish_id = new.id and branch_scope in ('SHOP_69', 'shared_veg')
    ) then
      raise exception 'Pure Veg Violation: dish % is currently assigned to SHOP_69 or shared_veg and cannot become non_veg.', new.id;
    end if;
  end if;
  return new;
end;
$$;

create trigger trg_dishes_updated_at before update on public.dishes for each row execute function public.set_updated_at();
create trigger trg_template_slots_updated_at before update on public.menu_template_slots for each row execute function public.set_updated_at();
create trigger trg_date_overrides_updated_at before update on public.menu_date_overrides for each row execute function public.set_updated_at();
create trigger trg_vendors_updated_at before update on public.vendors for each row execute function public.set_updated_at();
create trigger trg_money_txns_updated_at before update on public.money_transactions for each row execute function public.set_updated_at();
create trigger trg_cash_custody_updated_at before update on public.cash_custody_transfers for each row execute function public.set_updated_at();
create trigger trg_weekly_audits_updated_at before update on public.weekly_audits for each row execute function public.set_updated_at();
create trigger trg_day_signals_updated_at before update on public.day_signals for each row execute function public.set_updated_at();

create trigger trg_template_slots_pure_veg before insert or update on public.menu_template_slots for each row execute function public.enforce_pure_veg_scope();
create trigger trg_date_overrides_pure_veg before insert or update on public.menu_date_overrides for each row execute function public.enforce_pure_veg_scope();
create trigger trg_dishes_prevent_nv_flip before update of diet_type on public.dishes for each row execute function public.prevent_non_veg_flip_in_veg_scope();

create trigger trg_vendors_no_delete before delete on public.vendors for each row execute function public.prevent_hard_delete();
create trigger trg_money_txns_no_delete before delete on public.money_transactions for each row execute function public.prevent_hard_delete();
create trigger trg_cash_custody_no_delete before delete on public.cash_custody_transfers for each row execute function public.prevent_hard_delete();
create trigger trg_weekly_audits_no_delete before delete on public.weekly_audits for each row execute function public.prevent_hard_delete();

-- ============================================================================
-- 5. OWNER-ONLY RLS (ALLOWED_OWNERS)
-- ============================================================================

create or replace function private.is_allowed_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select auth.uid()) is not null
    and exists (
      select 1
      from public.allowed_owners
      where email = lower(coalesce((select auth.jwt() ->> 'email'), ''))
    );
$$;

revoke all on function private.is_allowed_owner() from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.is_allowed_owner() to authenticated;

grant usage on schema public to authenticated;
grant select, insert, update, delete on
  public.allowed_owners,
  public.dishes,
  public.menu_template_slots,
  public.menu_date_overrides,
  public.panchang_calendar,
  public.month_intel_insights,
  public.vendors,
  public.money_transactions,
  public.cash_custody_transfers,
  public.weekly_audits,
  public.day_signals
to authenticated;

alter table public.allowed_owners enable row level security;
alter table public.dishes enable row level security;
alter table public.menu_template_slots enable row level security;
alter table public.menu_date_overrides enable row level security;
alter table public.panchang_calendar enable row level security;
alter table public.month_intel_insights enable row level security;
alter table public.vendors enable row level security;
alter table public.money_transactions enable row level security;
alter table public.cash_custody_transfers enable row level security;
alter table public.weekly_audits enable row level security;
alter table public.day_signals enable row level security;

create policy "owner_select_allowed_owners" on public.allowed_owners for select to authenticated using ((select private.is_allowed_owner()));
create policy "owner_insert_allowed_owners" on public.allowed_owners for insert to authenticated with check ((select private.is_allowed_owner()));
create policy "owner_update_allowed_owners" on public.allowed_owners for update to authenticated using ((select private.is_allowed_owner())) with check ((select private.is_allowed_owner()));
create policy "owner_delete_allowed_owners" on public.allowed_owners for delete to authenticated using ((select private.is_allowed_owner()));

create policy "owner_select_dishes" on public.dishes for select to authenticated using ((select private.is_allowed_owner()));
create policy "owner_insert_dishes" on public.dishes for insert to authenticated with check ((select private.is_allowed_owner()));
create policy "owner_update_dishes" on public.dishes for update to authenticated using ((select private.is_allowed_owner())) with check ((select private.is_allowed_owner()));
create policy "owner_delete_dishes" on public.dishes for delete to authenticated using ((select private.is_allowed_owner()));

create policy "owner_select_menu_template_slots" on public.menu_template_slots for select to authenticated using ((select private.is_allowed_owner()));
create policy "owner_insert_menu_template_slots" on public.menu_template_slots for insert to authenticated with check ((select private.is_allowed_owner()));
create policy "owner_update_menu_template_slots" on public.menu_template_slots for update to authenticated using ((select private.is_allowed_owner())) with check ((select private.is_allowed_owner()));
create policy "owner_delete_menu_template_slots" on public.menu_template_slots for delete to authenticated using ((select private.is_allowed_owner()));

create policy "owner_select_menu_date_overrides" on public.menu_date_overrides for select to authenticated using ((select private.is_allowed_owner()));
create policy "owner_insert_menu_date_overrides" on public.menu_date_overrides for insert to authenticated with check ((select private.is_allowed_owner()));
create policy "owner_update_menu_date_overrides" on public.menu_date_overrides for update to authenticated using ((select private.is_allowed_owner())) with check ((select private.is_allowed_owner()));
create policy "owner_delete_menu_date_overrides" on public.menu_date_overrides for delete to authenticated using ((select private.is_allowed_owner()));

create policy "owner_select_panchang_calendar" on public.panchang_calendar for select to authenticated using ((select private.is_allowed_owner()));
create policy "owner_insert_panchang_calendar" on public.panchang_calendar for insert to authenticated with check ((select private.is_allowed_owner()));
create policy "owner_update_panchang_calendar" on public.panchang_calendar for update to authenticated using ((select private.is_allowed_owner())) with check ((select private.is_allowed_owner()));
create policy "owner_delete_panchang_calendar" on public.panchang_calendar for delete to authenticated using ((select private.is_allowed_owner()));

create policy "owner_select_month_intel_insights" on public.month_intel_insights for select to authenticated using ((select private.is_allowed_owner()));
create policy "owner_insert_month_intel_insights" on public.month_intel_insights for insert to authenticated with check ((select private.is_allowed_owner()));
create policy "owner_update_month_intel_insights" on public.month_intel_insights for update to authenticated using ((select private.is_allowed_owner())) with check ((select private.is_allowed_owner()));
create policy "owner_delete_month_intel_insights" on public.month_intel_insights for delete to authenticated using ((select private.is_allowed_owner()));

create policy "owner_select_vendors" on public.vendors for select to authenticated using ((select private.is_allowed_owner()));
create policy "owner_insert_vendors" on public.vendors for insert to authenticated with check ((select private.is_allowed_owner()));
create policy "owner_update_vendors" on public.vendors for update to authenticated using ((select private.is_allowed_owner())) with check ((select private.is_allowed_owner()));
create policy "owner_delete_vendors" on public.vendors for delete to authenticated using ((select private.is_allowed_owner()));

create policy "owner_select_money_transactions" on public.money_transactions for select to authenticated using ((select private.is_allowed_owner()));
create policy "owner_insert_money_transactions" on public.money_transactions for insert to authenticated with check ((select private.is_allowed_owner()));
create policy "owner_update_money_transactions" on public.money_transactions for update to authenticated using ((select private.is_allowed_owner())) with check ((select private.is_allowed_owner()));
create policy "owner_delete_money_transactions" on public.money_transactions for delete to authenticated using ((select private.is_allowed_owner()));

create policy "owner_select_cash_custody_transfers" on public.cash_custody_transfers for select to authenticated using ((select private.is_allowed_owner()));
create policy "owner_insert_cash_custody_transfers" on public.cash_custody_transfers for insert to authenticated with check ((select private.is_allowed_owner()));
create policy "owner_update_cash_custody_transfers" on public.cash_custody_transfers for update to authenticated using ((select private.is_allowed_owner())) with check ((select private.is_allowed_owner()));
create policy "owner_delete_cash_custody_transfers" on public.cash_custody_transfers for delete to authenticated using ((select private.is_allowed_owner()));

create policy "owner_select_weekly_audits" on public.weekly_audits for select to authenticated using ((select private.is_allowed_owner()));
create policy "owner_insert_weekly_audits" on public.weekly_audits for insert to authenticated with check ((select private.is_allowed_owner()));
create policy "owner_update_weekly_audits" on public.weekly_audits for update to authenticated using ((select private.is_allowed_owner())) with check ((select private.is_allowed_owner()));
create policy "owner_delete_weekly_audits" on public.weekly_audits for delete to authenticated using ((select private.is_allowed_owner()));

create policy "owner_select_day_signals" on public.day_signals for select to authenticated using ((select private.is_allowed_owner()));
create policy "owner_insert_day_signals" on public.day_signals for insert to authenticated with check ((select private.is_allowed_owner()));
create policy "owner_update_day_signals" on public.day_signals for update to authenticated using ((select private.is_allowed_owner())) with check ((select private.is_allowed_owner()));
create policy "owner_delete_day_signals" on public.day_signals for delete to authenticated using ((select private.is_allowed_owner()));

-- ============================================================================
-- 6. STORAGE BUCKETS (DISH PHOTOS & VENDOR CHITS)
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('dish-photos', 'dish-photos', false, 2097152, array['image/webp', 'image/jpeg', 'image/png']),
  ('vendor-chits', 'vendor-chits', false, 2097152, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;

create policy "owner_select_skis_storage"
  on storage.objects for select to authenticated
  using (bucket_id in ('dish-photos', 'vendor-chits') and (select private.is_allowed_owner()));

create policy "owner_insert_skis_storage"
  on storage.objects for insert to authenticated
  with check (bucket_id in ('dish-photos', 'vendor-chits') and (select private.is_allowed_owner()));

create policy "owner_update_skis_storage"
  on storage.objects for update to authenticated
  using (bucket_id in ('dish-photos', 'vendor-chits') and (select private.is_allowed_owner()))
  with check (bucket_id in ('dish-photos', 'vendor-chits') and (select private.is_allowed_owner()));

create policy "owner_delete_skis_storage"
  on storage.objects for delete to authenticated
  using (bucket_id in ('dish-photos', 'vendor-chits') and (select private.is_allowed_owner()));
