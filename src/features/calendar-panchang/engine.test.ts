import { describe, expect, it } from "vitest";
import type { DishWithDisplay } from "@/features/dishes/schema";
import {
  analyzeDayMenu,
  getTemplateDayNumber,
  resolveMenuForDate,
  sortPaletteForPicker,
  type DateOverrideRow,
  type PanchangRow,
  type TemplateSlotRow,
} from "./engine";

function makeDish(
  id: string,
  overrides: Partial<DishWithDisplay>,
): DishWithDisplay {
  const now = "2026-12-15T00:00:00Z";
  return {
    id,
    name_en: "Test Dish",
    name_local: null,
    photo_url: null,
    meal_slot: "afternoon",
    dish_type: "dry_bhaji",
    diet_type: "pure_veg",
    status: "core",
    effort_level: 2,
    t12_prep_cue: null,
    core_ingredients: [],
    is_active: true,
    created_at: now,
    updated_at: now,
    ...overrides,
  };
}

function makeTemplateSlot(
  id: string,
  dayNumber: number,
  branchScope: TemplateSlotRow["branch_scope"],
  mealSlot: TemplateSlotRow["meal_slot"],
  dishId: string,
): TemplateSlotRow {
  const now = "2026-12-15T00:00:00Z";
  return {
    id,
    day_number: dayNumber,
    branch_scope: branchScope,
    meal_slot: mealSlot,
    dish_id: dishId,
    sort_order: 0,
    created_at: now,
    updated_at: now,
  };
}

