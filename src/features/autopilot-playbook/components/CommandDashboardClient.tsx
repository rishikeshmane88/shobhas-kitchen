"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowRightLeft,
  ChevronDown,
  ChevronUp,
  Flame,
  Leaf,
  Lock,
  PackageCheck,
  PartyPopper,
  Share2,
  Sparkles,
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
  getWeeklySpecialBanner,
  resolveDualBranchMenus,
  type SpecialPosterPresetId,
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
import { formatPaiseToRupees } from "@/features/money-vendors/schema";
import type { PartyOrderRow } from "@/features/party-orders/schema";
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
  upcomingPartyOrders?: PartyOrderRow[];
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
  upcomingPartyOrders = [],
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

  const [shareDrawerState, setShareDrawerState] = React.useState<{
    open: boolean;
    mode: "daily" | "poster";
    preset: SpecialPosterPresetId;
  }>({
    open: false,
    mode: "daily",
    preset: "tuesday_puran_poli",
  });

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
      <Card key={branch} className="overflow-hidden">
        <div
          aria-hidden="true"
          className={cn(
            "h-[3px] w-full",
            isVegBranch ? "bg-[#1F5E3B]" : "bg-[#A61C1C]",
          )}
        />
        <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-[#F2E7D6] pb-3">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "flex h-7 w-7 items-center justify-center rounded-lg border",
                isVegBranch
                  ? "border-[#C9E4D2] bg-[#EBF5EE] text-[#1F5E3B]"
                  : "border-[#F3C8C8] bg-[#FCECEC] text-[#9B1C1C]",
              )}
            >
              {isVegBranch ? (
                <Leaf className="h-3.5 w-3.5" strokeWidth={1.6} />
              ) : (
                <Flame className="h-3.5 w-3.5" strokeWidth={1.6} />
              )}
            </span>
            <div>
              <h3 className="text-sm font-semibold text-[#24150E]">
                {isVegBranch ? "Shop 69 · Pure Veg" : "Shop 118 · Veg & NV"}
              </h3>
              <p className="text-[11px] text-[#9E8271] tabular-nums">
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
            <p className="py-3 text-center text-xs text-[#9E8271]">
              No dishes scheduled for this branch today.
            </p>
          ) : (
            <div className="divide-y divide-[#F2E7D6]">
              {slotEntries.map(({ slot, entries }) => (
                <div key={slot} className="py-2.5 first:pt-0 last:pb-0 space-y-1.5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.09em] text-[#9E8271]">
                    {MEAL_SLOT_LABELS[slot]}
                  </p>
                  <div className="divide-y divide-[#F2E7D6]/70">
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
                            <span className="truncate text-[13px] font-semibold text-[#24150E]">
                              {entry.dish.name_en}
                            </span>
                            {branch === "SHOP_118" &&
                            (entry.dish.diet_type === "non_veg" ||
                              entry.branchScope === "SHOP_118") ? (
                              <Badge variant="nonveg">
                                {entry.dish.diet_type === "non_veg"
                                  ? "Non-Veg"
                                  : "118 Special"}
                              </Badge>
                            ) : null}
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
                            <p className="mt-0.5 truncate text-xs text-[#6E5141]">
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
                          className="inline-flex min-h-8 shrink-0 items-center gap-1 rounded-lg border border-[#E8D9C3] bg-[#FBF6EE] px-2.5 text-[11px] font-semibold text-[#6E5141] transition-all duration-150 hover:border-[#DF6A18]/50 hover:text-[#A61C1C] active:scale-[0.98] cursor-pointer"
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

  const shop69DishCount = MEAL_SLOTS.reduce(
    (sum, s) =>
      sum +
      todayDual.shop69.slots[s].filter((e) => !e.lockedByPanchang).length,
    0,
  );
  const shop118DishCount = MEAL_SLOTS.reduce(
    (sum, s) =>
      sum +
      todayDual.shop118.slots[s].filter((e) => !e.lockedByPanchang).length,
    0,
  );
  const tomorrowPrepCount =
    cookPrepBrief.sharedAndShop69.length + cookPrepBrief.shop118Specials.length;
  const weeklySpecial = React.useMemo(
    () => getWeeklySpecialBanner(todayDate),
    [todayDate],
  );

  return (
    <div className="space-y-5">
      {/* Editorial Today Header + Service Pulse Strip + Branch Filter */}
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#DF6A18]">
            ॥ शोभा च किचन ॥ · Today&apos;s Service
          </p>
          <h1 className="font-serif mt-0.5 text-[24px] font-semibold leading-tight tracking-tight text-[#24150E] tabular-nums lg:text-[28px]">
            {formatHumanDate(todayDate)}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full border border-[#C9E4D2] bg-[#EBF5EE] px-2.5 py-0.5 text-[11px] font-semibold text-[#1F5E3B] tabular-nums">
              Shop 69 · {shop69DishCount} dishes
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-[#F3C8C8] bg-[#FCECEC] px-2.5 py-0.5 text-[11px] font-semibold text-[#9B1C1C] tabular-nums">
              Shop 118 · {shop118DishCount} dishes
            </span>
            <a
              href="#five-pm-playbook"
              className="inline-flex items-center gap-1 rounded-full border border-[#F5D594] bg-[#FEF4DF] px-2.5 py-0.5 text-[11px] font-semibold text-[#9C4E08] transition-colors hover:bg-[#FDE9BE] tabular-nums"
            >
              <span>5 PM Playbook · {tomorrowPrepCount} cues</span>
              <ArrowDown className="h-3 w-3" strokeWidth={1.8} />
            </a>
          </div>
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
            variant="amber"
            onClick={() =>
              setShareDrawerState({
                open: true,
                mode: "daily",
                preset: weeklySpecial?.posterPresetId ?? "tuesday_puran_poli",
              })
            }
            className="shrink-0 min-h-10"
          >
            <Share2 className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span>Share Menu &amp; Posters</span>
          </Button>
        </div>
      </div>

      {/* Weekly Signature Special Strip + Upcoming Party Orders */}
      {weeklySpecial || upcomingPartyOrders.length > 0 ? (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {weeklySpecial ? (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#F5D594] bg-[#FEF4DF]/80 px-4 py-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-[#DF6A18]" strokeWidth={1.7} />
                  <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#9C4E08]">
                    {weeklySpecial.badge}
                  </span>
                </div>
                <p className="mt-0.5 text-sm font-semibold text-[#24150E] truncate">
                  {weeklySpecial.title}
                </p>
                <p className="text-[11px] text-[#6E5141] truncate">
                  {weeklySpecial.subtitle}
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="default"
                onClick={() =>
                  setShareDrawerState({
                    open: true,
                    mode: "poster",
                    preset: weeklySpecial.posterPresetId,
                  })
                }
                className="shrink-0"
              >
                Promo Poster
              </Button>
            </div>
          ) : null}

          {upcomingPartyOrders.length > 0 ? (
            <Link
              href="/money/orders"
              className="flex items-center justify-between gap-3 rounded-2xl border border-[#C9E4D2] bg-[#EBF5EE]/75 px-4 py-3 transition-all duration-150 hover:bg-[#EBF5EE] active:scale-[0.99]"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1F5E3B] text-white">
                  <PartyPopper className="h-4 w-4" strokeWidth={1.6} />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#1F5E3B] uppercase tracking-[0.07em] tabular-nums">
                    {upcomingPartyOrders.length} Upcoming Party Order
                    {upcomingPartyOrders.length === 1 ? "" : "s"} (Next 3d)
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-[#24150E] truncate">
                    {upcomingPartyOrders[0].customer_name} ·{" "}
                    {formatHumanDate(upcomingPartyOrders[0].event_date)}
                  </p>
                  <p className="text-[11px] text-[#6E5141] truncate tabular-nums">
                    {upcomingPartyOrders[0].items_summary} · Bal{" "}
                    {formatPaiseToRupees(
                      Math.max(
                        0,
                        upcomingPartyOrders[0].total_amount_paise -
                          upcomingPartyOrders[0].advance_paid_paise,
                      ),
                    )}
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-[#1F5E3B]" strokeWidth={1.6} />
            </Link>
          ) : null}
        </div>
      ) : null}

      {/* Serene Collapsible Red Flags Strip — shown only when active */}
      {activeAlertCount > 0 ? (
        <div
          className={cn(
            "rounded-2xl border px-3.5 py-2.5 transition-colors",
            hasCriticalAlert
              ? "border-[#F3BDBD] bg-[#FEEBEB] text-[#991B1B]"
              : "border-[#F5D594] bg-[#FEF4DF] text-[#9C4E08]",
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
      <section id="five-pm-playbook" className="space-y-3 pt-1 scroll-mt-20">
        <div className="flex items-end justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#DF6A18]">
              5 PM Tomorrow Playbook
            </p>
            <h2 className="font-serif mt-0.5 text-[20px] font-semibold leading-snug text-[#24150E] tabular-nums">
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
        className="flex items-center justify-between gap-3 rounded-2xl border border-[#E8D9C3] bg-white p-4 shadow-[0_1px_3px_rgba(36,21,14,0.05)] transition-all duration-150 hover:border-[#DF6A18]/50 active:scale-[0.98]"
      >
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#F5D594] bg-[#FEF4DF] text-[#9C4E08]">
            <PackageCheck className="h-5 w-5" strokeWidth={1.6} />
          </span>
          <div>
            <p className="text-sm font-semibold text-[#24150E]">
              30-Day Wholesale Bulk Buy
            </p>
            <p className="text-xs text-[#6E5141]">
              Compute monthly Borlas, Oil Tins &amp; Crates
            </p>
          </div>
        </div>
        <ArrowRight className="h-4 w-4 shrink-0 text-[#6E5141]" strokeWidth={1.6} />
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
        open={shareDrawerState.open}
        onClose={() =>
          setShareDrawerState((prev) => ({ ...prev, open: false }))
        }
        dualMenu={todayDual}
        initialBranch={branchFilter === "SHOP_118" ? "SHOP_118" : "SHOP_69"}
        initialMode={shareDrawerState.mode}
        initialPosterPreset={shareDrawerState.preset}
      />
    </div>
  );
}
