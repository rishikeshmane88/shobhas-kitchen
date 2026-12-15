-- Shobha's Kitchen Intelligent System — Seed Data (Phase 0)
-- Idempotent seed script for wholesale units, 18 employees, and base menu items.

-- ============================================================================
-- 1. WHOLESALE UNIT CONVERSIONS
-- ============================================================================

insert into wholesale_units (unit, base_unit, base_qty, weight_kg, description) values
  ('PATRA', 'PAV', 24.000, null, 'Ladi Pav: 1 Patra = 24 Pavs'),
  ('EGG_CRATE', 'EGG', 30.000, null, 'Eggs: 1 Crate = 30 Eggs'),
  ('EGG_CENTURY', 'EGG', 100.000, null, 'Eggs: 1 Century = 100 Eggs'),
  ('MILK_CRATE', 'LITER', 12.000, null, 'Milk: 1 Crate = 12 Liters (24 x 500ml)'),
  ('OIL_TIN', 'LITER', 15.000, 13.650, 'Cooking Oil: 1 Tin = 15.0 L (13.65 kg)'),
  ('BORLA', 'KG', 50.000, 50.000, 'Onions/Potatoes: 1 Borla = 50.0 kg'),
  ('PIECE', 'PIECE', 1.000, null, 'Single Piece'),
  ('KG', 'KG', 1.000, 1.000, 'Kilogram'),
  ('LITER', 'LITER', 1.000, null, 'Liter')
on conflict (unit) do nothing;

-- ============================================================================
-- 2. 18 ROTATING EMPLOYEES (SK-EMP-01 to SK-EMP-18)
-- ============================================================================
-- TODO: Replace placeholder names and base_salary_paise (₹15,000 = 1500000 paise) with actual payroll figures.

insert into employees (worker_id, full_name, home_branch, role, base_salary_paise, mobile, is_active, joined_on, created_by) values
  ('SK-EMP-01', 'Worker 01', 'SHOP_69', 'CASHIER', 1500000, null, true, '2026-01-01', 'seed'),
  ('SK-EMP-02', 'Worker 02', 'SHOP_69', 'FLOOR_STAFF', 1500000, null, true, '2026-01-01', 'seed'),
  ('SK-EMP-03', 'Worker 03', 'SHOP_69', 'FLOOR_STAFF', 1500000, null, true, '2026-01-01', 'seed'),
  ('SK-EMP-04', 'Worker 04', 'SHOP_69', 'FLOOR_STAFF', 1500000, null, true, '2026-01-01', 'seed'),
  ('SK-EMP-05', 'Worker 05', 'SHOP_69', 'FLOOR_STAFF', 1500000, null, true, '2026-01-01', 'seed'),
  ('SK-EMP-06', 'Worker 06', 'SHOP_69', 'FLOOR_STAFF', 1500000, null, true, '2026-01-01', 'seed'),
  ('SK-EMP-07', 'Worker 07', 'SHOP_69', 'FLOOR_STAFF', 1500000, null, true, '2026-01-01', 'seed'),
  ('SK-EMP-08', 'Worker 08', 'SHOP_69', 'FLOOR_STAFF', 1500000, null, true, '2026-01-01', 'seed'),
  ('SK-EMP-09', 'Worker 09', 'SHOP_118', 'CASHIER', 1500000, null, true, '2026-01-01', 'seed'),
  ('SK-EMP-10', 'Worker 10', 'SHOP_118', 'FLOOR_STAFF', 1500000, null, true, '2026-01-01', 'seed'),
  ('SK-EMP-11', 'Worker 11', 'SHOP_118', 'FLOOR_STAFF', 1500000, null, true, '2026-01-01', 'seed'),
  ('SK-EMP-12', 'Worker 12', 'SHOP_118', 'FLOOR_STAFF', 1500000, null, true, '2026-01-01', 'seed'),
  ('SK-EMP-13', 'Worker 13', 'SHOP_118', 'FLOOR_STAFF', 1500000, null, true, '2026-01-01', 'seed'),
  ('SK-EMP-14', 'Worker 14', 'SHOP_118', 'FLOOR_STAFF', 1500000, null, true, '2026-01-01', 'seed'),
  ('SK-EMP-15', 'Worker 15', 'SHOP_118', 'FLOOR_STAFF', 1500000, null, true, '2026-01-01', 'seed'),
  ('SK-EMP-16', 'Worker 16', 'SHOP_118', 'FLOOR_STAFF', 1500000, null, true, '2026-01-01', 'seed'),
  ('SK-EMP-17', 'Worker 17', 'SHOP_118', 'FLOOR_STAFF', 1500000, null, true, '2026-01-01', 'seed'),
  ('SK-EMP-18', 'Worker 18', 'SHOP_118', 'FLOOR_STAFF', 1500000, null, true, '2026-01-01', 'seed')
