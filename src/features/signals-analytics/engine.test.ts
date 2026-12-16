import { describe, expect, it } from "vitest";
import type { DishWithDisplay } from "@/features/dishes/schema";
import {
  analyzeFoodPatterns,
  evaluateTrialDishes,
  type ResolvedHistoryEntry,
} from "@/features/signals-analytics/engine";
import type { DaySignalRow } from "@/features/signals-analytics/schema";
import type { WeeklyAuditRow } from "@/features/weekly-audit-sheets/schema";

function makeDish(overrides: Partial<DishWithDisplay>): DishWithDisplay {
  return {
    id: overrides.id ?? "d1",
    name_en: overrides.name_en ?? "Trial Dish",
    name_local: null,
    photo_url: null,
    meal_slot: "afternoon",
    dish_type: "gravy",
    diet_type: "pure_veg",
    status: overrides.status ?? "trial",
    effort_level: 2,
    t12_prep_cue: null,
    core_ingredients: [],
    is_active: overrides.is_active ?? true,
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
    signed_photo_url: null,
  };
}

function makeSignal(overrides: Partial<DaySignalRow>): DaySignalRow {
  return {
    id: overrides.id ?? "s1",
    signal_date: overrides.signal_date ?? "2026-12-10",
    branch: overrides.branch ?? "SHOP_69",
    rating: overrides.rating ?? "normal",
    context_chips: overrides.context_chips ?? [],
    note: null,
    created_at: "2026-12-10T00:00:00Z",
    updated_at: "2026-12-10T00:00:00Z",
  };
}

describe("analyzeFoodPatterns", () => {
  const history: ResolvedHistoryEntry[] = [
    {
      date: "2026-12-10",
      branch: "SHOP_69",
      dishes: [
        { id: "d-win", name_en: "Matki Usal", status: "core" },
        { id: "d-lose", name_en: "Dudhi Bhaji", status: "core" },
      ],
    },
    {
      date: "2026-12-12",
      branch: "SHOP_69",
      dishes: [
        { id: "d-win", name_en: "Matki Usal", status: "core" },
        { id: "d-lose", name_en: "Dudhi Bhaji", status: "core" },
      ],
    },
    {
      date: "2026-12-14",
      branch: "SHOP_69",
      dishes: [{ id: "d-rain", name_en: "Methi Bhaji", status: "core" }],
    },
    {
      date: "2026-12-15",
      branch: "SHOP_69",
      dishes: [{ id: "d-rain", name_en: "Methi Bhaji", status: "core" }],
    },
  ];

  it("flags repeat leftover culprits only on non-Rain days", () => {
    const signals: DaySignalRow[] = [
      makeSignal({
        id: "1",
        signal_date: "2026-12-10",
        rating: "heavy_leftover",
        context_chips: [],
      }),
      makeSignal({
        id: "2",
        signal_date: "2026-12-12",
        rating: "heavy_leftover",
        context_chips: ["Taste"],
      }),
      makeSignal({
        id: "3",
        signal_date: "2026-12-14",
        rating: "heavy_leftover",
        context_chips: ["Rain"],
      }),
      makeSignal({
        id: "4",
        signal_date: "2026-12-15",
        rating: "heavy_leftover",
        context_chips: [],
      }),
    ];

    const report = analyzeFoodPatterns(signals, history, []);
    expect(report.repeatLeftovers.map((r) => r.dishId)).toContain("d-lose");
    expect(report.repeatLeftovers.map((r) => r.dishId)).not.toContain(
      "d-rain",
    );
    expect(report.contextImpact.find((c) => c.chip === "Rain")?.leftover).toBe(
      1,
    );
  });

  it("ranks top winners by sold_out rate and correlates weekly audit revenue", () => {
    const signals: DaySignalRow[] = [
      makeSignal({
        id: "1",
        signal_date: "2026-12-10",
        rating: "sold_out",
      }),
      makeSignal({
        id: "2",
        signal_date: "2026-12-12",
        rating: "sold_out",
      }),
    ];
    const audits: WeeklyAuditRow[] = [
      {
        id: "a1",
        week_start_date: "2026-12-07",
        branch: "SHOP_69",
        cash_total_paise: 10_000_000,
        upi_total_paise: 5_000_000,
        vendor_spend_paise: 4_000_000,
        fixed_rent_share_paise: 1_155_000,
        net_profit_paise: 9_845_000,
        sheets_synced_at: null,
        is_deleted: false,
        deleted_at: null,
        created_at: "2026-12-14T00:00:00Z",
        updated_at: "2026-12-14T00:00:00Z",
      },
    ];

    const report = analyzeFoodPatterns(signals, history, audits);
    expect(report.totals.soldOut).toBe(2);
    expect(report.topWinners[0].soldOutRatePct).toBe(100);
    expect(report.topWinners[0].avgWeeklyRevenuePaise).toBe(15_000_000);
  });
});

describe("evaluateTrialDishes", () => {
  it("flags trial dishes with >= 3 runs as readyForDecision and ignores non-trial dishes", () => {
    const dishes: DishWithDisplay[] = [
      makeDish({ id: "t3", name_en: "Akkha Masoor", status: "trial" }),
      makeDish({ id: "t2", name_en: "Chicken Sukka", status: "trial" }),
      makeDish({ id: "c1", name_en: "Kanda Poha", status: "core" }),
    ];

    const history: ResolvedHistoryEntry[] = [
      {
        date: "2026-12-02",
        branch: "SHOP_69",
        dishes: [
          { id: "t3", name_en: "Akkha Masoor", status: "trial" },
          { id: "t2", name_en: "Chicken Sukka", status: "trial" },
        ],
      },
      {
        date: "2026-12-09",
        branch: "SHOP_69",
        dishes: [
          { id: "t3", name_en: "Akkha Masoor", status: "trial" },
          { id: "t2", name_en: "Chicken Sukka", status: "trial" },
        ],
      },
      {
        date: "2026-12-16",
        branch: "SHOP_69",
        dishes: [{ id: "t3", name_en: "Akkha Masoor", status: "trial" }],
      },
    ];

    const signals: DaySignalRow[] = [
      makeSignal({ id: "s1", signal_date: "2026-12-02", rating: "sold_out" }),
      makeSignal({ id: "s2", signal_date: "2026-12-09", rating: "sold_out" }),
      makeSignal({ id: "s3", signal_date: "2026-12-16", rating: "normal" }),
    ];

    const evals = evaluateTrialDishes(dishes, history, signals, "2026-12-16");
    expect(evals).toHaveLength(2);
    expect(evals[0].dish.id).toBe("t3");
    expect(evals[0].runCount).toBe(3);
    expect(evals[0].soldOutCount).toBe(2);
    expect(evals[0].normalCount).toBe(1);
    expect(evals[0].readyForDecision).toBe(true);

    expect(evals[1].dish.id).toBe("t2");
    expect(evals[1].runCount).toBe(2);
    expect(evals[1].readyForDecision).toBe(false);
  });
});
