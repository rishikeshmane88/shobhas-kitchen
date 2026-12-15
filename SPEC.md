# Shobha's Kitchen Intelligent System — Master Spec (v1.0)

## 1. Branch & Kitchen Rules (Strict Domain Constraints)
- **Shop 69 (`SHOP_69`)**: Pure Veg Kitchen & Counter (Rent: ₹42,000/mo).
  - Handles bulk vegetarian cooking (dal, veg curries, veg thalis, bhakri/roti) and veg counter/parcels.
  - HARD RULE: Non-veg items (chicken, mutton, eggs, fish/prawns) must NEVER appear in Shop 69 POS, Shop 69 inventory, or transfers into Shop 69.
- **Shop 118 (`SHOP_118`)**: Veg + Non-Veg Dining & Takeaway (Rent: ₹75,000/mo).
  - Receives prepared veg handis from Shop 69.
  - Handles all non-veg procurement, prep, cooking, and dining/takeaway (both veg and non-veg menus).
- **Staff Dormitory (`STAFF_ROOM`)**: Shared housing (Rent: ₹15,000/mo; split 50/50 across branches).
- **Shifts**: Morning (07:00–15:30) and Evening (17:30–23:30), 7 days/week.

## 2. Tech Stack & Architecture
- **Frontend**: Next.js (App Router, TypeScript), Tailwind CSS, Mobile-First PWA with offline IndexedDB write queue.
- **Primary Backend**: Supabase (PostgreSQL + Auth + Storage for vendor slip photos).
- **Reporting Mirror**: Bidirectional/batched sync to 6 structured Google Sheets:
  1. `01_Daily_Sales_Transfers` (Sheet 1: Sales & Shift Close, Sheet 2: Handi Transfers)
  2. `02_Vendor_Expenses_Daily`
  3. `03_Major_Expenses_Overheads`
  4. `04_Customer_Credit_Udhar`
  5. `05_Employee_Attendance`
  6. `06_Employee_Payroll`
- **Data Integrity**:
  - Store all currency amounts as integer paise (`amount_paise`) or strict 2-decimal numeric; never raw JS float math without rounding.
  - Audit Immutability: Soft deletes only (`is_deleted`, `deleted_at`, `updated_by`). Never hard-delete financial rows.
  - Foreign Keys: `Bill_ID`, `Worker_ID`, `Customer_ID`, `Transfer_ID`, `Batch_ID`, `Entry_ID`, `Expense_ID`.
- **RBAC**:
  - `FLOOR_STAFF` / `CASHIER`: Access to Tabs 1–5 (Branch-scoped). Cannot view P&L, full payroll balances, or vendor liabilities.
  - `OWNER`: Full access to Tabs 1–6, overrides, and sign-offs.

## 3. The 6 Mobile Tabs & Core Formulas
- **Tab 1 — Daily Sales & Register Close**:
  - Quick keypad (Thalis, Methi Vati ₹60, Besan Chilla, Thepla, Parathas, Bottled Water, Cold Drinks).
  - Payment modes: `CASH`, `UPI` (with ref), `SPLIT`, `UDHAR`.
  - Shift Close (15:30 & 23:30):
    `Theoretical_Cash = Opening_Float + Cash_Sales + Udhar_Cash_Recoveries - Petty_Cash_Outflows`
    `Variance = Physical_Cash - Theoretical_Cash` (Flag if `ABS(Variance) > ₹50`).
  - Retail Drinks Audit: `Shrinkage = (Opening + Received - POS_Sold - Kitchen_Use) - Physical_Count` (Flag if `> 2 units`).
- **Tab 2 — Handi Transfers & Recipe Yields**:
  - Veg Handis dispatched from `SHOP_69` -> received at `SHOP_118`.
  - `Transfer_Variance_% = ((Dispatched_Kg - Received_Kg) / Dispatched_Kg) * 100` (Flag if `> 2.5%`).
  - Raw-to-cooked yield tracking (e.g., 10kg raw mutton -> 7.2kg cooked at `SHOP_118`). Flag portion drift `> 4%`.
- **Tab 3 — Daily Vendor Slips & Cash Expenses**:
  - Photo upload + wholesale unit conversions:
    - Ladi Pav: `1 Patra = 24 Pavs`
    - Eggs: `1 Crate = 30 Eggs` | `1 Century = 100 Eggs`
    - Milk: `1 Crate = 12 Liters (24 x 500ml)`
    - Cooking Oil: `1 Tin = 15.0 L (13.65 kg)`
    - Onions/Potatoes: `1 Borla = 50.0 kg`
  - Payment status: `PAID_CASH` / `PAID_UPI` vs `PENDING_CREDIT` (Pending Credit increases Vendor Payables without touching Cash Drawer).
  - Branch Tag: `SHOP_69`, `SHOP_118`, or `BOTH_COMMON`.
- **Tab 4 — Customer Udhar & Mess Ledger**:
  - Mobile-number-first search (`Customer_ID` disambiguates duplicate names).
  - Enforce `Credit_Limit`. Partial settlements apply strictly **FIFO** to oldest open `Bill_ID`.
  - One-tap WhatsApp (`wa.me`) reminder & receipt link.
- **Tab 5 — Staff Attendance & Advance Tracker**:
  - 18 rotating workers (`SK-EMP-01` to `SK-EMP-18`), Present (`0.0` absence) by default. One tap: Half-Day (`0.5`) or Absent (`1.0`).
  - Paid leave cap: `2.0` days/month (`Unpaid_Days = MAX(0, Total_Absence_Units - 2.0)`).
  - Cash advance logger links directly to daily Petty Cash Outflows.
- **Tab 6 — Executive P&L, Payables & Overheads (Owner Only)**:
  - Payroll: `Per_Day_Rate = Base_Salary / Days_In_Month` (exact 28/29/30/31 days); `Net_Salary = Base - (Unpaid_Days * Per_Day_Rate) - Advances`.
  - Staggered Payout Backlog status: `UNPAID`, `PARTIALLY_PAID`, `FULLY_SETTLED` (tracks previous-month arrears + active month).
  - Overheads: Fixed rent (₹1.32L), MSEDCL electricity (>20% seasonal spike alert), 19kg LPG cylinder timer (>15% burn-time drop alert).
  - Multi-branch P&L incorporating internal veg handi transfer values and common overhead splits.

## 4. Multi-Agent Coding Rules
- Free-tier feature branches must ONLY edit their assigned `app/(tabs)/<module>/` and `components/<module>/` folders.
- NEVER modify `types/schema.ts`, `supabase/migrations/`, or `lib/auth/` from a feature branch.
- Pure calculation logic goes in `lib/engines/*.ts` with Vitest unit tests.