on conflict (worker_id) do nothing;

-- ============================================================================
-- 3. BASE MENU ITEMS (FIXED UUIDS FOR IDEMPOTENT SEEDING)
-- ============================================================================
-- TODO: Verify/adjust placeholder menu prices (except Methi Vati ₹60 = 6000 paise).

-- Shop 69 (Pure Veg ONLY)
insert into menu_items (id, name, branch, dietary_type, price_paise, category, is_active, created_by) values
  ('10000000-0000-4000-8000-000000000001', 'Veg Thali', 'SHOP_69', 'VEG', 12000, 'Thali', true, 'seed'),
  ('10000000-0000-4000-8000-000000000002', 'Methi Vati', 'SHOP_69', 'VEG', 6000, 'Special', true, 'seed'),
  ('10000000-0000-4000-8000-000000000003', 'Besan Chilla', 'SHOP_69', 'VEG', 5000, 'Breakfast', true, 'seed'),
  ('10000000-0000-4000-8000-000000000004', 'Thepla', 'SHOP_69', 'VEG', 4000, 'Bread', true, 'seed'),
  ('10000000-0000-4000-8000-000000000005', 'Aloo Paratha', 'SHOP_69', 'VEG', 6000, 'Bread', true, 'seed'),
  ('10000000-0000-4000-8000-000000000006', 'Bottled Water', 'SHOP_69', 'VEG', 2000, 'Beverage', true, 'seed'),
  ('10000000-0000-4000-8000-000000000007', 'Cold Drink', 'SHOP_69', 'VEG', 4000, 'Beverage', true, 'seed')
on conflict (id) do nothing;

-- Shop 118 (Veg + Non-Veg)
insert into menu_items (id, name, branch, dietary_type, price_paise, category, is_active, created_by) values
  ('20000000-0000-4000-8000-000000000001', 'Veg Thali', 'SHOP_118', 'VEG', 12000, 'Thali', true, 'seed'),
  ('20000000-0000-4000-8000-000000000002', 'Methi Vati', 'SHOP_118', 'VEG', 6000, 'Special', true, 'seed'),
  ('20000000-0000-4000-8000-000000000003', 'Besan Chilla', 'SHOP_118', 'VEG', 5000, 'Breakfast', true, 'seed'),
  ('20000000-0000-4000-8000-000000000004', 'Thepla', 'SHOP_118', 'VEG', 4000, 'Bread', true, 'seed'),
  ('20000000-0000-4000-8000-000000000005', 'Aloo Paratha', 'SHOP_118', 'VEG', 6000, 'Bread', true, 'seed'),
  ('20000000-0000-4000-8000-000000000006', 'Bottled Water', 'SHOP_118', 'VEG', 2000, 'Beverage', true, 'seed'),
  ('20000000-0000-4000-8000-000000000007', 'Cold Drink', 'SHOP_118', 'VEG', 4000, 'Beverage', true, 'seed'),
  ('20000000-0000-4000-8000-000000000008', 'Chicken Thali', 'SHOP_118', 'NON_VEG', 20000, 'Thali', true, 'seed'),
  ('20000000-0000-4000-8000-000000000009', 'Mutton Thali', 'SHOP_118', 'NON_VEG', 28000, 'Thali', true, 'seed'),
  ('20000000-0000-4000-8000-000000000010', 'Egg Curry', 'SHOP_118', 'NON_VEG', 13000, 'Curry', true, 'seed')
on conflict (id) do nothing;
