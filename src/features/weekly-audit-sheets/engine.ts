import { diffDays, parseUtcDateMs } from "@/features/calendar-panchang/engine";
import {
  formatPaiseToRupees,
  type MoneyTxnRow,
} from "@/features/money-vendors/schema";
import type { Database } from "@/lib/supabase/database.types";

const MS_PER_DAY = 86_400_000;

export type LeakTxn = Pick<
  MoneyTxnRow,
  | "id"
  | "txn_date"
  | "branch"
  | "vendor_id"
  | "amount_paise"
  | "payment_mode"
  | "staple_tag"
  | "is_deleted"
>;

export interface LeakAlert {
  id: string;
  kind: "staple_interval" | "vendor_spend_spike" | "electricity_spike";
  severity: "warning" | "critical";
  branch: Database["public"]["Enums"]["branch_code"];
  title: string;
  detail: string;
}

const DEFAULT_STAPLE_BASELINE_DAYS: Record<
  "lpg_cylinder" | "oil_tin" | "atta_sack",
  number
> = {
  lpg_cylinder: 10,
  oil_tin: 10,
  atta_sack: 12,
};

const STAPLE_DISPLAY_NAMES: Record<
  "lpg_cylinder" | "oil_tin" | "atta_sack",
  string
> = {
  lpg_cylinder: "LPG Cylinder",
  oil_tin: "Cooking Oil Tin",
  atta_sack: "Atta Sack",
};

function formatBranchShort(
  branch: Database["public"]["Enums"]["branch_code"],
): string {
  if (branch === "SHOP_69") return "Shop 69";
  if (branch === "SHOP_118") return "Shop 118";
  if (branch === "STAFF_ROOM") return "Staff Room";
  return "Both Shops";
}

