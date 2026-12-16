import { describe, expect, it } from "vitest";
import {
  getTemplateDayNumber,
  type DateOverrideRow,
  type PanchangRow,
  type TemplateSlotRow,
} from "@/features/calendar-panchang/engine";
import type { DishWithDisplay } from "@/features/dishes/schema";
import type {
  IngredientBaselineRow,
  VendorRow,
} from "@/features/autopilot-playbook/schema";
import {
  buildBuyTomorrowList,
  buildCookPrepBrief,
  buildVendorWhatsAppOrderUrl,
  calculateMonthlyBulkBuy,
  formatCookPrepWhatsAppText,
  getEligiblePlanBBackups,
  resolveDualBranchMenus,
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

function makeSlot(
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
    sort_order: 1,
    created_at: now,
    updated_at: now,
  };
}

function makeVendor(id: string, overrides: Partial<VendorRow>): VendorRow {
  const now = "2026-12-15T00:00:00Z";
  return {
    id,
    name: "Vendor",
    phone: "9820011223",
    category: "sabzi",
    branch_scope: "BOTH",
    is_non_veg: false,
    opening_balance_paise: 0,
    is_deleted: false,
    deleted_at: null,
    created_at: now,
    updated_at: now,
    ...overrides,
  };
}

describe("autopilot-playbook engine", () => {
  const aloo = makeDish("d-aloo", {
    name_en: "Aloo Bhaji",
    name_local: "बटाटा भाजी",
    meal_slot: "afternoon",
    diet_type: "pure_veg",
    t12_prep_cue: "Boil 8kg potatoes / बटाटे उकडा",
    core_ingredients: ["Potato", "Onion", "Cooking Oil"],
  });
  const sabudana = makeDish("d-sabudana", {
    name_en: "Sabudana Khichdi",
    name_local: "साबुदाणा खिचडी",
    meal_slot: "morning",
    diet_type: "upvas",
    status: "backup",
    t12_prep_cue: "Soak sabudana overnight",
    core_ingredients: ["Sabudana", "Peanuts", "Potato"],
  });
  const pithla = makeDish("d-pithla", {
    name_en: "Besan Pithla",
    meal_slot: "afternoon",
    diet_type: "pure_veg",
    status: "backup",
    t12_prep_cue: "Prep besan & thecha",
    core_ingredients: ["Besan", "Onion"],
  });
  const chicken = makeDish("d-chicken", {
    name_en: "Chicken Sukka",
    name_local: "चिकन सुक्का",
    meal_slot: "night",
    diet_type: "non_veg",
    t12_prep_cue: "Marinate 12kg chicken",
    core_ingredients: ["Chicken", "Onion", "Cooking Oil"],
  });
  const andaBackup = makeDish("d-anda-backup", {
    name_en: "Anda Bhurji",
    meal_slot: "night",
    diet_type: "non_veg",
    status: "backup",
    core_ingredients: ["Eggs", "Onion"],
  });

  const dishes = [aloo, sabudana, pithla, chicken, andaBackup];
  const dishesById = new Map(dishes.map((d) => [d.id, d]));

  it("buildCookPrepBrief deduplicates shared_veg and omits Panchang-locked non_veg", () => {
    const targetDate = "2026-12-20";
    const dayNum = getTemplateDayNumber(targetDate);
    const ekadashi: PanchangRow = {
      panchang_date: targetDate,
      name_en: "Mokshada Ekadashi",
      name_mr: "मोक्षदा एकादशी",
      lock_level: "hard_nv_lock",
      description: null,
      created_at: "2026-12-15T00:00:00Z",
    };

    const slots: TemplateSlotRow[] = [
      makeSlot("s1", dayNum, "shared_veg", "afternoon", aloo.id),
      makeSlot("s2", dayNum, "SHOP_118", "night", chicken.id),
    ];

    const dual = resolveDualBranchMenus({
      date: targetDate,
      templateSlots: slots,
      overrides: [],
      dishesById,
      panchangMap: new Map([[targetDate, ekadashi]]),
    });

    const brief = buildCookPrepBrief(dual);
    expect(brief.sharedAndShop69).toHaveLength(1);
    expect(brief.sharedAndShop69[0].nameEn).toBe("Aloo Bhaji");
    // Chicken Sukka is locked on Ekadashi so it must NOT appear in cook prep
    expect(brief.shop118Specials).toHaveLength(0);

    const text = formatCookPrepWhatsAppText(brief);
    expect(text).toContain("Aloo Bhaji (बटाटा भाजी)");
    expect(text).not.toContain("Chicken Sukka");
  });

  it("buildBuyTomorrowList groups by vendor, locks meat_118 to SHOP_118, and omits unticked items from wa.me", () => {
    const targetDate = "2026-12-16";
    const dayNum = getTemplateDayNumber(targetDate);
    const slots: TemplateSlotRow[] = [
      makeSlot("s1", dayNum, "shared_veg", "afternoon", aloo.id),
      makeSlot("s2", dayNum, "SHOP_118", "night", chicken.id),
    ];

    const dual = resolveDualBranchMenus({
      date: targetDate,
      templateSlots: slots,
      overrides: [],
      dishesById,
      panchangMap: new Map(),
    });

    const vendors: VendorRow[] = [
      makeVendor("v-sabzi", {
        name: "Rajesh Sabzi",
        phone: "9820012345",
        category: "sabzi",
        branch_scope: "BOTH",
      }),
      makeVendor("v-meat-69", {
        // Corrupt/hypothetical vendor must never match meat_118
        name: "Bad Meat 69",
        phone: "9999999999",
        category: "meat_118",
        branch_scope: "SHOP_69",
        is_non_veg: false,
      }),
      makeVendor("v-meat-118", {
        name: "Bismillah Poultry",
        phone: "9811122233",
        category: "meat_118",
        branch_scope: "SHOP_118",
        is_non_veg: true,
      }),
    ];

    const groups = buildBuyTomorrowList(dual, vendors);
    const sabziGroup = groups.find((g) => g.category === "sabzi");
    const meatGroup = groups.find((g) => g.category === "meat_118");

    expect(sabziGroup?.vendor?.name).toBe("Rajesh Sabzi");
    expect(meatGroup?.vendor?.name).toBe("Bismillah Poultry");
    expect(meatGroup?.items[0].branches).toEqual(["SHOP_118"]);

    // Untick Potato and verify wa.me URL excludes Potato and includes Onion
    const updatedSabziItems = sabziGroup!.items.map((item) =>
      item.displayName === "Potato"
        ? { ...item, checked: false }
        : { ...item, qtyNote: "10 kg" },
    );

    const waUrl = buildVendorWhatsAppOrderUrl({
      phone: sabziGroup!.vendor!.phone,
      vendorName: sabziGroup!.vendor!.name,
      date: targetDate,
      items: updatedSabziItems,
    });

    expect(waUrl).toContain("https://wa.me/919820012345?text=");
    const decoded = decodeURIComponent(waUrl!.split("?text=")[1]);
    expect(decoded).toContain("Onion — 10 kg");
    expect(decoded).not.toContain("Potato");
  });

  it("getEligiblePlanBBackups enforces SHOP_69 pure-veg and Ekadashi Panchang locks", () => {
    const shop69Backups = getEligiblePlanBBackups({
      dishToSwap: aloo,
      branch: "SHOP_69",
      scope: "shared_veg",
      dishes,
      panchang: null,
    });
    expect(shop69Backups.some((d) => d.diet_type === "non_veg")).toBe(false);
    expect(shop69Backups[0].id).toBe(pithla.id);

    const ekadashi: PanchangRow = {
      panchang_date: "2026-12-20",
      name_en: "Mokshada Ekadashi",
      name_mr: "मोक्षदा एकादशी",
      lock_level: "hard_nv_lock",
      description: null,
      created_at: "2026-12-15T00:00:00Z",
    };

    const locked118Backups = getEligiblePlanBBackups({
      dishToSwap: chicken,
      branch: "SHOP_118",
      scope: "SHOP_118",
      dishes,
      panchang: ekadashi,
      panchangOverrideActive: false,
    });
    expect(locked118Backups.some((d) => d.diet_type === "non_veg")).toBe(false);

    const unlocked118Backups = getEligiblePlanBBackups({
      dishToSwap: chicken,
      branch: "SHOP_118",
      scope: "SHOP_118",
      dishes,
      panchang: ekadashi,
      panchangOverrideActive: true,
    });
    expect(unlocked118Backups.some((d) => d.id === andaBackup.id)).toBe(true);
  });

  it("sequential Plan B overrides in resolveMenuForDate do not mutate master template", () => {
    const today = "2026-12-15";
    const dayNum = getTemplateDayNumber(today);
    const slots: TemplateSlotRow[] = [
      makeSlot("s1", dayNum, "shared_veg", "afternoon", aloo.id),
    ];
    const overrides: DateOverrideRow[] = [
      {
        id: "ov-planb",
        menu_date: today,
        branch_scope: "SHOP_69",
        meal_slot: "afternoon",
        dish_id: pithla.id,
        action: "replace",
        replaced_dish_id: aloo.id,
        panchang_override: false,
        note: null,
        override_reason: "plan_b",
        created_at: "2026-12-15T10:00:00Z",
        updated_at: "2026-12-15T10:00:00Z",
      } as DateOverrideRow,
    ];

    const dual = resolveDualBranchMenus({
      date: today,
      templateSlots: slots,
      overrides,
      dishesById,
      panchangMap: new Map(),
    });

    expect(dual.shop69.slots.afternoon[0].dish.id).toBe(pithla.id);
    // SHOP_118 keeps Aloo Bhaji because override was scoped to SHOP_69
    expect(dual.shop118.slots.afternoon[0].dish.id).toBe(aloo.id);
    // Master template untouched
    expect(slots[0].dish_id).toBe(aloo.id);
  });

  it("calculateMonthlyBulkBuy scans 30-day template, counts frequencies, and computes wholesale packs", () => {
    const slots: TemplateSlotRow[] = [];
    for (let d = 1; d <= 14; d += 1) {
      slots.push(makeSlot(`s-aloo-${d}`, d, "shared_veg", "afternoon", aloo.id));
    }
    for (let d = 1; d <= 10; d += 1) {
      slots.push(makeSlot(`s-ch-${d}`, d, "SHOP_118", "night", chicken.id));
    }

    const baselines: IngredientBaselineRow[] = [
      {
        ingredient_key: "onion",
        display_name: "Onion",
        qty_per_run: 5,
        unit: "kg",
        updated_at: "2026-12-15T00:00:00Z",
      },
      {
        ingredient_key: "cooking oil",
        display_name: "Cooking Oil",
        qty_per_run: 2,
        unit: "L",
        updated_at: "2026-12-15T00:00:00Z",
      },
    ];

    const bulk = calculateMonthlyBulkBuy(slots, dishes, baselines);
    const onion = bulk.find((b) => b.ingredientKey === "onion");
    const oil = bulk.find((b) => b.ingredientKey === "cooking oil");

    // Onion is in Aloo (14 slots) + Chicken (10 slots) across days 1..14
    expect(onion?.daysUsed).toBe(14);
    expect(onion?.totalAppearances).toBe(24);
    expect(onion?.group).toBe("perishable");
    expect(onion?.wholesalePreset?.unitName).toBe("Borla");
    expect(onion?.monthlyTotalQty).toBe(120);
    // 120 kg / 50 kg per Borla -> ceil = 3 Borlas
    expect(onion?.wholesalePacksNeeded).toBe(3);

    expect(oil?.group).toBe("dry_staple");
    expect(oil?.monthlyTotalQty).toBe(48);
    // 48 L / 15 L per Tin -> ceil = 4 Tins
    expect(oil?.wholesalePacksNeeded).toBe(4);
  });
});
