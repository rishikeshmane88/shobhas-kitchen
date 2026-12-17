"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  Archive,
  CheckCircle2,
  CloudRain,
  Flame,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { SegmentedTabs } from "@/components/ui/tabs";
import { runWithRetry, useToast } from "@/components/ui/toast";
import { BulkBuyCalculator } from "@/features/autopilot-playbook/components/BulkBuyCalculator";
import { formatHumanDate } from "@/features/autopilot-playbook/engine";
import type { IngredientBaselineRow } from "@/features/autopilot-playbook/schema";
import type { TemplateSlotRow } from "@/features/calendar-panchang/engine";
import type { DishWithDisplay } from "@/features/dishes/schema";
import { formatPaiseToRupees } from "@/features/money-vendors/schema";
import {
  promoteTrialDishAction,
  retireTrialDishAction,
} from "@/features/signals-analytics/actions";
import type {
  FoodPatternsReport,
  TrialDishEvaluation,
} from "@/features/signals-analytics/engine";
import {
  DAY_RATING_LABELS,
  type DaySignalRow,
} from "@/features/signals-analytics/schema";
import { cn } from "@/lib/utils";

type SignalsTab = "bulk" | "patterns" | "trials";

interface SignalsHubClientProps {
  patterns: FoodPatternsReport;
  initialTrials: TrialDishEvaluation[];
  templateSlots: TemplateSlotRow[];
  dishes: DishWithDisplay[];
  initialBaselines: IngredientBaselineRow[];
  recentSignals?: DaySignalRow[];
}

