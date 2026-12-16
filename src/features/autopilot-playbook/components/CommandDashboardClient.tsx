"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  ArrowRightLeft,
  ChevronDown,
  ChevronUp,
  Flame,
  Leaf,
  Lock,
  PackageCheck,
  Share2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { SegmentedTabs } from "@/components/ui/tabs";
import { BuyTomorrowCard } from "@/features/autopilot-playbook/components/BuyTomorrowCard";
import { PlanBSwapDrawer } from "@/features/autopilot-playbook/components/PlanBSwapDrawer";
import { ShareMenuCardDrawer } from "@/features/autopilot-playbook/components/ShareMenuCardDrawer";
import { TellTheCookCard } from "@/features/autopilot-playbook/components/TellTheCookCard";
import {
  buildBuyTomorrowList,
  buildCookPrepBrief,
  formatHumanDate,
  resolveDualBranchMenus,
} from "@/features/autopilot-playbook/engine";
import type { VendorRow } from "@/features/autopilot-playbook/schema";
import type {
  DateOverrideRow,
  OperationalBranch,
  PanchangRow,
  ResolvedDayMenu,
  ResolvedDishEntry,
  TemplateSlotRow,
} from "@/features/calendar-panchang/engine";
import {
  MEAL_SLOTS,
  MEAL_SLOT_LABELS,
  type DishWithDisplay,
  type MealSlot,
} from "@/features/dishes/schema";
import { DaySignalBar } from "@/features/signals-analytics/components/DaySignalBar";
import type { DaySignalRow } from "@/features/signals-analytics/schema";
import type { LeakAlert } from "@/features/weekly-audit-sheets/engine";
import { cn } from "@/lib/utils";

type BranchFilter = "ALL" | "SHOP_69" | "SHOP_118";

interface CommandDashboardClientProps {
  todayDate: string;
  tomorrowDate: string;
  dishes: DishWithDisplay[];
  templateSlots: TemplateSlotRow[];
  initialOverrides: DateOverrideRow[];
  panchangList: PanchangRow[];
  initialVendors: VendorRow[];
  leakAlerts?: LeakAlert[];
  todaySignals?: DaySignalRow[];
}

