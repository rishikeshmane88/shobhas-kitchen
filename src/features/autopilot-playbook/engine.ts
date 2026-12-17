import {
  parseUtcDateMs,
  resolveMenuForDate,
  type DateOverrideRow,
  type MenuScope,
  type OperationalBranch,
  type PanchangRow,
  type ResolvedDayMenu,
  type TemplateSlotRow,
} from "@/features/calendar-panchang/engine";
import {
  MEAL_SLOTS,
  MEAL_SLOT_LABELS,
  type DietType,
  type DishWithDisplay,
  type MealSlot,
} from "@/features/dishes/schema";
import type {
  IngredientBaselineRow,
  VendorCategory,
  VendorRow,
} from "@/features/autopilot-playbook/schema";

const MS_PER_DAY = 86_400_000;

export type BuyCategory = Exclude<VendorCategory, "other"> | "unassigned";

export interface DualBranchMenus {
  date: string;
  shop69: ResolvedDayMenu;
  shop118: ResolvedDayMenu;
}

export interface CookPrepItem {
  key: string;
  dishId: string;
  nameEn: string;
  nameLocal: string | null;
  mealSlot: MealSlot;
  dietType: DietType;
  cueText: string;
}

export interface CookPrepBrief {
  date: string;
  sharedAndShop69: CookPrepItem[];
  shop118Specials: CookPrepItem[];
  panchang: PanchangRow | null;
}

export interface BuyTomorrowItem {
  ingredientKey: string;
  displayName: string;
  category: BuyCategory;
  branches: OperationalBranch[];
  dishNames: string[];
  checked: boolean;
  qtyNote: string;
}

export interface BuyTomorrowGroup {
  groupKey: string;
  category: BuyCategory;
  categoryLabel: string;
  vendor: VendorRow | null;
  items: BuyTomorrowItem[];
}

export interface WholesaleUnitPreset {
  label: string;
  unitName: string;
  packSize: number;
  baseUnit: "kg" | "L" | "pcs";
}

export interface BulkBuyIngredientItem {
  ingredientKey: string;
  displayName: string;
  group: "dry_staple" | "perishable";
  category: BuyCategory;
  daysUsed: number;
  totalAppearances: number;
  dishesUsing: string[];
  wholesalePreset: WholesaleUnitPreset | null;
  baselineQtyPerRun: number | null;
  baselineUnit: "kg" | "L" | "pcs";
  monthlyTotalQty: number | null;
  wholesalePacksNeeded: number | null;
}

const BUY_CATEGORY_ORDER: BuyCategory[] = [
  "sabzi",
  "dairy",
  "meat_118",
  "kirana",
  "gas",
  "unassigned",
];

export const BUY_CATEGORY_LABELS: Record<BuyCategory, string> = {
  sabzi: "Sabzi & Produce",
  dairy: "Dairy & Milk",
  meat_118: "Meat & Eggs (Shop 118 Only)",
  kirana: "Kirana & Dry Staples",
  gas: "LPG & Fuel",
  unassigned: "Other / Unassigned",
};

export function getIstTodayAndTomorrow(now: Date = new Date()): {
  today: string;
  tomorrow: string;
} {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const today = formatter.format(now);
  const tomorrowMs = parseUtcDateMs(today) + MS_PER_DAY;
  const tomorrow = new Date(tomorrowMs).toISOString().slice(0, 10);
  return { today, tomorrow };
}

export function formatHumanDate(dateStr: string): string {
  const ms = parseUtcDateMs(dateStr);
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(ms));
}

export function resolveDualBranchMenus(params: {
  date: string;
  templateSlots: TemplateSlotRow[];
  overrides: DateOverrideRow[];
  dishesById: Map<string, DishWithDisplay>;
  panchangMap: Map<string, PanchangRow>;
}): DualBranchMenus {
  const { date, templateSlots, overrides, dishesById, panchangMap } = params;
  const panchang = panchangMap.get(date) ?? null;

  return {
    date,
    shop69: resolveMenuForDate({
      date,
      branch: "SHOP_69",
      templateSlots,
      overrides,
      dishesById,
      panchang,
    }),
    shop118: resolveMenuForDate({
      date,
      branch: "SHOP_118",
      templateSlots,
      overrides,
      dishesById,
      panchang,
    }),
  };
}

