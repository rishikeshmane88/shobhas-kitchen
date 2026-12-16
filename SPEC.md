# Shobha's Kitchen Intelligence System (SKIS) — Master Spec v2.0

## 1. Core Philosophy (Non-Negotiable)
- **Owner-Only App:** Zero worker logins, zero cashier POS keypads, zero handi/leftover weighing. Workers will not touch this app.
- **Fault-Tolerant & Zero-Guilt:** Under 60 seconds of daily owner input. Skipping 3–4 days must never break the system or create a backlog.
- **Mobile-First:** Design strictly for one-thumb mobile usage (`390x844` viewport) with a sticky 4-tab bottom navigation bar.

## 2. Branch, Kitchen & Business Invariants
- **Shop 69 (`SHOP_69`):** Pure Veg Kitchen & Counter (Rent: ₹42,000/mo).
  - **HARD LOCK (DB + UI):** `non_veg` dishes, non-veg vendors, or non-veg inventory must NEVER appear in or transfer into `SHOP_69`.
- **Shop 118 (`SHOP_118`):** Veg + Non-Veg Dining & Takeaway (Rent: ₹75,000/mo).
  - Uses **Mirror + Delta** planning: inherits `SHOP_69` shared veg core automatically and adds only Shop 118 non-veg/special deltas.
- **Staff Room (`STAFF_ROOM`):** Shared housing (Rent: ₹15,000/mo, split 50/50 across branches). Total fixed rent = ₹1,32,000/mo.
- **Marathi Panchang Guardrail:** On auspicious Hindu Marathi dates (Ekadashi, Sankashti, Shravan Mondays, Ganpati, Navratri, Mahashivratri, Ram Navami, Hanuman Jayanti, Mahavir Jayanti), hard-lock `non_veg` dishes in `SHOP_118` (deliberate 1-tap owner override allowed) and pin `upvas` dishes to the top of the palette.
- **Wholesale Unit Presets:**
  - Ladi Pav: `1 Patra = 24 Pavs`
  - Eggs: `1 Crate = 30 Eggs` | `1 Century = 100 Eggs`
  - Milk: `1 Crate = 12 L`
  - Cooking Oil: `1 Tin = 15 L`
  - Onions/Potatoes: `1 Borla = 50 kg`

## 3. Tech Stack & Engineering Guardrails
- **Stack:** Next.js (App Router, TypeScript strict), Tailwind CSS, `shadcn/ui`, Zod validation, Vitest for pure logic engines.
- **Backend:** Supabase (PostgreSQL + Auth + Storage via `@supabase/ssr` with server-side `supabase.auth.getUser()`).
- **Access Control:** Strict RLS gated by an `allowed_owners` email table.
- **Financial Integrity:**
  - Store all currency as integer paise (`amount_paise`); never do raw JS float currency math.
  - Soft-delete only (`is_deleted`, `deleted_at`) on all financial and vendor rows. Never hard-delete.
- **Mobile Uploads:** Compress all dish photos and vendor chit photos client-side to WebP (max 800px) before uploading to Supabase Storage.
- **Backup Sync:** Server-side idempotent Google Sheets sync on weekly branch audits.
- **Architecture:** Feature-sliced folders under `src/features/<module>/` (UI + Zod + Server Actions + `engine.ts`). Keep `src/app/` routes thin.

## 4. The 4 Mobile Tabs & Scope

### Tab 1: `Command` (The 5 PM Autopilot Home)
- **5 PM Tomorrow Card:** Auto-reads tomorrow's resolved menu for both shops and outputs:
  1. **Tell the Cook:** Aggregated T-12 night prep cues (English + Marathi/Hindi) with 1-tap copy/WhatsApp.
  2. **Buy Tomorrow:** Vendor-grouped raw ingredients with interactive checkboxes to untick stock on hand + 1-tap WhatsApp (`wa.me`) order dispatch.
- **1-Tap Plan B Swap:** Instantly swap any disrupted dish on Today's Card to a pre-tagged `backup` dish.
- **1-Tap Daily WhatsApp Menu Card:** Branded copyable text + downloadable PNG menu card for morning WhatsApp Status.
- **Red Flags Only:** Surface LPG/Oil/Atta burn-interval alerts, MSEDCL electricity spikes (>20%), and weekly vendor spend spikes (>20%).

