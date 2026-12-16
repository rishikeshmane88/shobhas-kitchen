import {
  parseUtcDateMs,
  resolveMenuForDate,
  type DateOverrideRow,
  type OperationalBranch,
  type PanchangRow,
  type TemplateSlotRow,
} from "@/features/calendar-panchang/engine";
import {
  MEAL_SLOTS,
  type DishStatus,
  type DishWithDisplay,
} from "@/features/dishes/schema";
import {
  CONTEXT_CHIPS,
  type ContextChip,
  type DaySignalRow,
} from "@/features/signals-analytics/schema";
import { getWeekStartMonday } from "@/features/weekly-audit-sheets/engine";
import type { WeeklyAuditRow } from "@/features/weekly-audit-sheets/schema";

const MS_PER_DAY = 86_400_000;

export interface ResolvedHistoryEntry {
  date: string;
  branch: OperationalBranch;
  dishes: Array<{
    id: string;
    name_en: string;
    status: DishStatus;
  }>;
}

export interface FoodPatternWinner {
  dishId: string;
  name: string;
  ratedRuns: number;
  soldOutCount: number;
  soldOutRatePct: number;
  avgWeeklyRevenuePaise: number | null;
}

export interface RepeatLeftoverCulprit {
  dishId: string;
  name: string;
  count: number;
  dates: string[];
}

export interface ContextImpactSummary {
  chip: ContextChip;
  days: number;
  soldOut: number;
  normal: number;
  leftover: number;
}

export interface FoodPatternsReport {
  totals: {
    signalDays: number;
    soldOut: number;
    normal: number;
    leftover: number;
  };
  topWinners: FoodPatternWinner[];
  repeatLeftovers: RepeatLeftoverCulprit[];
  contextImpact: ContextImpactSummary[];
}

export interface TrialDishEvaluation {
  dish: DishWithDisplay;
  runCount: number;
  soldOutCount: number;
  normalCount: number;
  leftoverCount: number;
  unratedCount: number;
  runDates: string[];
  readyForDecision: boolean;
}

export function buildResolvedHistory(params: {
  fromDate: string;
  toDate: string;
  templateSlots: TemplateSlotRow[];
  overrides: DateOverrideRow[];
  dishesById: Map<string, DishWithDisplay>;
  panchangMap: Map<string, PanchangRow>;
}): ResolvedHistoryEntry[] {
  const {
    fromDate,
    toDate,
    templateSlots,
    overrides,
    dishesById,
    panchangMap,
  } = params;

  const startMs = parseUtcDateMs(fromDate);
  const endMs = parseUtcDateMs(toDate);
  if (endMs < startMs) return [];

  const history: ResolvedHistoryEntry[] = [];

  for (let ms = startMs; ms <= endMs; ms += MS_PER_DAY) {
    const date = new Date(ms).toISOString().slice(0, 10);
    const panchang = panchangMap.get(date) ?? null;

    for (const branch of ["SHOP_69", "SHOP_118"] as const) {
      const resolved = resolveMenuForDate({
        date,
        branch,
        templateSlots,
        overrides,
        dishesById,
        panchang,
      });

      const dishMap = new Map<
        string,
        { id: string; name_en: string; status: DishStatus }
      >();

      for (const slot of MEAL_SLOTS) {
        for (const entry of resolved.slots[slot]) {
          if (entry.lockedByPanchang) continue;
          if (!dishMap.has(entry.dish.id)) {
            dishMap.set(entry.dish.id, {
              id: entry.dish.id,
              name_en: entry.dish.name_en,
              status: entry.dish.status,
            });
          }
        }
      }

      history.push({
        date,
        branch,
        dishes: Array.from(dishMap.values()),
      });
    }
  }

  return history;
}

