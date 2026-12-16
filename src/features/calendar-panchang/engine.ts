import type { Database } from "@/lib/supabase/database.types";
import type { DishWithDisplay, MealSlot } from "@/features/dishes/schema";

export type OperationalBranch = "SHOP_69" | "SHOP_118";
export type MenuScope = Database["public"]["Enums"]["menu_scope"];
export type PanchangLockLevel =
  Database["public"]["Enums"]["panchang_lock_level"];

export type TemplateSlotRow =
  Database["public"]["Tables"]["menu_template_slots"]["Row"];
export type DateOverrideRow =
  Database["public"]["Tables"]["menu_date_overrides"]["Row"];
export type PanchangRow =
  Database["public"]["Tables"]["panchang_calendar"]["Row"];
export type MonthIntelRow =
  Database["public"]["Tables"]["month_intel_insights"]["Row"];

export interface ResolvedDishEntry {
  dish: DishWithDisplay;
  source: "mirrored_shared_veg" | "branch_delta" | "date_override";
  branchScope: MenuScope;
  overrideId?: string;
  templateSlotId?: string;
  lockedByPanchang: boolean;
  panchangOverridden: boolean;
}

export interface SanityWarning {
  kind: "texture_clash" | "shift_overload" | "recent_repeat";
  slot?: MealSlot;
  dishId?: string;
  message: string;
}

export interface ResolvedDayMenu {
  date: string;
  dayNumber: number;
  branch: OperationalBranch;
  panchang: PanchangRow | null;
  hasPanchangOverride: boolean;
  slots: Record<MealSlot, ResolvedDishEntry[]>;
  warnings: SanityWarning[];
}

export interface PickerDishOption {
  dish: DishWithDisplay;
  usedDaysAgo: number | null;
  isPinnedUpvas: boolean;
  isLockedByPanchang: boolean;
}

const EPOCH_UTC_MS = Date.UTC(2026, 0, 1);
const MS_PER_DAY = 86_400_000;

export function parseUtcDateMs(dateStr: string): number {
  const [y, m, d] = dateStr.split("-").map(Number);
  return Date.UTC(y, (m || 1) - 1, d || 1);
}

export function diffDays(targetDateStr: string, pastDateStr: string): number {
  return Math.round(
    (parseUtcDateMs(targetDateStr) - parseUtcDateMs(pastDateStr)) / MS_PER_DAY,
  );
}

/**
 * Deterministic 1..30 cycle anchored on 2026-01-01 = Day 1.
 */
export function getTemplateDayNumber(dateStr: string): number {
  const daysSinceEpoch = Math.floor(
    (parseUtcDateMs(dateStr) - EPOCH_UTC_MS) / MS_PER_DAY,
  );
  const mod = ((daysSinceEpoch % 30) + 30) % 30;
  return mod + 1;
}

export function getAllowedScopesForBranch(
  branch: OperationalBranch,
): MenuScope[] {
  return branch === "SHOP_69"
    ? ["shared_veg", "SHOP_69"]
    : ["shared_veg", "SHOP_118"];
}

