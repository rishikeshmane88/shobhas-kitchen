"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight, Flame, Leaf } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { DayBuilderDrawer } from "@/features/calendar-panchang/components/DayBuilderDrawer";
import {
  getAllowedScopesForBranch,
  resolveMenuForDate,
  type DateOverrideRow,
  type OperationalBranch,
  type PanchangLockLevel,
  type PanchangRow,
  type TemplateSlotRow,
} from "@/features/calendar-panchang/engine";
import type { DishWithDisplay } from "@/features/dishes/schema";
import { cn } from "@/lib/utils";

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function panchangDotClass(level: PanchangLockLevel): string {
  switch (level) {
    case "hard_nv_lock":
      return "bg-[#A62C2B]";
    case "upvas_focus":
      return "bg-[#C86D3B]";
    case "festive_surge":
      return "bg-[#1F4D3A]";
    case "soft_veg_day":
      return "bg-[#6B655D]";
  }
}

interface CalendarViewProps {
  year: number;
  month: number;
  branch: OperationalBranch;
  onBranchChange: (branch: OperationalBranch) => void;
  onMonthNavigate: (year: number, month: number) => void;
  dishes: DishWithDisplay[];
  templateSlots: TemplateSlotRow[];
  overrides: DateOverrideRow[];
  panchangList: PanchangRow[];
  onTemplateSlotAdded: (slot: TemplateSlotRow) => void;
  onTemplateSlotRemoved: (slotId: string) => void;
  onDateOverrideAdded: (ov: DateOverrideRow) => void;
  onDateOverrideDeleted: (overrideId: string) => void;
  isLoadingMonth?: boolean;
}