describe("calendar-panchang pure engine", () => {
  const aloo = makeDish("d-aloo", {
    name_en: "Aloo Bhaji",
    meal_slot: "afternoon",
    diet_type: "pure_veg",
    dish_type: "dry_bhaji",
    effort_level: 1,
  });
  const bhindi = makeDish("d-bhindi", {
    name_en: "Bhindi Fry",
    meal_slot: "afternoon",
    diet_type: "pure_veg",
    dish_type: "dry_bhaji",
    effort_level: 3,
  });
  const paneer = makeDish("d-paneer", {
    name_en: "Paneer Masala",
    meal_slot: "afternoon",
    diet_type: "pure_veg",
    dish_type: "gravy",
    effort_level: 3,
  });
  const sabudana = makeDish("d-sabudana", {
    name_en: "Sabudana Khichdi",
    meal_slot: "morning",
    diet_type: "upvas",
    dish_type: "nashta",
    effort_level: 2,
  });
  const chicken = makeDish("d-chicken", {
    name_en: "Chicken Sukka",
    meal_slot: "night",
    diet_type: "non_veg",
    dish_type: "special",
    effort_level: 3,
  });

  const dishesById = new Map<string, DishWithDisplay>([
    [aloo.id, aloo],
    [bhindi.id, bhindi],
    [paneer.id, paneer],
    [sabudana.id, sabudana],
    [chicken.id, chicken],
  ]);

  it("maps dates deterministically onto Days 1..30", () => {
    expect(getTemplateDayNumber("2026-01-01")).toBe(1);
    expect(getTemplateDayNumber("2026-01-30")).toBe(30);
    expect(getTemplateDayNumber("2026-01-31")).toBe(1);
  });

  it("applies Mirror+Delta for SHOP_118 and hard-blocks non_veg in SHOP_69", () => {
    const targetDate = "2026-12-16";
    const dayNum = getTemplateDayNumber(targetDate);

    const templateSlots: TemplateSlotRow[] = [
      makeTemplateSlot("s1", dayNum, "shared_veg", "afternoon", aloo.id),
      makeTemplateSlot("s2", dayNum, "SHOP_118", "night", chicken.id),
      // Even if corrupt data existed on SHOP_69, engine must strip non_veg
      makeTemplateSlot("s3", dayNum, "SHOP_69", "night", chicken.id),
    ];

    const shop69 = resolveMenuForDate({
      date: targetDate,
      branch: "SHOP_69",
      templateSlots,
      overrides: [],
      dishesById,
      panchang: null,
    });
    expect(shop69.slots.afternoon).toHaveLength(1);
    expect(shop69.slots.afternoon[0].source).toBe("mirrored_shared_veg");
    expect(shop69.slots.night).toHaveLength(0);

    const shop118 = resolveMenuForDate({
      date: targetDate,
      branch: "SHOP_118",
      templateSlots,
      overrides: [],
      dishesById,
      panchang: null,
    });
    expect(shop118.slots.afternoon[0].dish.id).toBe(aloo.id);
    expect(shop118.slots.afternoon[0].source).toBe("mirrored_shared_veg");
    expect(shop118.slots.night[0].dish.id).toBe(chicken.id);
    expect(shop118.slots.night[0].source).toBe("branch_delta");
  });

  it("applies live date overrides without mutating master template", () => {
    const targetDate = "2026-12-16";
    const nextCycleDate = "2027-01-15"; // 30 days later -> same template day
    const dayNum = getTemplateDayNumber(targetDate);
    expect(getTemplateDayNumber(nextCycleDate)).toBe(dayNum);

    const templateSlots: TemplateSlotRow[] = [
      makeTemplateSlot("s1", dayNum, "shared_veg", "afternoon", aloo.id),
    ];

    const overrides: DateOverrideRow[] = [
      {
        id: "ov1",
        menu_date: targetDate,
        branch_scope: "shared_veg",
        meal_slot: "afternoon",
        dish_id: paneer.id,
        action: "replace",
        replaced_dish_id: aloo.id,
        panchang_override: false,
        override_reason: "manual",
        note: null,
        created_at: "2026-12-15T00:00:00Z",
        updated_at: "2026-12-15T00:00:00Z",
      },
    ];

    const dec16 = resolveMenuForDate({
      date: targetDate,
      branch: "SHOP_69",
      templateSlots,
      overrides,
      dishesById,
      panchang: null,
    });
    expect(dec16.slots.afternoon.map((e) => e.dish.id)).toEqual([paneer.id]);

    const jan15 = resolveMenuForDate({
      date: nextCycleDate,
      branch: "SHOP_69",
      templateSlots,
      overrides,
      dishesById,
      panchang: null,
    });
    expect(jan15.slots.afternoon.map((e) => e.dish.id)).toEqual([aloo.id]);
  });

  it("locks non_veg on hard_nv_lock Ekadashi in SHOP_118 unless overridden and pins upvas", () => {
    const ekadashiDate = "2026-12-20";
    const dayNum = getTemplateDayNumber(ekadashiDate);
    const ekadashi: PanchangRow = {
      panchang_date: ekadashiDate,
      name_en: "Mokshada Ekadashi",
      name_mr: "मोक्षदा एकादशी",
      lock_level: "hard_nv_lock",
      description: "Ekadashi fast",
      created_at: "2026-12-15T00:00:00Z",
    };

    const templateSlots: TemplateSlotRow[] = [
      makeTemplateSlot("s1", dayNum, "SHOP_118", "night", chicken.id),
    ];

    const lockedResult = resolveMenuForDate({
      date: ekadashiDate,
      branch: "SHOP_118",
      templateSlots,
      overrides: [],
      dishesById,
      panchang: ekadashi,
    });
    expect(lockedResult.slots.night[0].lockedByPanchang).toBe(true);

    // Picker pins upvas to top and marks non_veg locked on SHOP_118, excludes non_veg on SHOP_69
    const morningPicker118 = sortPaletteForPicker({
      dishes: [
        makeDish("d-poha", { name_en: "Kanda Poha", meal_slot: "morning" }),
        sabudana,
      ],
      mealSlot: "morning",
      branch: "SHOP_118",
      panchang: ekadashi,
      lastUsedMap: new Map(),
      targetDate: ekadashiDate,
    });
    expect(morningPicker118[0].dish.id).toBe(sabudana.id);
    expect(morningPicker118[0].isPinnedUpvas).toBe(true);

    const nightPicker69 = sortPaletteForPicker({
      dishes: [chicken],
      mealSlot: "night",
      branch: "SHOP_69",
      panchang: ekadashi,
      lastUsedMap: new Map(),
      targetDate: ekadashiDate,
    });
    expect(nightPicker69).toHaveLength(0);

    // With deliberate owner override
    const overriddenResult = resolveMenuForDate({
      date: ekadashiDate,
      branch: "SHOP_118",
      templateSlots,
      overrides: [
        {
          id: "ov-nv",
          menu_date: ekadashiDate,
          branch_scope: "SHOP_118",
          meal_slot: "night",
          dish_id: chicken.id,
          action: "add",
          replaced_dish_id: null,
          panchang_override: true,
          override_reason: "panchang",
          note: null,
          created_at: "2026-12-15T00:00:00Z",
          updated_at: "2026-12-15T00:00:00Z",
        },
      ],
      dishesById,
      panchang: ekadashi,
    });
    expect(overriddenResult.slots.night[0].lockedByPanchang).toBe(false);
    expect(overriddenResult.slots.night[0].panchangOverridden).toBe(true);
  });

  it("flags texture clash, shift overload, and 4-day repeat in analyzeDayMenu", () => {
    const dishA = makeDish("d-dry-1", {
      name_en: "Aloo Methi",
      dish_type: "dry_bhaji",
      effort_level: 3,
    });
    const dishB = makeDish("d-dry-2", {
      name_en: "Bhindi Masala",
      dish_type: "dry_bhaji",
      effort_level: 3,
    });

    const warnings = analyzeDayMenu(
      {
        morning: [],
        afternoon: [
          {
            dish: dishA,
            source: "mirrored_shared_veg",
            branchScope: "shared_veg",
            lockedByPanchang: false,
            panchangOverridden: false,
          },
          {
            dish: dishB,
            source: "mirrored_shared_veg",
            branchScope: "shared_veg",
            lockedByPanchang: false,
            panchangOverridden: false,
          },
        ],
        night: [],
      },
      new Map([[dishA.id, "2026-12-13"]]),
      "2026-12-16",
    );

    const kinds = warnings.map((w) => w.kind);
    expect(kinds).toContain("texture_clash");
    expect(kinds).toContain("shift_overload");
    expect(kinds).toContain("recent_repeat");
  });
});