export function CommandDashboardClient({
  todayDate,
  tomorrowDate,
  dishes,
  templateSlots,
  initialOverrides,
  panchangList,
  initialVendors,
  leakAlerts = [],
  todaySignals = [],
}: CommandDashboardClientProps) {
  const [branchFilter, setBranchFilter] = React.useState<BranchFilter>("ALL");
  const [redFlagsExpanded, setRedFlagsExpanded] = React.useState(true);
  const [overrides, setOverrides] =
    React.useState<DateOverrideRow[]>(initialOverrides);
  const [vendors, setVendors] = React.useState<VendorRow[]>(initialVendors);

  const [swapTarget, setSwapTarget] = React.useState<{
    date: string;
    branch: OperationalBranch;
    mealSlot: MealSlot;
    entry: ResolvedDishEntry;
  } | null>(null);

  const [shareDrawerOpen, setShareDrawerOpen] = React.useState(false);

  const dishesById = React.useMemo(
    () => new Map(dishes.map((d) => [d.id, d])),
    [dishes],
  );
  const panchangMap = React.useMemo(
    () => new Map(panchangList.map((p) => [p.panchang_date, p])),
    [panchangList],
  );

  const todayDual = React.useMemo(
    () =>
      resolveDualBranchMenus({
        date: todayDate,
        templateSlots,
        overrides,
        dishesById,
        panchangMap,
      }),
    [todayDate, templateSlots, overrides, dishesById, panchangMap],
  );

  const tomorrowDual = React.useMemo(
    () =>
      resolveDualBranchMenus({
        date: tomorrowDate,
        templateSlots,
        overrides,
        dishesById,
        panchangMap,
      }),
    [tomorrowDate, templateSlots, overrides, dishesById, panchangMap],
  );

  const cookPrepBrief = React.useMemo(
    () => buildCookPrepBrief(tomorrowDual),
    [tomorrowDual],
  );

  const buyTomorrowGroups = React.useMemo(
    () => buildBuyTomorrowList(tomorrowDual, vendors),
    [tomorrowDual, vendors],
  );

  const todayPanchang = panchangMap.get(todayDate) ?? null;
  const tomorrowPanchang = panchangMap.get(tomorrowDate) ?? null;

  const hasTomorrowNvLock = tomorrowPanchang?.lock_level === "hard_nv_lock";
  const activeAlertCount = (hasTomorrowNvLock ? 1 : 0) + leakAlerts.length;
  const hasCriticalAlert = leakAlerts.some((a) => a.severity === "critical");

  function handlePlanBSwapped(
    newOverride: DateOverrideRow,
    replacedOverrideId?: string,
  ) {
    setOverrides((prev) => {
      const base = replacedOverrideId
        ? prev.filter((o) => o.id !== replacedOverrideId)
        : prev;
      const exists = base.some((o) => o.id === newOverride.id);
      return exists
        ? base.map((o) => (o.id === newOverride.id ? newOverride : o))
        : [...base, newOverride];
    });
  }

  function handleVendorSaved(saved: VendorRow) {
    setVendors((prev) => {
      const exists = prev.some((v) => v.id === saved.id);
      return exists
        ? prev.map((v) => (v.id === saved.id ? saved : v))
        : [saved, ...prev];
    });
  }

  function renderBranchCard(branch: OperationalBranch, menu: ResolvedDayMenu) {
    const isVegBranch = branch === "SHOP_69";
    const slotEntries = MEAL_SLOTS.map((slot) => ({
      slot,
      entries: menu.slots[slot],
    })).filter((s) => s.entries.length > 0);

    return (
      <Card key={branch}>
        <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-[#F0ECE3] pb-3">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "flex h-7 w-7 items-center justify-center rounded-lg border",
                isVegBranch
                  ? "border-[#D3E4DC] bg-[#EBF3EF] text-[#1F4D3A]"
                  : "border-[#EED3CD] bg-[#F9ECE9] text-[#8C3B2B]",
              )}
            >
              {isVegBranch ? (
                <Leaf className="h-3.5 w-3.5" strokeWidth={1.6} />
              ) : (
                <Flame className="h-3.5 w-3.5" strokeWidth={1.6} />
              )}
            </span>
            <div>
              <h3 className="text-sm font-semibold text-[#1C1917]">
                {isVegBranch ? "Shop 69 · Pure Veg" : "Shop 118 · Veg & NV"}
              </h3>
              <p className="text-[11px] text-[#9C958B] tabular-nums">
                Template Day {menu.dayNumber}
              </p>
            </div>
          </div>
          <Badge variant={isVegBranch ? "veg" : "nonveg"}>
            {isVegBranch ? "Pure Veg" : "Veg + NV"}
          </Badge>
        </CardHeader>

        <CardContent className="pt-3 space-y-3">
          {slotEntries.length === 0 ? (
            <p className="py-3 text-center text-xs text-[#9C958B]">
              No dishes scheduled for this branch today.
            </p>
          ) : (
            <div className="divide-y divide-[#F0ECE3]">
              {slotEntries.map(({ slot, entries }) => (
                <div key={slot} className="py-2.5 first:pt-0 last:pb-0 space-y-1.5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.09em] text-[#9C958B]">
                    {MEAL_SLOT_LABELS[slot]}
                  </p>
                  <div className="divide-y divide-[#F0ECE3]/70">
                    {entries.map((entry) => (
                      <div
                        key={`${branch}-${slot}-${entry.dish.id}`}
                        className={cn(
                          "flex items-center justify-between gap-2.5 py-2 first:pt-0.5 last:pb-0.5",
                          entry.lockedByPanchang && "opacity-60",
                        )}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="truncate text-[13px] font-semibold text-[#1C1917]">
                              {entry.dish.name_en}
                            </span>
                            {entry.source === "date_override" ? (
                              <Badge variant="upvas">Plan B</Badge>
                            ) : null}
                            {entry.lockedByPanchang ? (
                              <Badge variant="danger">
                                <Lock className="h-2.5 w-2.5" strokeWidth={1.6} />
                                Panchang Lock
                              </Badge>
                            ) : null}
                          </div>
                          {entry.dish.name_local ? (
                            <p className="mt-0.5 truncate text-xs text-[#6B655D]">
                              {entry.dish.name_local}
                            </p>
                          ) : null}
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            setSwapTarget({
                              date: todayDate,
                              branch,
                              mealSlot: slot,
                              entry,
                            })
                          }
                          aria-label={`Swap ${entry.dish.name_en} on ${branch}`}
                          className="inline-flex min-h-8 shrink-0 items-center gap-1 rounded-lg border border-[#E6E0D4] bg-[#F7F5F0] px-2.5 text-[11px] font-semibold text-[#6B655D] transition-all duration-150 hover:border-[#1F4D3A]/40 hover:text-[#1F4D3A] active:scale-[0.98] cursor-pointer"
                        >
                          <ArrowRightLeft className="h-3 w-3" strokeWidth={1.6} />
                          <span>Swap</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          <DaySignalBar
            branch={branch}
            date={todayDate}
            initial={todaySignals.find((s) => s.branch === branch) ?? null}
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      {/* Editorial Today Header + Branch Filter */}
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#6B655D]">
            Today&apos;s Service
          </p>
          <h1 className="font-serif mt-0.5 text-[24px] font-semibold leading-tight tracking-tight text-[#1C1917] tabular-nums lg:text-[28px]">
            {formatHumanDate(todayDate)}
          </h1>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <SegmentedTabs
            value={branchFilter}
            onChange={setBranchFilter}
            className="sm:w-56"
            options={[
              { value: "ALL", label: "All" },
              { value: "SHOP_69", label: "69" },
              { value: "SHOP_118", label: "118" },
            ]}
          />

          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setShareDrawerOpen(true)}
            className="shrink-0 min-h-10"
          >
            <Share2 className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span>Share Today&apos;s Menu</span>
          </Button>
        </div>
      </div>

      {/* Serene Collapsible Red Flags Strip — shown only when active */}
      {activeAlertCount > 0 ? (
        <div
          className={cn(
            "rounded-2xl border px-3.5 py-2.5 transition-colors",
            hasCriticalAlert
              ? "border-[#F4D0D0] bg-[#FDECEC] text-[#A62C2B]"
              : "border-[#F2DFB8] bg-[#FDF5E6] text-[#9A5B13]",
          )}
        >
          <button
            type="button"
            onClick={() => setRedFlagsExpanded((v) => !v)}
            aria-expanded={redFlagsExpanded}
            className="flex w-full items-center justify-between gap-2 text-left cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" strokeWidth={1.6} />
              <span className="text-xs font-semibold tabular-nums">
                {activeAlertCount} Active Advisory
                {activeAlertCount === 1 ? "" : "ies"}
              </span>
            </div>
            {redFlagsExpanded ? (
              <ChevronUp className="h-4 w-4 shrink-0 opacity-70" strokeWidth={1.6} />
            ) : (
              <ChevronDown className="h-4 w-4 shrink-0 opacity-70" strokeWidth={1.6} />
            )}
          </button>

          {redFlagsExpanded ? (
            <div className="mt-2.5 divide-y divide-black/5 border-t border-black/5 pt-2 space-y-2">
              {hasTomorrowNvLock && tomorrowPanchang ? (
                <div className="pt-0.5 text-xs">
                  <p className="font-semibold">
                    Tomorrow: {tomorrowPanchang.name_en} ({tomorrowPanchang.name_mr})
                  </p>
                  <p className="mt-0.5 text-[11px] opacity-85">
                    Non-veg prep &amp; meat orders are paused for Shop 118 unless
                    overridden in Menu.
                  </p>
                </div>
              ) : null}

              {leakAlerts.map((alert) => (
                <Link
                  key={alert.id}
                  href="/money"
                  className="block pt-2 text-xs transition-opacity hover:opacity-80"
                >
                  <p className="font-semibold">{alert.title}</p>
                  <p className="mt-0.5 text-[11px] opacity-85">{alert.detail}</p>
                </Link>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Today's Menu Cards */}
      <section
        className={cn(
          "grid grid-cols-1 gap-4",
          branchFilter === "ALL" ? "lg:grid-cols-2 lg:items-start" : "max-w-3xl",
        )}
      >
        {branchFilter === "ALL" || branchFilter === "SHOP_69"
          ? renderBranchCard("SHOP_69", todayDual.shop69)
          : null}
        {branchFilter === "ALL" || branchFilter === "SHOP_118"
          ? renderBranchCard("SHOP_118", todayDual.shop118)
          : null}
      </section>

      {/* 5 PM Tomorrow Playbook */}
      <section className="space-y-3 pt-1">
        <div className="flex items-end justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#C86D3B]">
              5 PM Tomorrow Playbook
            </p>
            <h2 className="font-serif mt-0.5 text-[20px] font-semibold leading-snug text-[#1C1917] tabular-nums">
              For {formatHumanDate(tomorrowDate)}
            </h2>
          </div>
          {tomorrowPanchang ? (
            <Badge variant="upvas">{tomorrowPanchang.name_en}</Badge>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
          <TellTheCookCard brief={cookPrepBrief} />

          <BuyTomorrowCard
            date={tomorrowDate}
            groups={buyTomorrowGroups}
            onVendorSaved={handleVendorSaved}
          />
        </div>
      </section>

      {/* Subtle Link to Bulk Buy Calculator */}
      <Link
        href="/signals"
        className="flex items-center justify-between gap-3 rounded-2xl border border-[#E6E0D4] bg-white p-4 shadow-[0_1px_2px_rgba(28,25,23,0.04)] transition-all duration-150 hover:border-[#1F4D3A]/40 active:scale-[0.98]"
      >
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E6E0D4] bg-[#F7F5F0] text-[#1F4D3A]">
            <PackageCheck className="h-5 w-5" strokeWidth={1.6} />
          </span>
          <div>
            <p className="text-sm font-semibold text-[#1C1917]">
              30-Day Wholesale Bulk Buy
            </p>
            <p className="text-xs text-[#6B655D]">
              Compute monthly Borlas, Oil Tins &amp; Crates
            </p>
          </div>
        </div>
        <ArrowRight className="h-4 w-4 shrink-0 text-[#6B655D]" strokeWidth={1.6} />
      </Link>

      <PlanBSwapDrawer
        open={Boolean(swapTarget)}
        onClose={() => setSwapTarget(null)}
        target={swapTarget}
        dishes={dishes}
        panchang={todayPanchang}
        panchangOverrideActive={todayDual.shop118.hasPanchangOverride}
        onSwapped={handlePlanBSwapped}
      />

      <ShareMenuCardDrawer
        open={shareDrawerOpen}
        onClose={() => setShareDrawerOpen(false)}
        dualMenu={todayDual}
        initialBranch={branchFilter === "SHOP_118" ? "SHOP_118" : "SHOP_69"}
      />
    </div>
  );
}
