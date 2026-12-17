import { describe, expect, it } from "vitest";
import {
  calculateMonthlyRentCoverage,
  calculateWeeklyBranchAudit,
  DEFAULT_FIXED_RENT_CONFIG,
  detectPurchaseLeaks,
  getWeekStartMonday,
  summarizeStapleStatus,
  type LeakTxn,
} from "@/features/weekly-audit-sheets/engine";

function makeTxn(overrides: Partial<LeakTxn>): LeakTxn {
  return {
    id: overrides.id ?? "t1",
    txn_date: overrides.txn_date ?? "2026-12-16",
    branch: overrides.branch ?? "SHOP_118",
    vendor_id: overrides.vendor_id ?? "v1",
    amount_paise: overrides.amount_paise ?? 100_000,
    payment_mode: overrides.payment_mode ?? "CREDIT_UDHARI",
    staple_tag: overrides.staple_tag ?? null,
    is_deleted: overrides.is_deleted ?? false,
  };
}

describe("detectPurchaseLeaks", () => {
  it("flags an early second LPG cylinder purchase against default 10d baseline", () => {
    const txns: LeakTxn[] = [
      makeTxn({
        id: "1",
        txn_date: "2026-12-13",
        branch: "SHOP_118",
        staple_tag: "lpg_cylinder",
      }),
      makeTxn({
        id: "2",
        txn_date: "2026-12-16",
        branch: "SHOP_118",
        staple_tag: "lpg_cylinder",
      }),
    ];

    const alerts = detectPurchaseLeaks(txns, { asOf: "2026-12-16" });
    expect(alerts.some((a) => a.kind === "staple_interval")).toBe(true);
    expect(alerts[0].detail).toContain("3d vs ~10d avg");
  });

  it("does not flag normal 10-day LPG intervals", () => {
    const txns: LeakTxn[] = [
      makeTxn({
        id: "1",
        txn_date: "2026-12-06",
        branch: "SHOP_69",
        staple_tag: "lpg_cylinder",
      }),
      makeTxn({
        id: "2",
        txn_date: "2026-12-16",
        branch: "SHOP_69",
        staple_tag: "lpg_cylinder",
      }),
    ];

    const alerts = detectPurchaseLeaks(txns, { asOf: "2026-12-16" });
    expect(alerts.filter((a) => a.kind === "staple_interval")).toHaveLength(0);
  });

  it("computes rolling average of earlier intervals when 3+ refills exist", () => {
    const txns: LeakTxn[] = [
      makeTxn({
        id: "1",
        txn_date: "2026-11-10",
        branch: "SHOP_69",
        staple_tag: "oil_tin",
      }),
      makeTxn({
        id: "2",
        txn_date: "2026-11-22",
        branch: "SHOP_69",
        staple_tag: "oil_tin",
      }), // 12d
      makeTxn({
        id: "3",
        txn_date: "2026-12-04",
        branch: "SHOP_69",
        staple_tag: "oil_tin",
      }), // 12d -> avg 12d
      makeTxn({
        id: "4",
        txn_date: "2026-12-13",
        branch: "SHOP_69",
        staple_tag: "oil_tin",
      }), // 9d (< 10.2d threshold)
    ];

    const alerts = detectPurchaseLeaks(txns, { asOf: "2026-12-16" });
    expect(alerts.some((a) => a.kind === "staple_interval")).toBe(true);
  });

  it("ignores soft-deleted rows", () => {
    const txns: LeakTxn[] = [
      makeTxn({
        id: "1",
        txn_date: "2026-12-13",
        staple_tag: "lpg_cylinder",
      }),
      makeTxn({
        id: "2",
        txn_date: "2026-12-16",
        staple_tag: "lpg_cylinder",
        is_deleted: true,
      }),
    ];
    expect(detectPurchaseLeaks(txns, { asOf: "2026-12-16" })).toHaveLength(0);
  });

  it("flags vendor spend spikes > 20% week-over-week and ignores <= 20%", () => {
    const vendorsById = new Map([
      ["v-spike", { name: "Sabzi Vendor" }],
      ["v-ok", { name: "Dairy Vendor" }],
    ]);

    const txns: LeakTxn[] = [
      makeTxn({
        id: "p1",
        txn_date: "2026-12-05",
        vendor_id: "v-spike",
        amount_paise: 100_000,
      }),
      makeTxn({
        id: "c1",
        txn_date: "2026-12-14",
        vendor_id: "v-spike",
        amount_paise: 125_000, // +25%
      }),
      makeTxn({
        id: "p2",
        txn_date: "2026-12-05",
        vendor_id: "v-ok",
        amount_paise: 100_000,
      }),
      makeTxn({
        id: "c2",
        txn_date: "2026-12-14",
        vendor_id: "v-ok",
        amount_paise: 115_000, // +15%
      }),
    ];

    const alerts = detectPurchaseLeaks(txns, {
      asOf: "2026-12-16",
      vendorsById,
    });
    const spikes = alerts.filter((a) => a.kind === "vendor_spend_spike");
    expect(spikes).toHaveLength(1);
    expect(spikes[0].title).toContain("Sabzi Vendor");
  });

  it("flags MSEDCL electricity jumps > 20%", () => {
    const txns: LeakTxn[] = [
      makeTxn({
        id: "e1",
        txn_date: "2026-11-15",
        branch: "SHOP_69",
        staple_tag: "electricity_msedcl",
        amount_paise: 1_000_000,
      }),
      makeTxn({
        id: "e2",
        txn_date: "2026-12-15",
        branch: "SHOP_69",
        staple_tag: "electricity_msedcl",
        amount_paise: 1_210_000, // +21%
      }),
    ];

    const alerts = detectPurchaseLeaks(txns, { asOf: "2026-12-16" });
    expect(alerts.some((a) => a.kind === "electricity_spike")).toBe(true);
  });
});