export function SignalsHubClient({
  patterns,
  initialTrials,
  templateSlots,
  dishes,
  initialBaselines,
  recentSignals = [],
}: SignalsHubClientProps) {
  const router = useRouter();
  const toast = useToast();
  const [activeTab, setActiveTab] = React.useState<SignalsTab>("patterns");
  const [dismissedIds, setDismissedIds] = React.useState<string[]>([]);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const trials = React.useMemo(
    () => initialTrials.filter((t) => !dismissedIds.includes(t.dish.id)),
    [initialTrials, dismissedIds],
  );

  async function handlePromote(dishId: string, dishName: string) {
    setBusyId(dishId);
    setDismissedIds((curr) => [...curr, dishId]);
    try {
      const res = await runWithRetry(() => promoteTrialDishAction(dishId), {
        toast,
        label: "Promote dish",
        successMessage: `${dishName} promoted to Core menu!`,
      });
      if (res?.ok) {
        router.refresh();
      } else {
        setDismissedIds((curr) => curr.filter((id) => id !== dishId));
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleRetire(dishId: string, dishName: string) {
    setBusyId(dishId);
    setDismissedIds((curr) => [...curr, dishId]);
    try {
      const res = await runWithRetry(() => retireTrialDishAction(dishId), {
        toast,
        label: "Retire dish",
        successMessage: `${dishName} retired from active rotation.`,
      });
      if (res?.ok) {
        router.refresh();
      } else {
        setDismissedIds((curr) => curr.filter((id) => id !== dishId));
      }
    } finally {
      setBusyId(null);
    }
  }

  const readyCount = trials.filter((t) => t.readyForDecision).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#DF6A18]">
            ॥ शोभा च किचन ॥ · 2-Second Signals &amp; Bulk Savings
          </p>
          <h1 className="font-serif mt-0.5 text-[24px] font-semibold leading-tight tracking-tight text-[#24150E] lg:text-[28px]">
            Patterns, Trials &amp; Bulk Buy
          </h1>
        </div>

        <SegmentedTabs
          value={activeTab}
          onChange={setActiveTab}
          className="md:w-96"
          options={[
            { value: "bulk", label: "Bulk Buy" },
            { value: "patterns", label: "Patterns" },
            {
              value: "trials",
              label:
                readyCount > 0
                  ? `Trials (${trials.length} · ${readyCount}!)`
                  : `Trials (${trials.length})`,
            },
          ]}
        />
      </div>

      {activeTab === "patterns" ? (
        <div className="space-y-4">
          {/* Totals Strip — Flat 3-column KPI card */}
          <Card>
            <div className="grid grid-cols-3 divide-x divide-[#F2E7D6]">
              <div className="p-3.5 text-center">
                <div className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#1F5E3B]">
                  <Flame className="h-3 w-3" strokeWidth={1.6} />
                  <span>Sold Out</span>
                </div>
                <p className="font-serif mt-1 text-[22px] font-semibold text-[#1F5E3B] tabular-nums">
                  {patterns.totals.soldOut}
                </p>
              </div>
              <div className="p-3.5 text-center">
                <div className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#6E5141]">
                  <CheckCircle2 className="h-3 w-3" strokeWidth={1.6} />
                  <span>Normal</span>
                </div>
                <p className="font-serif mt-1 text-[22px] font-semibold text-[#24150E] tabular-nums">
                  {patterns.totals.normal}
                </p>
              </div>
              <div className="p-3.5 text-center">
                <div className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#9C4E08]">
                  <AlertCircle className="h-3 w-3" strokeWidth={1.6} />
                  <span>Leftover</span>
                </div>
                <p className="font-serif mt-1 text-[22px] font-semibold text-[#9C4E08] tabular-nums">
                  {patterns.totals.leftover}
                </p>
              </div>
            </div>
          </Card>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
            {/* Top Winners (left 7 cols) */}
            <section className="space-y-2.5 lg:col-span-7">
              <div className="flex items-center gap-1.5">
                <TrendingUp
                  className="h-4 w-4 text-[#1F5E3B]"
                  strokeWidth={1.6}
                />
                <h2 className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#6E5141]">
                  Top Performing Dishes (60-Day View)
                </h2>
              </div>

              {patterns.topWinners.length === 0 ? (
                <Card>
                  <CardContent className="p-4 text-xs text-[#6E5141]">
                    Tap Sold Out / Normal on Today&apos;s Card to build 60-day
                    dish rankings (needs ≥ 2 rated runs per dish).
                  </CardContent>
                </Card>
              ) : (
                <Card>
                  <CardContent className="p-4 divide-y divide-[#F2E7D6]">
                    {patterns.topWinners.map((w) => (
                      <div
                        key={w.dishId}
                        className="py-3 first:pt-0 last:pb-0 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#24150E] truncate">
                              {w.name}
                            </p>
                            <p className="text-[11px] text-[#6E5141] tabular-nums">
                              {w.soldOutCount}/{w.ratedRuns} runs sold out
                              {w.avgWeeklyRevenuePaise !== null
                                ? ` · Avg week ${formatPaiseToRupees(w.avgWeeklyRevenuePaise)}`
                                : ""}
                            </p>
                          </div>
                          <Badge variant="veg" className="shrink-0 tabular-nums">
                            {w.soldOutRatePct}%
                          </Badge>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F4EAD9]">
                          <div
                            className="h-full rounded-full bg-[#1F5E3B]"
                            style={{
                              width: `${Math.min(100, Math.max(4, w.soldOutRatePct))}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}

              {/* Recent 14-Day Signal Log */}
              <div className="pt-2 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#6E5141]">
                    Recent 14-Day Signal Log
                  </p>
                  <span className="text-[11px] text-[#9E8271] tabular-nums">
                    {recentSignals.length} logged
                  </span>
                </div>

                {recentSignals.length === 0 ? (
                  <Card>
                    <CardContent className="p-4 text-xs text-[#6E5141]">
                      No closing signals logged yet. Tap Sold Out, Normal, or
                      Leftover on the Command tab.
                    </CardContent>
                  </Card>
                ) : (
                  <Card>
                    <CardContent className="p-4 divide-y divide-[#F2E7D6]">
                      {recentSignals.map((sig) => (
                        <div
                          key={sig.id}
                          className="flex items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-xs font-semibold text-[#24150E] tabular-nums">
                                {formatHumanDate(sig.signal_date)}
                              </span>
                              <Badge
                                variant={
                                  sig.branch === "SHOP_69" ? "veg" : "nonveg"
                                }
                              >
                                {sig.branch === "SHOP_69"
                                  ? "Shop 69"
                                  : "Shop 118"}
                              </Badge>
                              {sig.context_chips.map((chip) => (
                                <Badge key={chip}>{chip}</Badge>
                              ))}
                            </div>
                          </div>
                          <Badge
                            variant={
                              sig.rating === "sold_out"
                                ? "veg"
                                : sig.rating === "heavy_leftover"
                                  ? "warning"
                                  : "info"
                            }
                            className="shrink-0"
                          >
                            {DAY_RATING_LABELS[sig.rating]}
                          </Badge>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                )}
              </div>
            </section>

            {/* Repeat Leftover Culprits + Context Impact (right 5 cols) */}
            <div className="space-y-4 lg:col-span-5">
              <section className="space-y-2.5">
                <div className="flex items-center gap-1.5">
                  <AlertTriangle
                    className="h-4 w-4 text-[#9C4E08]"
                    strokeWidth={1.6}
                  />
                  <h2 className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#6E5141]">
                    Repeat Leftover Alerts (Non-Rain)
                  </h2>
                </div>

                {patterns.repeatLeftovers.length === 0 ? (
                  <Card>
                    <CardContent className="p-4 text-xs text-[#6E5141]">
                      No repeat non-rain leftover culprits in the last 60 days.
                    </CardContent>
                  </Card>
                ) : (
                  <Card className="border-[#F5D594] bg-[#FEF4DF]/60">
                    <CardContent className="p-4 divide-y divide-[#F5D594]/70">
                      {patterns.repeatLeftovers.map((item) => (
                        <div
                          key={item.dishId}
                          className="flex items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#24150E] truncate">
                              {item.name}
                            </p>
                            <p className="text-[11px] text-[#9C4E08] truncate tabular-nums">
                              Dates: {item.dates.join(", ")}
                            </p>
                          </div>
                          <Badge variant="warning" className="shrink-0 tabular-nums">
                            {item.count}× Leftover
                          </Badge>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                )}
              </section>

              <section className="space-y-2.5">
                <div className="flex items-center gap-1.5">
                  <CloudRain
                    className="h-4 w-4 text-[#DF6A18]"
                    strokeWidth={1.6}
                  />
                  <h2 className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#6E5141]">
                    Rain &amp; Context Impact
                  </h2>
                </div>

                <Card>
                  <CardContent className="p-4 divide-y divide-[#F2E7D6]">
                    {patterns.contextImpact.map((ctx) => {
                      const total = ctx.days || 1;
                      const soldPct = Math.round((ctx.soldOut / total) * 100);
                      const leftPct = Math.round((ctx.leftover / total) * 100);
                      return (
                        <div
                          key={ctx.chip}
                          className="py-2.5 first:pt-0 last:pb-0 space-y-1.5"
                        >
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-[#24150E]">
                              {ctx.chip}
                            </span>
                            <span className="text-[11px] text-[#6E5141] tabular-nums">
                              {ctx.days}d · {ctx.soldOut} Sold Out ·{" "}
                              {ctx.normal} Normal · {ctx.leftover} Leftover
                            </span>
                          </div>
                          <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-[#F4EAD9]">
                            {ctx.days > 0 ? (
                              <>
                                <div
                                  className="h-full bg-[#1F5E3B]"
                                  style={{ width: `${soldPct}%` }}
                                />
                                <div
                                  className="h-full bg-[#DF6A18]"
                                  style={{ width: `${leftPct}%` }}
                                />
                              </>
                            ) : null}
                          </div>
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>
              </section>
            </div>
          </div>
        </div>
      ) : activeTab === "trials" ? (
        <div className="space-y-3">
          <div className="flex items-center gap-1.5 text-xs text-[#6E5141]">
            <Sparkles
              className="h-4 w-4 text-[#DF6A18]"
              strokeWidth={1.6}
            />
            <span>
              Trial dishes prompt for Promote to Core or Retire after 3 actual
              runs.
            </span>
          </div>

          {trials.length === 0 ? (
            <Card>
              <CardContent className="p-6 text-center text-xs text-[#6E5141]">
                No active trial dishes in the queue. Tag any new recipe as
                &ldquo;Trial&rdquo; in Menu to track it here.
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {trials.map((item) => (
                <Card key={item.dish.id}>
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h3 className="font-serif text-[17px] font-semibold text-[#24150E]">
                            {item.dish.name_en}
                          </h3>
                          {item.readyForDecision ? (
                            <Badge variant="veg">Ready for Decision</Badge>
                          ) : (
                            <Badge variant="info">In Trial</Badge>
                          )}
                        </div>
                        {item.dish.name_local ? (
                          <p className="mt-0.5 text-xs text-[#6E5141]">
                            {item.dish.name_local}
                          </p>
                        ) : null}
                      </div>

                      <div className="flex items-center gap-1 shrink-0 pt-1">
                        {[1, 2, 3].map((step) => (
                          <span
                            key={step}
                            className={cn(
                              "h-2 w-2 rounded-full",
                              item.runCount >= step
                                ? "bg-[#1F5E3B]"
                                : "bg-[#E8D9C3]",
                            )}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between rounded-xl border border-[#F2E7D6] bg-[#FBF6EE] px-3 py-2 text-xs text-[#24150E] tabular-nums">
                      <span className="font-semibold">
                        {item.runCount >= 3
                          ? `${item.runCount}`
                          : `${item.runCount}/3`}{" "}
                        runs
                      </span>
                      <span className="text-[11px] text-[#6E5141]">
                        {item.soldOutCount} Sold Out · {item.normalCount} Normal
                        · {item.leftoverCount} Leftover
                        {item.unratedCount > 0
                          ? ` (${item.unratedCount} unrated)`
                          : ""}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        type="button"
                        size="sm"
                        disabled={busyId === item.dish.id}
                        onClick={() =>
                          handlePromote(item.dish.id, item.dish.name_en)
                        }
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                        <span>Promote to Core</span>
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={busyId === item.dish.id}
                        onClick={() =>
                          handleRetire(item.dish.id, item.dish.name_en)
                        }
                      >
                        <Archive className="h-3.5 w-3.5" strokeWidth={1.6} />
                        <span>Retire</span>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      ) : (
        <BulkBuyCalculator
          templateSlots={templateSlots}
          dishes={dishes}
          initialBaselines={initialBaselines}
        />
      )}
    </div>
  );
}