export function buildCookPrepBrief(tomorrowMenus: DualBranchMenus): CookPrepBrief {
  const sharedAndShop69: CookPrepItem[] = [];
  const shop118Specials: CookPrepItem[] = [];
  const seenShared = new Set<string>();
  const seen118 = new Set<string>();

  for (const slot of MEAL_SLOTS) {
    for (const entry of tomorrowMenus.shop69.slots[slot]) {
      if (entry.lockedByPanchang) continue;
      if (entry.dish.diet_type === "non_veg") continue;
      const key = `${slot}:${entry.dish.id}`;
      if (seenShared.has(key)) continue;
      seenShared.add(key);
      sharedAndShop69.push({
        key: `s69-${key}`,
        dishId: entry.dish.id,
        nameEn: entry.dish.name_en,
        nameLocal: entry.dish.name_local,
        mealSlot: slot,
        dietType: entry.dish.diet_type,
        cueText:
          entry.dish.t12_prep_cue?.trim() ||
          `Standard prep for ${entry.dish.name_en}`,
      });
    }

    for (const entry of tomorrowMenus.shop118.slots[slot]) {
      if (entry.lockedByPanchang) continue;
      const key = `${slot}:${entry.dish.id}`;
      // Skip items already listed under Shared Veg / Shop 69
      if (entry.source === "mirrored_shared_veg" || seenShared.has(key)) {
        continue;
      }
      if (seen118.has(key)) continue;
      seen118.add(key);
      shop118Specials.push({
        key: `s118-${key}`,
        dishId: entry.dish.id,
        nameEn: entry.dish.name_en,
        nameLocal: entry.dish.name_local,
        mealSlot: slot,
        dietType: entry.dish.diet_type,
        cueText:
          entry.dish.t12_prep_cue?.trim() ||
          `Standard prep for ${entry.dish.name_en}`,
      });
    }
  }

  return {
    date: tomorrowMenus.date,
    sharedAndShop69,
    shop118Specials,
    panchang: tomorrowMenus.shop118.panchang ?? tomorrowMenus.shop69.panchang,
  };
}

export function formatCookPrepWhatsAppText(brief: CookPrepBrief): string {
  const lines: string[] = [
    `*Shobha's Kitchen — Night Prep (T-12)*`,
    `For: ${formatHumanDate(brief.date)}`,
  ];

  if (brief.panchang) {
    lines.push(
      `Panchang: ${brief.panchang.name_en} (${brief.panchang.name_mr})`,
    );
  }

  if (brief.sharedAndShop69.length > 0) {
    lines.push("", "*Shared Veg / Shop 69:*");
    for (const item of brief.sharedAndShop69) {
      const local = item.nameLocal ? ` (${item.nameLocal})` : "";
      lines.push(
        `- [${MEAL_SLOT_LABELS[item.mealSlot]}] ${item.nameEn}${local}: ${item.cueText}`,
      );
    }
  }

  if (brief.shop118Specials.length > 0) {
    lines.push("", "*Shop 118 Specials & Non-Veg:*");
    for (const item of brief.shop118Specials) {
      const local = item.nameLocal ? ` (${item.nameLocal})` : "";
      lines.push(
        `- [${MEAL_SLOT_LABELS[item.mealSlot]}] ${item.nameEn}${local}: ${item.cueText}`,
      );
    }
  }

  if (
    brief.sharedAndShop69.length === 0 &&
    brief.shop118Specials.length === 0
  ) {
    lines.push("", "No dishes scheduled for tomorrow yet.");
  }

  return lines.join("\n");
}

export function normalizeIngredientKey(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, " ");
}