export function detectPurchaseLeaks(
  transactions: LeakTxn[],
  options: {
    asOf: string;
    vendorsById?: Map<string, { name: string }>;
  },
): LeakAlert[] {
  const { asOf, vendorsById } = options;
  const active = transactions.filter(
    (t) => !t.is_deleted && t.payment_mode !== "UDHARI_SETTLEMENT",
  );
  const alerts: LeakAlert[] = [];

  // 1. Staple burn-interval drop (> 15%) for LPG, Oil, Atta per branch
  type StapleTagKey = "lpg_cylinder" | "oil_tin" | "atta_sack";
  const stapleGroups = new Map<
    string,
    {
      branch: Database["public"]["Enums"]["branch_code"];
      tag: StapleTagKey;
      dates: string[];
    }
  >();

  for (const t of active) {
    if (
      t.staple_tag !== "lpg_cylinder" &&
      t.staple_tag !== "oil_tin" &&
      t.staple_tag !== "atta_sack"
    ) {
      continue;
    }
    const key = `${t.branch}::${t.staple_tag}`;
    const existing = stapleGroups.get(key);
    if (existing) {
      existing.dates.push(t.txn_date);
    } else {
      stapleGroups.set(key, {
        branch: t.branch,
        tag: t.staple_tag,
        dates: [t.txn_date],
      });
    }
  }

  for (const group of stapleGroups.values()) {
    if (group.dates.length < 2) continue;
    const sortedDates = [...group.dates].sort((a, b) => a.localeCompare(b));
    const latestDate = sortedDates[sortedDates.length - 1];
    const ageDays = diffDays(asOf, latestDate);
    if (ageDays < 0 || ageDays > 30) continue;

    const intervals: number[] = [];
    for (let i = 1; i < sortedDates.length; i += 1) {
      intervals.push(diffDays(sortedDates[i], sortedDates[i - 1]));
    }

    const latestInterval = intervals[intervals.length - 1];
    const priorIntervals = intervals.slice(0, -1);
    const baselineAvg =
      priorIntervals.length > 0
        ? priorIntervals.reduce((sum, d) => sum + d, 0) / priorIntervals.length
        : DEFAULT_STAPLE_BASELINE_DAYS[group.tag];

    if (baselineAvg <= 0) continue;

    // Integer-scaled comparison: latest < baseline * 0.85
    if (latestInterval * 100 < baselineAvg * 85) {
      const dropPct = Math.round(
        ((baselineAvg - latestInterval) / baselineAvg) * 100,
      );
      const roundedAvg = Number(baselineAvg.toFixed(1));
      const branchLabel = formatBranchShort(group.branch);
      const stapleLabel = STAPLE_DISPLAY_NAMES[group.tag];

      alerts.push({
        id: `staple-${group.branch}-${group.tag}-${latestDate}`,
        kind: "staple_interval",
        severity:
          latestInterval * 100 <= baselineAvg * 60 ? "critical" : "warning",
        branch: group.branch,
        title: `${stapleLabel} Leak Alert · ${branchLabel}`,
        detail: `${stapleLabel} at ${branchLabel} refilled after ${latestInterval}d vs ~${roundedAvg}d avg (−${dropPct}%).`,
      });
    }
  }

  // 2. Week-over-week vendor spend spike (> 20%)
  const asOfMs = parseUtcDateMs(asOf);
  const currStart = new Date(asOfMs - 6 * MS_PER_DAY)
    .toISOString()
    .slice(0, 10);
  const prevStart = new Date(asOfMs - 13 * MS_PER_DAY)
    .toISOString()
    .slice(0, 10);
  const prevEnd = new Date(asOfMs - 7 * MS_PER_DAY).toISOString().slice(0, 10);

  const vendorSpend = new Map<
    string,
    {
      currPaise: number;
      prevPaise: number;
      latestBranch: Database["public"]["Enums"]["branch_code"];
    }
  >();

  for (const t of active) {
    if (!t.vendor_id) continue;
    const inCurr = t.txn_date >= currStart && t.txn_date <= asOf;
    const inPrev = t.txn_date >= prevStart && t.txn_date <= prevEnd;
    if (!inCurr && !inPrev) continue;

    const entry = vendorSpend.get(t.vendor_id) ?? {
      currPaise: 0,
      prevPaise: 0,
      latestBranch: t.branch,
    };
    if (inCurr) {
      entry.currPaise += t.amount_paise;
      entry.latestBranch = t.branch;
    } else {
      entry.prevPaise += t.amount_paise;
    }
    vendorSpend.set(t.vendor_id, entry);
  }

  for (const [vId, spend] of vendorSpend.entries()) {
    if (spend.prevPaise <= 0) continue;
    if (spend.currPaise * 100 > spend.prevPaise * 120) {
      const pct = Math.round(
        ((spend.currPaise - spend.prevPaise) * 100) / spend.prevPaise,
      );
      const vendorName = vendorsById?.get(vId)?.name ?? "Vendor";
      alerts.push({
        id: `vendor-spike-${vId}`,
        kind: "vendor_spend_spike",
        severity: pct >= 40 ? "critical" : "warning",
        branch: spend.latestBranch,
        title: `Vendor Spend +${pct}% · ${vendorName}`,
        detail: `${vendorName} weekly spend jumped from ${formatPaiseToRupees(spend.prevPaise)} to ${formatPaiseToRupees(spend.currPaise)} (+${pct}%).`,
      });
    }
  }

  // 3. MSEDCL electricity bill jump (> 20%) per branch
  const elecByBranch = new Map<
    Database["public"]["Enums"]["branch_code"],
    LeakTxn[]
  >();
  for (const t of active) {
    if (t.staple_tag !== "electricity_msedcl") continue;
    const list = elecByBranch.get(t.branch) ?? [];
    list.push(t);
    elecByBranch.set(t.branch, list);
  }

  for (const [branch, bills] of elecByBranch.entries()) {
    if (bills.length < 2) continue;
    const sorted = [...bills].sort((a, b) =>
      a.txn_date.localeCompare(b.txn_date),
    );
    const prev = sorted[sorted.length - 2];
    const latest = sorted[sorted.length - 1];
    const ageDays = diffDays(asOf, latest.txn_date);
    if (ageDays < 0 || ageDays > 45) continue;

    if (prev.amount_paise > 0 && latest.amount_paise * 100 > prev.amount_paise * 120) {
      const pct = Math.round(
        ((latest.amount_paise - prev.amount_paise) * 100) / prev.amount_paise,
      );
      const branchLabel = formatBranchShort(branch);
      alerts.push({
        id: `msedcl-${branch}-${latest.txn_date}`,
        kind: "electricity_spike",
        severity: pct >= 35 ? "critical" : "warning",
        branch,
        title: `MSEDCL Bill +${pct}% · ${branchLabel}`,
        detail: `${branchLabel} electricity jumped from ${formatPaiseToRupees(prev.amount_paise)} to ${formatPaiseToRupees(latest.amount_paise)} (+${pct}%).`,
      });
    }
  }

  return alerts.sort((a, b) => {
    if (a.severity !== b.severity) return a.severity === "critical" ? -1 : 1;
    return a.title.localeCompare(b.title);
  });
}

export interface FixedRentConfig {
  SHOP_69: number;
  SHOP_118: number;
  STAFF_ROOM: number;
}

export const DEFAULT_FIXED_RENT_CONFIG: FixedRentConfig = {
  SHOP_69: 4_200_000, // ₹42,000/mo
  SHOP_118: 7_500_000, // ₹75,000/mo
  STAFF_ROOM: 1_500_000, // ₹15,000/mo (split 50/50)
};