export function analyzeFoodPatterns(
  signals: DaySignalRow[],
  resolvedHistory: ResolvedHistoryEntry[],
  audits: WeeklyAuditRow[],
): FoodPatternsReport {
  const historyByKey = new Map<string, ResolvedHistoryEntry>();
  for (const h of resolvedHistory) {
    historyByKey.set(`${h.date}::${h.branch}`, h);
  }

  const revenueByWeekBranch = new Map<string, number>();
  for (const audit of audits) {
    if (audit.is_deleted) continue;
    revenueByWeekBranch.set(
      `${audit.week_start_date}::${audit.branch}`,
      audit.cash_total_paise + audit.upi_total_paise,
    );
  }

  let soldOut = 0;
  let normal = 0;
  let leftover = 0;

  const dishStats = new Map<
    string,
    {
      name: string;
      ratedRuns: number;
      soldOutCount: number;
      revenueSamples: number[];
    }
  >();

  const leftoverStats = new Map<
    string,
    { name: string; count: number; dates: Set<string> }
  >();

  const contextMap = new Map<
    ContextChip,
    { days: number; soldOut: number; normal: number; leftover: number }
  >();
  for (const chip of CONTEXT_CHIPS) {
    contextMap.set(chip, { days: 0, soldOut: 0, normal: 0, leftover: 0 });
  }

  for (const sig of signals) {
    if (sig.rating === "sold_out") soldOut += 1;
    else if (sig.rating === "normal") normal += 1;
    else if (sig.rating === "heavy_leftover") leftover += 1;

    for (const rawChip of sig.context_chips) {
      const chip = rawChip as ContextChip;
      const bucket = contextMap.get(chip);
      if (!bucket) continue;
      bucket.days += 1;
      if (sig.rating === "sold_out") bucket.soldOut += 1;
      else if (sig.rating === "normal") bucket.normal += 1;
      else if (sig.rating === "heavy_leftover") bucket.leftover += 1;
    }

    const hist = historyByKey.get(`${sig.signal_date}::${sig.branch}`);
    if (!hist) continue;

    const weekStart = getWeekStartMonday(sig.signal_date);
    const weekRevenue = revenueByWeekBranch.get(`${weekStart}::${sig.branch}`);
    const hasRainChip = sig.context_chips.includes("Rain");

    for (const dish of hist.dishes) {
      const stat = dishStats.get(dish.id) ?? {
        name: dish.name_en,
        ratedRuns: 0,
        soldOutCount: 0,
        revenueSamples: [],
      };
      stat.ratedRuns += 1;
      if (sig.rating === "sold_out") {
        stat.soldOutCount += 1;
      }
      if (weekRevenue !== undefined) {
        stat.revenueSamples.push(weekRevenue);
      }
      dishStats.set(dish.id, stat);

      if (sig.rating === "heavy_leftover" && !hasRainChip) {
        const lStat = leftoverStats.get(dish.id) ?? {
          name: dish.name_en,
          count: 0,
          dates: new Set<string>(),
        };
        lStat.count += 1;
        lStat.dates.add(sig.signal_date);
        leftoverStats.set(dish.id, lStat);
      }
    }
  }

  const topWinners: FoodPatternWinner[] = [];
  for (const [dishId, stat] of dishStats.entries()) {
    if (stat.ratedRuns < 2) continue;
    const soldOutRatePct = Math.round(
      (stat.soldOutCount * 100) / stat.ratedRuns,
    );
    const avgWeeklyRevenuePaise =
      stat.revenueSamples.length > 0
        ? Math.round(
            stat.revenueSamples.reduce((a, b) => a + b, 0) /
              stat.revenueSamples.length,
          )
        : null;

    topWinners.push({
      dishId,
      name: stat.name,
      ratedRuns: stat.ratedRuns,
      soldOutCount: stat.soldOutCount,
      soldOutRatePct,
      avgWeeklyRevenuePaise,
    });
  }

  topWinners.sort((a, b) => {
    if (b.soldOutRatePct !== a.soldOutRatePct) {
      return b.soldOutRatePct - a.soldOutRatePct;
    }
    if (b.soldOutCount !== a.soldOutCount) {
      return b.soldOutCount - a.soldOutCount;
    }
    return (b.avgWeeklyRevenuePaise ?? 0) - (a.avgWeeklyRevenuePaise ?? 0);
  });

  const repeatLeftovers: RepeatLeftoverCulprit[] = [];
  for (const [dishId, stat] of leftoverStats.entries()) {
    if (stat.count < 2) continue;
    repeatLeftovers.push({
      dishId,
      name: stat.name,
      count: stat.count,
      dates: Array.from(stat.dates).sort(),
    });
  }
  repeatLeftovers.sort((a, b) => b.count - a.count);

  const contextImpact: ContextImpactSummary[] = CONTEXT_CHIPS.map((chip) => {
    const b = contextMap.get(chip)!;
    return {
      chip,
      days: b.days,
      soldOut: b.soldOut,
      normal: b.normal,
      leftover: b.leftover,
    };
  });

  return {
    totals: {
      signalDays: signals.length,
      soldOut,
      normal,
      leftover,
    },
    topWinners: topWinners.slice(0, 5),
    repeatLeftovers,
    contextImpact,
  };
}

export function evaluateTrialDishes(
  dishes: DishWithDisplay[],
  resolvedHistory: ResolvedHistoryEntry[],
  signals: DaySignalRow[],
  today: string,
): TrialDishEvaluation[] {
  const signalByKey = new Map<string, DaySignalRow>();
  for (const s of signals) {
    signalByKey.set(`${s.signal_date}::${s.branch}`, s);
  }

  const trialDishes = dishes.filter(
    (d) => d.is_active && d.status === "trial",
  );

  const results: TrialDishEvaluation[] = trialDishes.map((dish) => {
    let runCount = 0;
    let soldOutCount = 0;
    let normalCount = 0;
    let leftoverCount = 0;
    let unratedCount = 0;
    const runDatesSet = new Set<string>();
    const seenDateBranch = new Set<string>();

    for (const hist of resolvedHistory) {
      if (hist.date > today) continue;
      if (!hist.dishes.some((d) => d.id === dish.id)) continue;

      const dbKey = `${hist.date}::${hist.branch}`;
      if (seenDateBranch.has(dbKey)) continue;
      seenDateBranch.add(dbKey);

      runCount += 1;
      runDatesSet.add(hist.date);

      const sig = signalByKey.get(dbKey);
      if (!sig) {
        unratedCount += 1;
      } else if (sig.rating === "sold_out") {
        soldOutCount += 1;
      } else if (sig.rating === "normal") {
        normalCount += 1;
      } else if (sig.rating === "heavy_leftover") {
        leftoverCount += 1;
      }
    }

    return {
      dish,
      runCount,
      soldOutCount,
      normalCount,
      leftoverCount,
      unratedCount,
      runDates: Array.from(runDatesSet).sort(),
      readyForDecision: runCount >= 3,
    };
  });

  return results.sort((a, b) => {
    if (a.readyForDecision !== b.readyForDecision) {
      return a.readyForDecision ? -1 : 1;
    }
    if (b.runCount !== a.runCount) return b.runCount - a.runCount;
    return a.dish.name_en.localeCompare(b.dish.name_en);
  });
}