export function CalendarView({
  year,
  month,
  branch,
  onBranchChange,
  onMonthNavigate,
  dishes,
  templateSlots,
  overrides,
  panchangList,
  onTemplateSlotAdded,
  onTemplateSlotRemoved,
  onDateOverrideAdded,
  onDateOverrideDeleted,
  isLoadingMonth,
}: CalendarViewProps) {
  const [calendarMode, setCalendarMode] = React.useState<"live" | "template">(
    "live",
  );
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [selectedDate, setSelectedDate] = React.useState<string | null>(
    () =>
      new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(
        new Date(),
      ),
  );
  const [selectedTemplateDay, setSelectedTemplateDay] = React.useState<
    number | null
  >(null);

  const dishesById = React.useMemo(
    () => new Map(dishes.map((d) => [d.id, d])),
    [dishes],
  );
  const panchangMap = React.useMemo(
    () => new Map(panchangList.map((p) => [p.panchang_date, p])),
    [panchangList],
  );

  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();

  function shiftMonth(delta: number) {
    const d = new Date(Date.UTC(year, month - 1 + delta, 1));
    onMonthNavigate(d.getUTCFullYear(), d.getUTCMonth() + 1);
  }

  return (
    <div className="space-y-4">
      {/* Controls Row: Branch Switcher + Live/Template Toggle */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div
          className="grid grid-cols-2 gap-1 rounded-xl bg-[#EFECE4] p-1"
          role="group"
          aria-label="Branch selector"
        >
          <button
            type="button"
            aria-pressed={branch === "SHOP_69"}
            onClick={() => onBranchChange("SHOP_69")}
            className={cn(
              "flex min-h-10 items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold transition-all duration-150 active:scale-[0.98] cursor-pointer",
              branch === "SHOP_69"
                ? "bg-[#1F4D3A] text-white shadow-xs"
                : "text-[#6B655D] hover:text-[#1C1917]",
            )}
          >
            <Leaf className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
            <span>Shop 69 · Pure Veg</span>
          </button>
          <button
            type="button"
            aria-pressed={branch === "SHOP_118"}
            onClick={() => onBranchChange("SHOP_118")}
            className={cn(
              "flex min-h-10 items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold transition-all duration-150 active:scale-[0.98] cursor-pointer",
              branch === "SHOP_118"
                ? "bg-[#8C3B2B] text-white shadow-xs"
                : "text-[#6B655D] hover:text-[#1C1917]",
            )}
          >
            <Flame className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
            <span>Shop 118 · Veg+NV</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1 rounded-xl border border-[#E6E0D4] bg-white p-1">
          <button
            type="button"
            onClick={() => setCalendarMode("live")}
            className={cn(
              "min-h-10 rounded-lg text-xs font-semibold transition-colors duration-150 cursor-pointer",
              calendarMode === "live"
                ? "bg-[#1C1917] text-white"
                : "text-[#6B655D] hover:text-[#1C1917]",
            )}
          >
            Live Calendar
          </button>
          <button
            type="button"
            onClick={() => setCalendarMode("template")}
            className={cn(
              "min-h-10 rounded-lg text-xs font-semibold transition-colors duration-150 cursor-pointer",
              calendarMode === "template"
                ? "bg-[#1C1917] text-white"
                : "text-[#6B655D] hover:text-[#1C1917]",
            )}
          >
            Master 30-Day Template
          </button>
        </div>
      </div>

      {calendarMode === "live" ? (
        <div className="space-y-3">
          {/* Editorial Month Card */}
          <Card className={cn(isLoadingMonth && "opacity-60")}>
            <CardContent className="p-4 space-y-4">
              {/* Month Header */}
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => shiftMonth(-1)}
                  aria-label="Previous month"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E6E0D4] bg-[#F7F5F0] text-[#6B655D] transition-all duration-150 hover:text-[#1C1917] active:scale-95 cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" strokeWidth={1.6} />
                </button>
                <h2 className="font-serif text-[20px] font-semibold tracking-tight text-[#1C1917] tabular-nums">
                  {MONTH_NAMES[month - 1]} {year}
                </h2>
                <button
                  type="button"
                  onClick={() => shiftMonth(1)}
                  aria-label="Next month"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E6E0D4] bg-[#F7F5F0] text-[#6B655D] transition-all duration-150 hover:text-[#1C1917] active:scale-95 cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" strokeWidth={1.6} />
                </button>
              </div>

              {/* Clean Frameless Calendar Grid */}
              <div>
                <div className="grid grid-cols-7 gap-1 pb-2 text-center text-[10px] font-semibold uppercase tracking-[0.08em] text-[#9C958B]">
                  {WEEKDAYS.map((wd) => (
                    <div key={wd}>{wd}</div>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-y-1.5 gap-x-1 md:gap-2">
                  {Array.from({ length: firstWeekday }).map((_, i) => (
                    <div key={`pad-${i}`} className="h-12 md:h-16" />
                  ))}

                  {Array.from({ length: daysInMonth }, (_, idx) => idx + 1).map(
                    (day) => {
                      const dateStr = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
                      const panchang = panchangMap.get(dateStr) ?? null;
                      const isSelected = selectedDate === dateStr;
                      const resolved = resolveMenuForDate({
                        date: dateStr,
                        branch,
                        templateSlots,
                        overrides,
                        dishesById,
                        panchang,
                      });
                      const dishCount =
                        resolved.slots.morning.length +
                        resolved.slots.afternoon.length +
                        resolved.slots.night.length;

                      return (
                        <button
                          key={dateStr}
                          type="button"
                          onClick={() => {
                            setSelectedDate(dateStr);
                            setSelectedTemplateDay(null);
                            setDrawerOpen(true);
                          }}
                          aria-label={`Open menu for ${dateStr}${panchang ? ` (${panchang.name_en})` : ""}`}
                          className="group flex h-12 md:h-16 flex-col items-center justify-center gap-0.5 md:gap-1 rounded-xl md:border md:border-[#F0ECE3] transition-all duration-150 hover:bg-[#F7F5F0] active:scale-95 cursor-pointer"
                        >
                          <span
                            className={cn(
                              "flex h-7 w-7 md:h-8 md:w-8 items-center justify-center rounded-full text-xs md:text-sm font-semibold tabular-nums transition-colors",
                              isSelected
                                ? "bg-[#1F4D3A] text-white"
                                : "text-[#1C1917] group-hover:bg-[#EFECE4]",
                            )}
                          >
                            {day}
                          </span>
                          <div className="flex h-2.5 md:h-4 items-center gap-1">
                            {panchang ? (
                              <span
                                title={`${panchang.name_en} (${panchang.name_mr})`}
                                className={cn(
                                  "h-1.5 w-1.5 md:h-2 md:w-2 rounded-full",
                                  panchangDotClass(panchang.lock_level),
                                )}
                              />
                            ) : null}
                            {dishCount > 0 ? (
                              <span className="text-[9px] md:text-[10px] md:rounded-md md:bg-[#F7F5F0] md:px-1.5 font-medium text-[#9C958B] tabular-nums">
                                {dishCount}
                              </span>
                            ) : null}
                          </div>
                        </button>
                      );
                    },
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Quiet Panchang Legend */}
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 px-2 text-[11px] font-medium text-[#6B655D]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[#A62C2B]" />
              Ekadashi / NV Lock
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[#C86D3B]" />
              Sankashti / Upvas
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[#1F4D3A]" />
              Festive Surge
            </span>
          </div>
        </div>
      ) : (
        /* Master 30-Day Template */
        <Card>
          <CardContent className="p-4 space-y-3">
            <p className="text-xs text-[#6B655D]">
              Master 30-Day loop. Live date overrides never mutate this
              template.
            </p>
            <div className="grid grid-cols-5 sm:grid-cols-6 lg:grid-cols-10 gap-2">
              {Array.from({ length: 30 }, (_, idx) => idx + 1).map((dayNum) => {
                const allowedScopes = getAllowedScopesForBranch(branch);
                const count = templateSlots.filter(
                  (s) =>
                    s.day_number === dayNum &&
                    allowedScopes.includes(s.branch_scope),
                ).length;

                return (
                  <button
                    key={dayNum}
                    type="button"
                    onClick={() => {
                      setSelectedTemplateDay(dayNum);
                      setSelectedDate(null);
                      setDrawerOpen(true);
                    }}
                    className="flex h-14 flex-col items-center justify-center rounded-xl border border-[#E6E0D4] bg-[#F7F5F0]/70 p-1 transition-all duration-150 hover:border-[#1F4D3A]/40 active:scale-95 cursor-pointer"
                  >
                    <span className="text-xs font-semibold text-[#1C1917] tabular-nums">
                      D{dayNum}
                    </span>
                    <span className="mt-0.5 text-[10px] font-medium text-[#1F4D3A] tabular-nums">
                      {count > 0 ? `${count} dishes` : "Empty"}
                    </span>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      <DayBuilderDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        mode={calendarMode}
        selectedDate={selectedDate}
        selectedTemplateDay={selectedTemplateDay}
        branch={branch}
        dishes={dishes}
        templateSlots={templateSlots}
        overrides={overrides}
        panchangMap={panchangMap}
        onTemplateSlotAdded={onTemplateSlotAdded}
        onTemplateSlotRemoved={onTemplateSlotRemoved}
        onDateOverrideAdded={onDateOverrideAdded}
        onDateOverrideDeleted={onDateOverrideDeleted}
      />
    </div>
  );
}