export interface BranchAuditBreakdown {
  cashPaise: number;
  upiPaise: number;
  revenuePaise: number;
  directSpendPaise: number;
  commonSharePaise: number;
  vendorSpendPaise: number;
  fixedRentSharePaise: number;
  netProfitPaise: number;
}

export interface WeeklyAuditResult {
  SHOP_69: BranchAuditBreakdown;
  SHOP_118: BranchAuditBreakdown;
  combined: BranchAuditBreakdown;
}

export function calculateWeeklyBranchAudit(params: {
  cashPaise: { SHOP_69: number; SHOP_118: number };
  upiPaise: { SHOP_69: number; SHOP_118: number };
  transactions: LeakTxn[];
  fixedRentConfig?: FixedRentConfig;
  weekStart?: string;
}): WeeklyAuditResult {
  const {
    cashPaise,
    upiPaise,
    transactions,
    fixedRentConfig = DEFAULT_FIXED_RENT_CONFIG,
    weekStart,
  } = params;

  const weekEnd = weekStart
    ? new Date(parseUtcDateMs(weekStart) + 6 * MS_PER_DAY)
        .toISOString()
        .slice(0, 10)
    : null;

  let direct69 = 0;
  let direct118 = 0;
  let commonTotal = 0;

  for (const t of transactions) {
    if (t.is_deleted) continue;
    if (t.payment_mode === "UDHARI_SETTLEMENT") continue;
    if (weekStart && weekEnd) {
      if (t.txn_date < weekStart || t.txn_date > weekEnd) continue;
    }

    if (t.branch === "SHOP_69") {
      direct69 += t.amount_paise;
    } else if (t.branch === "SHOP_118") {
      direct118 += t.amount_paise;
    } else {
      commonTotal += t.amount_paise;
    }
  }

  // Exact integer 50/50 split preserving odd 1-paisa remainder on SHOP_69
  const common118 = Math.trunc(commonTotal / 2);
  const common69 = commonTotal - common118;

  const staffHalf118 = Math.trunc(fixedRentConfig.STAFF_ROOM / 2);
  const staffHalf69 = fixedRentConfig.STAFF_ROOM - staffHalf118;

  const rent69 = Math.round(((fixedRentConfig.SHOP_69 + staffHalf69) * 7) / 30);
  const rent118 = Math.round(
    ((fixedRentConfig.SHOP_118 + staffHalf118) * 7) / 30,
  );

  const rev69 = cashPaise.SHOP_69 + upiPaise.SHOP_69;
  const rev118 = cashPaise.SHOP_118 + upiPaise.SHOP_118;

  const spend69 = direct69 + common69;
  const spend118 = direct118 + common118;

  const profit69 = rev69 - spend69 - rent69;
  const profit118 = rev118 - spend118 - rent118;

  const shop69: BranchAuditBreakdown = {
    cashPaise: cashPaise.SHOP_69,
    upiPaise: upiPaise.SHOP_69,
    revenuePaise: rev69,
    directSpendPaise: direct69,
    commonSharePaise: common69,
    vendorSpendPaise: spend69,
    fixedRentSharePaise: rent69,
    netProfitPaise: profit69,
  };

  const shop118: BranchAuditBreakdown = {
    cashPaise: cashPaise.SHOP_118,
    upiPaise: upiPaise.SHOP_118,
    revenuePaise: rev118,
    directSpendPaise: direct118,
    commonSharePaise: common118,
    vendorSpendPaise: spend118,
    fixedRentSharePaise: rent118,
    netProfitPaise: profit118,
  };

  return {
    SHOP_69: shop69,
    SHOP_118: shop118,
    combined: {
      cashPaise: shop69.cashPaise + shop118.cashPaise,
      upiPaise: shop69.upiPaise + shop118.upiPaise,
      revenuePaise: shop69.revenuePaise + shop118.revenuePaise,
      directSpendPaise: shop69.directSpendPaise + shop118.directSpendPaise,
      commonSharePaise: shop69.commonSharePaise + shop118.commonSharePaise,
      vendorSpendPaise: shop69.vendorSpendPaise + shop118.vendorSpendPaise,
      fixedRentSharePaise:
        shop69.fixedRentSharePaise + shop118.fixedRentSharePaise,
      netProfitPaise: shop69.netProfitPaise + shop118.netProfitPaise,
    },
  };
}

export function getWeekStartMonday(dateStr: string): string {
  const ms = parseUtcDateMs(dateStr);
  const d = new Date(ms);
  const utcDay = d.getUTCDay(); // 0 = Sun, 1 = Mon, ...
  const diffToMonday = utcDay === 0 ? 6 : utcDay - 1;
  return new Date(ms - diffToMonday * MS_PER_DAY).toISOString().slice(0, 10);
}