describe("calculateWeeklyBranchAudit", () => {
  it("prorates ₹1,32,000/mo fixed rent to exact ₹11,550 (Shop 69) and ₹19,250 (Shop 118)", () => {
    const res = calculateWeeklyBranchAudit({
      cashPaise: { SHOP_69: 10_000_000, SHOP_118: 15_000_000 },
      upiPaise: { SHOP_69: 5_000_000, SHOP_118: 8_000_000 },
      transactions: [],
      fixedRentConfig: DEFAULT_FIXED_RENT_CONFIG,
    });

    expect(res.SHOP_69.fixedRentSharePaise).toBe(1_155_000);
    expect(res.SHOP_118.fixedRentSharePaise).toBe(1_925_000);
    expect(res.combined.fixedRentSharePaise).toBe(3_080_000);
  });

  it("splits odd common expenses cleanly and excludes UDHARI_SETTLEMENT & deleted rows", () => {
    const txns: LeakTxn[] = [
      makeTxn({
        id: "1",
        txn_date: "2026-12-14",
        branch: "SHOP_69",
        amount_paise: 200_000,
        payment_mode: "CASH",
      }),
      makeTxn({
        id: "2",
        txn_date: "2026-12-15",
        branch: "BOTH",
        amount_paise: 1001, // odd paise -> 501 / 500
        payment_mode: "UPI",
      }),
      makeTxn({
        id: "3",
        txn_date: "2026-12-15",
        branch: "SHOP_118",
        amount_paise: 999_999,
        payment_mode: "UDHARI_SETTLEMENT", // excluded
      }),
      makeTxn({
        id: "4",
        txn_date: "2026-12-15",
        branch: "SHOP_118",
        amount_paise: 500_000,
        is_deleted: true, // excluded
      }),
    ];

    const res = calculateWeeklyBranchAudit({
      cashPaise: { SHOP_69: 5_000_000, SHOP_118: 7_000_000 },
      upiPaise: { SHOP_69: 1_000_000, SHOP_118: 2_000_000 },
      transactions: txns,
      weekStart: "2026-12-14",
    });

    expect(res.SHOP_69.commonSharePaise).toBe(501);
    expect(res.SHOP_118.commonSharePaise).toBe(500);
    expect(res.SHOP_69.vendorSpendPaise).toBe(200_501);
    expect(res.SHOP_118.vendorSpendPaise).toBe(500);

    // 60,00,000 - 2,00,501 - 11,55,000 = 46,44,499
    expect(res.SHOP_69.netProfitPaise).toBe(6_000_000 - 200_501 - 1_155_000);
    // 90,00,000 - 500 - 19,25,000 = 70,74,500
    expect(res.SHOP_118.netProfitPaise).toBe(9_000_000 - 500 - 1_925_000);
  });

  it("anchors weeks on Monday", () => {
    // 2026-12-16 is a Wednesday -> Monday is 2026-12-14
    expect(getWeekStartMonday("2026-12-16")).toBe("2026-12-14");
    // 2026-12-20 is a Sunday -> Monday is 2026-12-14
    expect(getWeekStartMonday("2026-12-20")).toBe("2026-12-14");
  });
});