export function resolveMenuForDate(params: {
  date: string;
  branch: OperationalBranch;
  templateSlots: TemplateSlotRow[];
  overrides: DateOverrideRow[];
  dishesById: Map<string, DishWithDisplay>;
  panchang: PanchangRow | null;
  recentHistory?: Map<string, string>;
}): ResolvedDayMenu {
  const {
    date,
    branch,
    templateSlots,
    overrides,
    dishesById,
    panchang,
    recentHistory,
  } = params;

  const dayNumber = getTemplateDayNumber(date);
  const allowedScopes = getAllowedScopesForBranch(branch);
  const slots: Record<MealSlot, ResolvedDishEntry[]> = {
    morning: [],
    afternoon: [],
    night: [],
  };

  // 1. Start from Master 30-Day Template (Mirror + Delta)
  const dayTemplateRows = templateSlots
    .filter(
      (row) =>
        row.day_number === dayNumber &&
        allowedScopes.includes(row.branch_scope),
    )
    .sort((a, b) => a.sort_order - b.sort_order);

  for (const row of dayTemplateRows) {
    const dish = dishesById.get(row.dish_id);
    if (!dish || !dish.is_active) continue;
    // Hard invariant: SHOP_69 never renders non_veg
    if (branch === "SHOP_69" && dish.diet_type === "non_veg") continue;

    slots[row.meal_slot].push({
      dish,
      source:
        row.branch_scope === "shared_veg"
          ? "mirrored_shared_veg"
          : "branch_delta",
      branchScope: row.branch_scope,
      templateSlotId: row.id,
      lockedByPanchang: false,
      panchangOverridden: false,
    });
  }

  // 2. Apply live date overrides chronologically (never mutating master template)
  const dayOverrides = overrides
    .filter(
      (ov) => ov.menu_date === date && allowedScopes.includes(ov.branch_scope),
    )
    .sort((a, b) => a.created_at.localeCompare(b.created_at));

  const hasDateLevelPanchangOverride = dayOverrides.some(
    (ov) => ov.panchang_override,
  );

  for (const ov of dayOverrides) {
    const slotList = slots[ov.meal_slot];

    if (ov.action === "remove") {
      slots[ov.meal_slot] = slotList.filter(
        (entry) => entry.dish.id !== ov.dish_id,
      );
      continue;
    }

    const dish = dishesById.get(ov.dish_id);
    if (!dish || !dish.is_active) continue;
    if (branch === "SHOP_69" && dish.diet_type === "non_veg") continue;

    if (ov.action === "replace" && ov.replaced_dish_id) {
      const idx = slotList.findIndex(
        (entry) => entry.dish.id === ov.replaced_dish_id,
      );
      const nextEntry: ResolvedDishEntry = {
        dish,
        source: "date_override",
        branchScope: ov.branch_scope,
        overrideId: ov.id,
        lockedByPanchang: false,
        panchangOverridden: ov.panchang_override,
      };
      if (idx >= 0) {
        slotList[idx] = nextEntry;
      } else {
        slotList.push(nextEntry);
      }
      continue;
    }

    if (ov.action === "add") {
      const existingIdx = slotList.findIndex(
        (entry) => entry.dish.id === ov.dish_id,
      );
      const entry: ResolvedDishEntry = {
        dish,
        source: "date_override",
        branchScope: ov.branch_scope,
        overrideId: ov.id,
        lockedByPanchang: false,
        panchangOverridden: ov.panchang_override,
      };
      if (existingIdx >= 0) {
        slotList[existingIdx] = entry;
      } else {
        slotList.push(entry);
      }
    }
  }

  // 3. Enforce Panchang hard_nv_lock on SHOP_118 unless explicitly overridden
  const isHardNvLock =
    branch === "SHOP_118" && panchang?.lock_level === "hard_nv_lock";

  if (isHardNvLock) {
    for (const slot of ["morning", "afternoon", "night"] as const) {
      slots[slot] = slots[slot].map((entry) => {
        if (entry.dish.diet_type !== "non_veg") return entry;
        const overridden =
          entry.panchangOverridden || hasDateLevelPanchangOverride;
        return {
          ...entry,
          lockedByPanchang: !overridden,
          panchangOverridden: overridden,
        };
      });
    }
  }

  const warnings = analyzeDayMenu(slots, recentHistory ?? new Map(), date);

  return {
    date,
    dayNumber,
    branch,
    panchang,
    hasPanchangOverride: hasDateLevelPanchangOverride,
    slots,
    warnings,
  };
}

export function sortPaletteForPicker(params: {
  dishes: DishWithDisplay[];
  mealSlot: MealSlot;
  branch: OperationalBranch;
  panchang: PanchangRow | null;
  panchangOverrideActive?: boolean;
  lastUsedMap: Map<string, string>;
  targetDate: string;
}): PickerDishOption[] {
  const {
    dishes,
    mealSlot,
    branch,
    panchang,
    panchangOverrideActive = false,
    lastUsedMap,
    targetDate,
  } = params;

  const pinUpvas =
    panchang?.lock_level === "hard_nv_lock" ||
    panchang?.lock_level === "upvas_focus";
  const lockNonVeg =
    branch === "SHOP_118" &&
    panchang?.lock_level === "hard_nv_lock" &&
    !panchangOverrideActive;

  return dishes
    .filter((d) => {
      if (!d.is_active) return false;
      if (d.meal_slot !== mealSlot) return false;
      // SHOP_69 must NEVER see non_veg dishes in picker
      if (branch === "SHOP_69" && d.diet_type === "non_veg") return false;
      return true;
    })
    .map((dish): PickerDishOption => {
      const lastDate = lastUsedMap.get(dish.id);
      let usedDaysAgo: number | null = null;
      if (lastDate && lastDate !== targetDate) {
        const delta = diffDays(targetDate, lastDate);
        if (delta > 0) usedDaysAgo = delta;
      }

      return {
        dish,
        usedDaysAgo,
        isPinnedUpvas: Boolean(pinUpvas && dish.diet_type === "upvas"),
        isLockedByPanchang: lockNonVeg && dish.diet_type === "non_veg",
      };
    })
    .sort((a, b) => {
      // 1. Pinned upvas first on auspicious days
      if (a.isPinnedUpvas !== b.isPinnedUpvas) {
        return a.isPinnedUpvas ? -1 : 1;
      }
      // 2. Unlocked before Panchang-locked
      if (a.isLockedByPanchang !== b.isLockedByPanchang) {
        return a.isLockedByPanchang ? 1 : -1;
      }
      // 3. Core before trial/seasonal/backup
      const statusRank = { core: 0, trial: 1, seasonal: 2, backup: 3 };
      const diffRank = statusRank[a.dish.status] - statusRank[b.dish.status];
      if (diffRank !== 0) return diffRank;
      return a.dish.name_en.localeCompare(b.dish.name_en);
    });
}