export function listRecentWeeks(asOf: string, count = 8): string[] {
  const currentMonday = getWeekStartMonday(asOf);
  const currentMs = parseUtcDateMs(currentMonday);
  const weeks: string[] = [];
  for (let i = 0; i < count; i += 1) {
    weeks.push(
      new Date(currentMs - i * 7 * MS_PER_DAY).toISOString().slice(0, 10),
    );
  }
  return weeks;
}

export type TrackedStapleTag = "lpg_cylinder" | "oil_tin" | "atta_sack";

export interface StapleStatusItem {
  tag: TrackedStapleTag;
  label: string;
  baselineDays: number;
  lastDate: string | null;
  daysAgo: number | null;
  lastIntervalDays: number | null;
  branch: Database["public"]["Enums"]["branch_code"] | null;
  count: number;
}

export function summarizeStapleStatus(
  transactions: LeakTxn[],
  asOf: string,
): StapleStatusItem[] {
  const tags: TrackedStapleTag[] = ["lpg_cylinder", "oil_tin", "atta_sack"];
  const active = transactions.filter(
    (t) => !t.is_deleted && t.payment_mode !== "UDHARI_SETTLEMENT",
  );

  return tags.map((tag) => {
    const matching = active
      .filter((t) => t.staple_tag === tag)
      .sort((a, b) => a.txn_date.localeCompare(b.txn_date));

    if (matching.length === 0) {
      return {
        tag,
        label: STAPLE_DISPLAY_NAMES[tag],
        baselineDays: DEFAULT_STAPLE_BASELINE_DAYS[tag],
        lastDate: null,
        daysAgo: null,
        lastIntervalDays: null,
        branch: null,
        count: 0,
      };
    }

    const latest = matching[matching.length - 1];
    const prev = matching.length >= 2 ? matching[matching.length - 2] : null;
    const daysAgo = Math.max(0, diffDays(asOf, latest.txn_date));
    const lastIntervalDays = prev
      ? Math.max(0, diffDays(latest.txn_date, prev.txn_date))
      : null;

    return {
      tag,
      label: STAPLE_DISPLAY_NAMES[tag],
      baselineDays: DEFAULT_STAPLE_BASELINE_DAYS[tag],
      lastDate: latest.txn_date,
      daysAgo,
      lastIntervalDays,
      branch: latest.branch,
      count: matching.length,
    };
  });
}

export interface MonthlyAuditInput {
  week_start_date: string;
  branch: Database["public"]["Enums"]["branch_code"];
  cash_total_paise: number;
  upi_total_paise: number;
  vendor_spend_paise: number;
  fixed_rent_share_paise: number;
  net_profit_paise: number;
  is_deleted: boolean;
}

export interface MonthlyRentCoverage {
  yearMonth: string;
  fixedMonthlyRentPaise: number;
  loggedRevenuePaise: number;
  loggedVendorSpendPaise: number;
  loggedOperatingMarginPaise: number;
  loggedNetProfitPaise: number;
  weeksLoggedCount: number;
  rentCoveragePct: number;
}

export function calculateMonthlyRentCoverage(
  audits: MonthlyAuditInput[],
  yearMonth: string,
  fixedRentConfig: FixedRentConfig = DEFAULT_FIXED_RENT_CONFIG,
): MonthlyRentCoverage {
  const fixedMonthlyRentPaise =
    fixedRentConfig.SHOP_69 +
    fixedRentConfig.SHOP_118 +
    fixedRentConfig.STAFF_ROOM;

  const monthAudits = audits.filter(
    (a) => !a.is_deleted && a.week_start_date.startsWith(yearMonth),
  );

  let loggedRevenuePaise = 0;
  let loggedVendorSpendPaise = 0;
  let loggedNetProfitPaise = 0;
  const distinctWeeks = new Set<string>();

  for (const a of monthAudits) {
    loggedRevenuePaise += a.cash_total_paise + a.upi_total_paise;
    loggedVendorSpendPaise += a.vendor_spend_paise;
    loggedNetProfitPaise += a.net_profit_paise;
    distinctWeeks.add(a.week_start_date);
  }

  const loggedOperatingMarginPaise = loggedRevenuePaise - loggedVendorSpendPaise;
  const rawPct =
    fixedMonthlyRentPaise > 0
      ? Math.round((loggedOperatingMarginPaise * 100) / fixedMonthlyRentPaise)
      : 0;
  const rentCoveragePct = Math.max(0, Math.min(100, rawPct));

  return {
    yearMonth,
    fixedMonthlyRentPaise,
    loggedRevenuePaise,
    loggedVendorSpendPaise,
    loggedOperatingMarginPaise,
    loggedNetProfitPaise,
    weeksLoggedCount: distinctWeeks.size,
    rentCoveragePct,
  };
}