export function categorizeIngredient(rawName: string): BuyCategory {
  const name = normalizeIngredientKey(rawName);
  if (
    /\b(chicken|mutton|fish|prawn|prawns|egg|eggs|kombdi|komdi|anda|keema|bombil|surmai|pomfret|meat)\b/.test(
      name,
    )
  ) {
    return "meat_118";
  }
  if (
    /\b(milk|curd|dahi|paneer|taak|buttermilk|butter|ghee|shrikhand|cheese|cream)\b/.test(
      name,
    )
  ) {
    return "dairy";
  }
  if (/\b(lpg|cylinder|gas)\b/.test(name)) {
    return "gas";
  }
  if (
    /\b(potato|batata|onion|kanda|tomato|methi|palak|spinach|coriander|kothimbir|chilli|mirchi|ginger|garlic|lasun|lemon|limbu|brinjal|vangi|gobi|cauliflower|cabbage|matar|peas|bhindi|carrot|gajar|beans|cucumber|kakdi|curry leaves|kadi patta|gourd|dudhi|bhopla|shimla|capsicum|vegetable|sabzi)\b/.test(
      name,
    )
  ) {
    return "sabzi";
  }
  if (
    /\b(poha|sabudana|peanut|shengdana|dal|toor|moong|chana|masoor|urad|besan|atta|flour|rava|sooji|rice|oil|sugar|tea|jaggery|gur|coconut|khobra|soya|soyabean|spice|masala|jeera|haldi|salt|papad|kokum|tamarind|imli|ladi pav|pav|rajgira|singhada|matki|rajma|chawli|wheat|maida|mustard|rai|hing|til)\b/.test(
      name,
    )
  ) {
    return "kirana";
  }
  return "unassigned";
}

function matchVendorForCategory(
  category: BuyCategory,
  branches: OperationalBranch[],
  vendors: VendorRow[],
): VendorRow | null {
  if (category === "unassigned") return null;

  const active = vendors.filter((v) => !v.is_deleted && v.category === category);
  if (active.length === 0) return null;

  if (category === "meat_118") {
    // Hard pure-veg lock: meat_118 can ONLY bind to a SHOP_118 vendor
    return (
      active.find((v) => v.branch_scope === "SHOP_118") ?? null
    );
  }

  if (branches.length > 1) {
    return (
      active.find((v) => v.branch_scope === "BOTH") ??
      active[0] ??
      null
    );
  }

  const singleBranch = branches[0];
  return (
    active.find((v) => v.branch_scope === singleBranch) ??
    active.find((v) => v.branch_scope === "BOTH") ??
    active[0] ??
    null
  );
}

export function buildBuyTomorrowList(
  tomorrowMenus: DualBranchMenus,
  vendors: VendorRow[],
): BuyTomorrowGroup[] {
  const ingredientMap = new Map<
    string,
    {
      displayName: string;
      category: BuyCategory;
      branches: Set<OperationalBranch>;
      dishNames: Set<string>;
    }
  >();

  const collectBranch = (
    branch: OperationalBranch,
    menu: ResolvedDayMenu,
  ) => {
    for (const slot of MEAL_SLOTS) {
      for (const entry of menu.slots[slot]) {
        if (entry.lockedByPanchang) continue;
        // Defensive pure-veg guard
        if (branch === "SHOP_69" && entry.dish.diet_type === "non_veg") {
          continue;
        }
        for (const rawIng of entry.dish.core_ingredients) {
          const clean = rawIng.trim();
          if (!clean) continue;
          const key = normalizeIngredientKey(clean);
          const category = categorizeIngredient(clean);

          // Hard pure-veg rule: meat_118 or non_veg items NEVER tag SHOP_69
          const effectiveBranch: OperationalBranch =
            category === "meat_118" || entry.dish.diet_type === "non_veg"
              ? "SHOP_118"
              : branch;

          const existing = ingredientMap.get(key);
          if (existing) {
            existing.branches.add(effectiveBranch);
            existing.dishNames.add(entry.dish.name_en);
          } else {
            ingredientMap.set(key, {
              displayName: clean,
              category,
              branches: new Set([effectiveBranch]),
              dishNames: new Set([entry.dish.name_en]),
            });
          }
        }
      }
    }
  };

  collectBranch("SHOP_69", tomorrowMenus.shop69);
  collectBranch("SHOP_118", tomorrowMenus.shop118);

  const grouped = new Map<BuyCategory, BuyTomorrowItem[]>();
  for (const cat of BUY_CATEGORY_ORDER) {
    grouped.set(cat, []);
  }

  for (const [key, data] of ingredientMap.entries()) {
    const branchesList: OperationalBranch[] =
      data.category === "meat_118"
        ? ["SHOP_118"]
        : Array.from(data.branches).sort();

    grouped.get(data.category)!.push({
      ingredientKey: key,
      displayName: data.displayName,
      category: data.category,
      branches: branchesList,
      dishNames: Array.from(data.dishNames),
      checked: true,
      qtyNote: "",
    });
  }

  const result: BuyTomorrowGroup[] = [];
  for (const cat of BUY_CATEGORY_ORDER) {
    const items = grouped.get(cat) ?? [];
    if (items.length === 0) continue;
    items.sort((a, b) => a.displayName.localeCompare(b.displayName));

    const branchUnion = Array.from(
      new Set(items.flatMap((item) => item.branches)),
    ) as OperationalBranch[];
    const vendor = matchVendorForCategory(cat, branchUnion, vendors);

    result.push({
      groupKey: vendor ? `${cat}:${vendor.id}` : `${cat}:unassigned`,
      category: cat,
      categoryLabel: BUY_CATEGORY_LABELS[cat],
      vendor,
      items,
    });
  }

  return result;
}