export function analyzeDayMenu(
  slots: Record<MealSlot, ResolvedDishEntry[]>,
  recentHistory: Map<string, string>,
  targetDate: string,
): SanityWarning[] {
  const warnings: SanityWarning[] = [];
  const seenRepeats = new Set<string>();

  for (const slot of ["morning", "afternoon", "night"] as const) {
    const activeEntries = slots[slot].filter((e) => !e.lockedByPanchang);
    const dishes = activeEntries.map((e) => e.dish);

    // 1. Texture clash: 2+ dry_bhaji with 0 gravy in the same slot
    const dryCount = dishes.filter((d) => d.dish_type === "dry_bhaji").length;
    const gravyCount = dishes.filter((d) => d.dish_type === "gravy").length;
    if (dryCount >= 2 && gravyCount === 0) {
      warnings.push({
        kind: "texture_clash",
        slot,
        message: `Texture clash (${slot}): ${dryCount} dry bhajis with no gravy.`,
      });
    }

    // 2. Shift overload: 2+ effort_level === 3 dishes in the same slot
    const heavyCount = dishes.filter((d) => d.effort_level === 3).length;
    if (heavyCount >= 2) {
      warnings.push({
        kind: "shift_overload",
        slot,
        message: `Shift overload (${slot}): ${heavyCount} high-effort (Level 3) dishes.`,
      });
    }

    // 3. Repeat within 4 days
    for (const dish of dishes) {
      if (seenRepeats.has(dish.id)) continue;
      const lastUsed = recentHistory.get(dish.id);
      if (!lastUsed) continue;
      const delta = diffDays(targetDate, lastUsed);
      if (delta >= 1 && delta <= 4) {
        seenRepeats.add(dish.id);
        warnings.push({
          kind: "recent_repeat",
          slot,
          dishId: dish.id,
          message: `Repeat within 4d: ${dish.name_en} was used ${delta}d ago.`,
        });
      }
    }
  }

  return warnings;
}

/**
 * Computes a map of dish_id -> most recent date before `targetDate`
 * across a window of resolved dates (up to 30 days back).
 */
export function buildLastUsedMap(params: {
  targetDate: string;
  branch: OperationalBranch;
  templateSlots: TemplateSlotRow[];
  overrides: DateOverrideRow[];
  dishesById: Map<string, DishWithDisplay>;
  lookbackDays?: number;
}): Map<string, string> {
  const {
    targetDate,
    branch,
    templateSlots,
    overrides,
    dishesById,
    lookbackDays = 14,
  } = params;

  const targetMs = parseUtcDateMs(targetDate);
  const lastUsed = new Map<string, string>();

  for (let offset = 1; offset <= lookbackDays; offset += 1) {
    const d = new Date(targetMs - offset * MS_PER_DAY);
    const dateStr = d.toISOString().slice(0, 10);
    const resolved = resolveMenuForDate({
      date: dateStr,
      branch,
      templateSlots,
      overrides,
      dishesById,
      panchang: null,
    });
    for (const slot of ["morning", "afternoon", "night"] as const) {
      for (const entry of resolved.slots[slot]) {
        if (!lastUsed.has(entry.dish.id)) {
          lastUsed.set(entry.dish.id, dateStr);
        }
      }
    }
  }

  return lastUsed;
}
