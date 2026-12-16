-- Shobha's Kitchen Intelligence System (SKIS v2.0) — Sprint 2 Autopilot Migration
-- 1. Track Plan B override reason on menu_date_overrides
-- 2. Enforce vendor category & meat_118 pure-veg scope invariants
-- 3. Add ingredient_baselines for 30-Day Bulk Buy Calculator

alter table public.menu_date_overrides
  add column if not exists override_reason text not null default 'manual'
  check (override_reason in ('manual', 'plan_b', 'panchang'));

update public.vendors
set category = 'other'
where category not in ('sabzi', 'kirana', 'dairy', 'meat_118', 'gas', 'other');

alter table public.vendors
  drop constraint if exists vendors_category_check;

alter table public.vendors
  add constraint vendors_category_check
  check (category in ('sabzi', 'kirana', 'dairy', 'meat_118', 'gas', 'other'));

alter table public.vendors
  drop constraint if exists vendors_meat118_scope_check;

alter table public.vendors
  add constraint vendors_meat118_scope_check
  check (not (category = 'meat_118' and (branch_scope in ('SHOP_69', 'BOTH') or is_non_veg = false)));

create table if not exists public.ingredient_baselines (
  ingredient_key text primary key check (ingredient_key = lower(trim(ingredient_key))),
  display_name text not null,
  qty_per_run numeric(10, 2) not null check (qty_per_run > 0),
  unit text not null default 'kg',
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_ingredient_baselines_updated_at on public.ingredient_baselines;
create trigger trg_ingredient_baselines_updated_at
  before update on public.ingredient_baselines
  for each row execute function public.set_updated_at();

alter table public.ingredient_baselines enable row level security;

drop policy if exists "owner_select_ingredient_baselines" on public.ingredient_baselines;
create policy "owner_select_ingredient_baselines"
  on public.ingredient_baselines for select to authenticated
  using ((select private.is_allowed_owner()));

drop policy if exists "owner_insert_ingredient_baselines" on public.ingredient_baselines;
create policy "owner_insert_ingredient_baselines"
  on public.ingredient_baselines for insert to authenticated
  with check ((select private.is_allowed_owner()));

drop policy if exists "owner_update_ingredient_baselines" on public.ingredient_baselines;
create policy "owner_update_ingredient_baselines"
  on public.ingredient_baselines for update to authenticated
  using ((select private.is_allowed_owner()))
  with check ((select private.is_allowed_owner()));

drop policy if exists "owner_delete_ingredient_baselines" on public.ingredient_baselines;
create policy "owner_delete_ingredient_baselines"
  on public.ingredient_baselines for delete to authenticated
  using ((select private.is_allowed_owner()));

grant select, insert, update, delete on public.ingredient_baselines to authenticated;