describe("summarizeStapleStatus & calculateMonthlyRentCoverage", () => {
  it("always returns all 3 staples with latest daysAgo and interval", () => {
    const txns: LeakTxn[] = [
      makeTxn({
        id: "l1",
        txn_date: "2026-12-06",
        branch: "SHOP_69",
        staple_tag: "lpg_cylinder",
      }),
      makeTxn({
        id: "l2",
        txn_date: "2026-12-16",
        branch: "SHOP_118",
        staple_tag: "lpg_cylinder",
      }),
    ];

    const summary = summarizeStapleStatus(txns, "2026-12-18");
    expect(summary).toHaveLength(3);
    const lpg = summary.find((s) => s.tag === "lpg_cylinder");
    const oil = summary.find((s) => s.tag === "oil_tin");
    expect(lpg?.daysAgo).toBe(2);
    expect(lpg?.lastIntervalDays).toBe(10);
    expect(lpg?.count).toBe(2);
    expect(oil?.count).toBe(0);
    expect(oil?.lastDate).toBeNull();
  });

  it("computes ₹1,32,000/mo fixed rent coverage from current month audits", () => {
    const cov = calculateMonthlyRentCoverage(
      [
        {
          week_start_date: "2026-12-07",
          branch: "SHOP_69",
          cash_total_paise: 6_000_000,
          upi_total_paise: 2_000_000,
          vendor_spend_paise: 3_000_000,
          fixed_rent_share_paise: 1_155_000,
          net_profit_paise: 3_845_000,
          is_deleted: false,
        },
        {
          week_start_date: "2026-12-07",
          branch: "SHOP_118",
          cash_total_paise: 5_000_000,
          upi_total_paise: 3_000_000,
          vendor_spend_paise: 4_000_000,
          fixed_rent_share_paise: 1_925_000,
          net_profit_paise: 2_075_000,
          is_deleted: false,
        },
        {
          week_start_date: "2026-11-30", // different month
          branch: "SHOP_69",
          cash_total_paise: 9_999_999,
          upi_total_paise: 0,
          vendor_spend_paise: 0,
          fixed_rent_share_paise: 0,
          net_profit_paise: 9_999_999,
          is_deleted: false,
        },
      ],
      "2026-12",
    );

    expect(cov.fixedMonthlyRentPaise).toBe(13_200_000); // ₹1,32,000
    expect(cov.weeksLoggedCount).toBe(1);
    // Operating margin = (80k - 30k) + (80k - 40k) = 90k vs 132k -> 68%
    expect(cov.loggedOperatingMarginPaise).toBe(9_000_000);
    expect(cov.rentCoveragePct).toBe(68);
  });
});