export function normalizeIndianPhoneForWa(phone?: string | null): string {
  if (!phone) return "";
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  if (digits.length >= 11) return digits;
  return "";
}

export function buildVendorWhatsAppOrderUrl(params: {
  phone?: string | null;
  vendorName?: string | null;
  date: string;
  items: BuyTomorrowItem[];
}): string | null {
  const selected = params.items.filter((item) => item.checked);
  if (selected.length === 0) return null;

  const greeting = params.vendorName
    ? `Namaste ${params.vendorName},`
    : "Namaste,";
  const lines = [
    greeting,
    `Shobha's Kitchen order for ${formatHumanDate(params.date)}:`,
    "",
    ...selected.map((item) => {
      const qty = item.qtyNote.trim() ? ` — ${item.qtyNote.trim()}` : "";
      const branchTag =
        item.branches.length === 1 && item.branches[0] === "SHOP_118"
          ? " (Shop 118)"
          : "";
      return `• ${item.displayName}${qty}${branchTag}`;
    }),
    "",
    "Please confirm morning delivery. Thank you!",
  ];

  const encoded = encodeURIComponent(lines.join("\n"));
  const waPhone = normalizeIndianPhoneForWa(params.phone);
  return waPhone
    ? `https://wa.me/${waPhone}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
}

export function getEligiblePlanBBackups(params: {
  dishToSwap: DishWithDisplay;
  branch: OperationalBranch;
  scope: MenuScope;
  dishes: DishWithDisplay[];
  panchang: PanchangRow | null;
  panchangOverrideActive?: boolean;
}): DishWithDisplay[] {
  const {
    dishToSwap,
    branch,
    scope,
    dishes,
    panchang,
    panchangOverrideActive = false,
  } = params;

  const forbidNonVeg =
    branch === "SHOP_69" ||
    scope === "SHOP_69" ||
    scope === "shared_veg" ||
    (branch === "SHOP_118" &&
      panchang?.lock_level === "hard_nv_lock" &&
      !panchangOverrideActive);

  const pinUpvas =
    panchang?.lock_level === "hard_nv_lock" ||
    panchang?.lock_level === "upvas_focus";

  return dishes
    .filter((d) => {
      if (!d.is_active) return false;
      if (d.status !== "backup") return false;
      if (d.id === dishToSwap.id) return false;
      if (forbidNonVeg && d.diet_type === "non_veg") return false;
      return true;
    })
    .sort((a, b) => {
      const aSameSlot = a.meal_slot === dishToSwap.meal_slot;
      const bSameSlot = b.meal_slot === dishToSwap.meal_slot;
      if (aSameSlot !== bSameSlot) return aSameSlot ? -1 : 1;
      if (pinUpvas) {
        const aUpvas = a.diet_type === "upvas";
        const bUpvas = b.diet_type === "upvas";
        if (aUpvas !== bUpvas) return aUpvas ? -1 : 1;
      }
      return a.name_en.localeCompare(b.name_en);
    });
}

export function getWholesalePresetForIngredient(
  ingredientName: string,
): WholesaleUnitPreset | null {
  const key = normalizeIngredientKey(ingredientName);
  if (/\b(potato|batata|onion|kanda)\b/.test(key)) {
    return {
      label: "1 Borla = 50 kg",
      unitName: "Borla",
      packSize: 50,
      baseUnit: "kg",
    };
  }
  if (/\b(cooking oil|oil)\b/.test(key)) {
    return {
      label: "1 Tin = 15 L",
      unitName: "Tin",
      packSize: 15,
      baseUnit: "L",
    };
  }
  if (/\bmilk\b/.test(key)) {
    return {
      label: "1 Crate = 12 L",
      unitName: "Crate",
      packSize: 12,
      baseUnit: "L",
    };
  }
  if (/\b(egg|eggs)\b/.test(key)) {
    return {
      label: "1 Crate = 30 Eggs",
      unitName: "Crate",
      packSize: 30,
      baseUnit: "pcs",
    };
  }
  if (/\b(ladi pav|pav)\b/.test(key)) {
    return {
      label: "1 Patra = 24 Pavs",
      unitName: "Patra",
      packSize: 24,
      baseUnit: "pcs",
    };
  }
  return null;
}

export function calculateMonthlyBulkBuy(
  templateSlots: TemplateSlotRow[],
  dishes: DishWithDisplay[],
  baselines: IngredientBaselineRow[] = [],
): BulkBuyIngredientItem[] {
  const dishesById = new Map(dishes.map((d) => [d.id, d]));
  const baselineMap = new Map(
    baselines.map((b) => [normalizeIngredientKey(b.ingredient_key), b]),
  );

  // Deduplicate (day_number, meal_slot, dish_id) across the 30-day cycle
  const seenSlotDish = new Set<string>();
  const tracker = new Map<
    string,
    {
      displayName: string;
      category: BuyCategory;
      days: Set<number>;
      appearances: number;
      dishesUsing: Set<string>;
    }
  >();

  for (const slot of templateSlots) {
    if (slot.day_number < 1 || slot.day_number > 30) continue;
    const dish = dishesById.get(slot.dish_id);
    if (!dish || !dish.is_active) continue;
    // Pure-veg guard on template scan
    if (
      (slot.branch_scope === "SHOP_69" || slot.branch_scope === "shared_veg") &&
      dish.diet_type === "non_veg"
    ) {
      continue;
    }

    const slotDishKey = `${slot.day_number}:${slot.meal_slot}:${dish.id}`;
    if (seenSlotDish.has(slotDishKey)) continue;
    seenSlotDish.add(slotDishKey);

    for (const rawIng of dish.core_ingredients) {
      const clean = rawIng.trim();
      if (!clean) continue;
      const key = normalizeIngredientKey(clean);
      const category = categorizeIngredient(clean);

      const entry = tracker.get(key);
      if (entry) {
        entry.days.add(slot.day_number);
        entry.appearances += 1;
        entry.dishesUsing.add(dish.name_en);
      } else {
        tracker.set(key, {
          displayName: clean,
          category,
          days: new Set([slot.day_number]),
          appearances: 1,
          dishesUsing: new Set([dish.name_en]),
        });
      }
    }
  }

  const items: BulkBuyIngredientItem[] = [];
  for (const [key, data] of tracker.entries()) {
    const group: "dry_staple" | "perishable" =
      data.category === "sabzi" ||
      data.category === "dairy" ||
      data.category === "meat_118"
        ? "perishable"
        : "dry_staple";

    const preset = getWholesalePresetForIngredient(data.displayName);
    const savedBaseline = baselineMap.get(key);

    const baselineUnit: "kg" | "L" | "pcs" =
      savedBaseline?.unit === "L" || savedBaseline?.unit === "pcs"
        ? savedBaseline.unit
        : (preset?.baseUnit ?? "kg");

    const baselineQtyPerRun = savedBaseline
      ? Number(savedBaseline.qty_per_run)
      : null;

    const monthlyTotalQty =
      baselineQtyPerRun !== null
        ? Number((baselineQtyPerRun * data.appearances).toFixed(2))
        : null;

    const wholesalePacksNeeded =
      monthlyTotalQty !== null &&
      preset &&
      baselineUnit === preset.baseUnit
        ? Math.ceil(monthlyTotalQty / preset.packSize)
        : null;

    items.push({
      ingredientKey: key,
      displayName: data.displayName,
      group,
      category: data.category,
      daysUsed: data.days.size,
      totalAppearances: data.appearances,
      dishesUsing: Array.from(data.dishesUsing),
      wholesalePreset: preset,
      baselineQtyPerRun,
      baselineUnit,
      monthlyTotalQty,
      wholesalePacksNeeded,
    });
  }

  return items.sort((a, b) => {
    if (b.daysUsed !== a.daysUsed) return b.daysUsed - a.daysUsed;
    if (b.totalAppearances !== a.totalAppearances) {
      return b.totalAppearances - a.totalAppearances;
    }
    return a.displayName.localeCompare(b.displayName);
  });
}

export function formatBulkBuyWhatsAppText(
  items: BulkBuyIngredientItem[],
): string {
  const lines = ["*Shobha's Kitchen — 30-Day Wholesale Bulk Buy List*", ""];
  for (const item of items) {
    const qtyPart =
      item.monthlyTotalQty !== null
        ? item.wholesalePacksNeeded !== null && item.wholesalePreset
          ? ` → ${item.monthlyTotalQty} ${item.baselineUnit} (~${item.wholesalePacksNeeded} ${item.wholesalePreset.unitName})`
          : ` → ${item.monthlyTotalQty} ${item.baselineUnit}`
        : item.wholesalePreset
          ? ` (${item.wholesalePreset.label})`
          : "";
    lines.push(
      `• ${item.displayName}: ${item.daysUsed}d/mo (${item.totalAppearances} batches)${qtyPart}`,
    );
  }
  return lines.join("\n");
}

export type WeeklySpecialBannerId =
  | "tuesday_puran_poli"
  | "thursday_maswadi"
  | "weekend_special";

export type SpecialPosterPresetId =
  | "tuesday_puran_poli"
  | "thursday_maswadi"
  | "unlimited_chicken"
  | "party_orders";

export interface WeeklySpecialBanner {
  id: WeeklySpecialBannerId;
  badge: string;
  title: string;
  subtitle: string;
  posterPresetId: SpecialPosterPresetId;
}

export function getWeeklySpecialBanner(
  dateStr: string,
): WeeklySpecialBanner | null {
  const dayOfWeek = new Date(parseUtcDateMs(dateStr)).getUTCDay();
  if (dayOfWeek === 2) {
    return {
      id: "tuesday_puran_poli",
      badge: "मंगळवार स्पेशल",
      title: "Puran Poli Thali · ₹150",
      subtitle:
        "2 Puran Poli, Amti/Saar, Indrayani Bhat, Kurdai, Bhaji & Kanda-Limbu",
      posterPresetId: "tuesday_puran_poli",
    };
  }
  if (dayOfWeek === 4) {
    return {
      id: "thursday_maswadi",
      badge: "गुरुवार स्पेशल",
      title: "Junnar Maswadi Thali · ₹200",
      subtitle:
        "Maswadi Rassa, Maswadi, Bhat, Bhakari, Papad & Kanda-Limbu (8 PM)",
      posterPresetId: "thursday_maswadi",
    };
  }
  if (dayOfWeek === 0 || dayOfWeek === 6) {
    return {
      id: "weekend_special",
      badge: "Weekend Special",
      title: "Palak Thalipeeth & Unlimited Chicken Thali · ₹350",
      subtitle:
        "Weekend Thalipeeth at Shop 69 · Unlimited Pieces, Rassa, Bhakari & Indrayani Rice at Shop 118",
      posterPresetId: "unlimited_chicken",
    };
  }
  return null;
}