### Tab 2: `Menu` (Dish Palette, 30-Day Calendar & Month Intel)
- **Dish Registry (Palette):** Individual dish cards (e.g., Poha, Aloo Bhaji, Soybean Rassa — NOT full thalis). Quick 20-second form: Name (EN + Marathi/Hindi), Photo (optional), Meal Slot (`morning`/`afternoon`/`night`), Dish Type (`nashta`/`dry_bhaji`/`gravy`/`dal`/`special`/`addon`), Diet (`pure_veg`/`upvas`/`non_veg`), Status (`core`/`trial`/`seasonal`/`backup`), Effort (`1–3`), T-12 Prep Cue, Core Ingredients.
- **30-Day Template + Live Monthly Calendar:** Master Day 1–30 loop mapped onto real dates. Live date overrides never mutate the Master 30-Day template.
- **Day Builder Drawer:** Tap date -> Morning / Afternoon / Night sections -> tap `+ Pick from Palette` (auto-filtered by slot, shows `Used Xd ago` badge).
- **Quiet Sanity Checks:** Soft warnings for texture clash (2 dry bhajis), shift overload (2 high-effort dishes), or repeats within 4 days.
- **Month Intel Panel:** 12-month Mumbai restaurant business cards (Shravan, Monsoon produce margins, Winter specials, Salary week, festival demand).

### Tab 3: `Money` (2-Tap Money Rail & Sunday Audit)
- **Floating `+` 2-Tap Logger:**
  - *Bill/Payout:* Branch (`SHOP_69`/`SHOP_118`/`BOTH`) -> Vendor -> Amount -> Mode (`CASH`/`UPI`/`CREDIT_UDHARI`) -> Optional Staple Tag (`lpg_cylinder`/`oil_tin`/`atta_sack`) -> Optional Chit Photo (human visual proof only, NO AI OCR).
  - *Cash Handoff:* `From` -> `To` -> Amount (tracks live family cash custody across leads and bank deposits).
- **Vendor Udhari Ledger:** Postgres-computed running balances + 1-tap WhatsApp payment confirmation.
- **Purchase-Interval Leak Radar:** Tracks days between `lpg_cylinder`, `oil_tin`, and `atta_sack` purchases per branch to flag silent leaks automatically.
- **Sunday 10-Min Weekly Branch Audit:** Enter weekly Cash + UPI totals per branch; auto-calculates true Weekly Net Profit (`SHOP_69` vs `SHOP_118`) including fixed rent share and syncs idempotently to Google Sheets.
- *(Optional Sprint 3 Add-ons — build only when explicitly prompted: Customer Udhar FIFO Ledger & 18-Worker Present-by-Default Attendance/Advance Payroll with 2 paid leaves/month.)*

### Tab 4: `Signals` (2-Second Food Data & Bulk Savings)
- **1-Tap Day Rating:** `Sold Out` / `Normal` / `Heavy Leftover` + optional context chip (`Rain`, `Festival`, `Staff Short`, `Taste`).
- **60-Day Food Patterns:** Links menu days + signals + weekly cash to flag top combos and repeat leftover dishes.
- **Trial Dish Tracker:** Tracks `trial` dishes and prompts "Promote to Core or Retire?" after 3 runs.
- **30-Day Wholesale Bulk Buy Calculator:** Aggregates monthly core ingredients across the 30-day template for bulk purchasing.

## 5. Build Sequence & Verification Rules
- **Sprint 1:** Foundation, Owner Auth + RLS, full Supabase schema via MCP, Dish Registry, 30-Day Calendar + Marathi Panchang + Month Intel.
- **Sprint 2:** 5 PM Autopilot Home (Tell the Cook, Buy Tomorrow WhatsApp, Plan B Swap, Daily Menu Card, Bulk Buy Calculator).
- **Sprint 3:** 2-Tap Money Rail, Cash Custody, Leak Radar, Sunday Audit + Google Sheets Sync, Signals & PWA install.
- **Verification Gate:** Every sprint must pass `npx tsc --noEmit`, `npm run build`, Vitest unit tests on pure logic engines, and an automated `/browser` check at `390x844` mobile viewport with zero console errors.