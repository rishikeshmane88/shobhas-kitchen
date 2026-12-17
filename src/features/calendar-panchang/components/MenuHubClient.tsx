"use client";

import * as React from "react";
import { SegmentedTabs } from "@/components/ui/tabs";
import { fetchMonthDataAction } from "@/features/calendar-panchang/actions";
import { CalendarView } from "@/features/calendar-panchang/components/CalendarView";
import { MonthIntelPanel } from "@/features/calendar-panchang/components/MonthIntelPanel";
import type {
  DateOverrideRow,
  MonthIntelRow,
  OperationalBranch,
  PanchangRow,
  TemplateSlotRow,
} from "@/features/calendar-panchang/engine";
import { DishPalette } from "@/features/dishes/components/DishPalette";
import type { DishWithDisplay } from "@/features/dishes/schema";

type SubView = "calendar" | "palette" | "intel";

interface MenuHubClientProps {
  initialYear: number;
  initialMonth: number;
  initialDishes: DishWithDisplay[];
  initialTemplateSlots: TemplateSlotRow[];
  initialOverrides: DateOverrideRow[];
  initialPanchang: PanchangRow[];
  initialInsights: MonthIntelRow[];
}

export function MenuHubClient({
  initialYear,
  initialMonth,
  initialDishes,
  initialTemplateSlots,
  initialOverrides,
  initialPanchang,
  initialInsights,
}: MenuHubClientProps) {
  const [subView, setSubView] = React.useState<SubView>("calendar");
  const [branch, setBranch] = React.useState<OperationalBranch>("SHOP_69");

  const [year, setYear] = React.useState(initialYear);
  const [month, setMonth] = React.useState(initialMonth);
  const [isLoadingMonth, setIsLoadingMonth] = React.useState(false);

  const [dishes, setDishes] = React.useState<DishWithDisplay[]>(initialDishes);
  const [templateSlots, setTemplateSlots] =
    React.useState<TemplateSlotRow[]>(initialTemplateSlots);
  const [overrides, setOverrides] =
    React.useState<DateOverrideRow[]>(initialOverrides);
  const [panchangList, setPanchangList] =
    React.useState<PanchangRow[]>(initialPanchang);
  const [insights, setInsights] =
    React.useState<MonthIntelRow[]>(initialInsights);

  async function handleMonthNavigate(nextYear: number, nextMonth: number) {
    setYear(nextYear);
    setMonth(nextMonth);
    setIsLoadingMonth(true);
    try {
      const data = await fetchMonthDataAction(nextYear, nextMonth);
      setOverrides(data.overrides);
      setPanchangList(data.panchang);
      setInsights(data.insights);
    } finally {
      setIsLoadingMonth(false);
    }
  }

  function handleDishUpserted(saved: DishWithDisplay) {
    setDishes((prev) => {
      const exists = prev.some((d) => d.id === saved.id);
      if (exists) {
        return prev.map((d) => (d.id === saved.id ? saved : d));
      }
      return [saved, ...prev];
    });
  }

  function handleDishArchived(dishId: string) {
    setDishes((prev) => prev.filter((d) => d.id !== dishId));
  }

  function handleTemplateSlotAdded(slot: TemplateSlotRow) {
    setTemplateSlots((prev) => {
      const exists = prev.some((s) => s.id === slot.id);
      return exists
        ? prev.map((s) => (s.id === slot.id ? slot : s))
        : [...prev, slot];
    });
  }

  function handleTemplateSlotRemoved(slotId: string) {
    setTemplateSlots((prev) => prev.filter((s) => s.id !== slotId));
  }

  function handleDateOverrideAdded(ov: DateOverrideRow) {
    setOverrides((prev) => {
      const cleaned = prev.filter(
        (existing) =>
          !(
            existing.menu_date === ov.menu_date &&
            existing.branch_scope === ov.branch_scope &&
            existing.meal_slot === ov.meal_slot &&
            existing.dish_id === ov.dish_id &&
            existing.action !== ov.action
          ),
      );
      const exists = cleaned.some((e) => e.id === ov.id);
      return exists
        ? cleaned.map((e) => (e.id === ov.id ? ov : e))
        : [...cleaned, ov];
    });
  }

  function handleDateOverrideDeleted(overrideId: string) {
    setOverrides((prev) => prev.filter((o) => o.id !== overrideId));
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#DF6A18]">
            ॥ शोभा च किचन ॥ · Menu Planning &amp; Registry
          </p>
          <h1 className="font-serif mt-0.5 text-[24px] font-semibold leading-tight tracking-tight text-[#24150E] lg:text-[28px]">
            Menu &amp; Calendar
          </h1>
        </div>

        <SegmentedTabs
          value={subView}
          onChange={setSubView}
          className="md:w-96"
          options={[
            { value: "calendar", label: "Calendar" },
            { value: "palette", label: "Dish Palette" },
            { value: "intel", label: "Month Intel" },
          ]}
        />
      </div>

      {subView === "calendar" ? (
        <CalendarView
          year={year}
          month={month}
          branch={branch}
          onBranchChange={setBranch}
          onMonthNavigate={handleMonthNavigate}
          dishes={dishes}
          templateSlots={templateSlots}
          overrides={overrides}
          panchangList={panchangList}
          onTemplateSlotAdded={handleTemplateSlotAdded}
          onTemplateSlotRemoved={handleTemplateSlotRemoved}
          onDateOverrideAdded={handleDateOverrideAdded}
          onDateOverrideDeleted={handleDateOverrideDeleted}
          isLoadingMonth={isLoadingMonth}
        />
      ) : null}

      {subView === "palette" ? (
        <DishPalette
          dishes={dishes}
          onDishUpserted={handleDishUpserted}
          onDishArchived={handleDishArchived}
        />
      ) : null}

      {subView === "intel" ? (
        <MonthIntelPanel
          month={month}
          insights={insights}
          onMonthChange={(nextMonth) => handleMonthNavigate(year, nextMonth)}
          isLoading={isLoadingMonth}
        />
      ) : null}
    </div>
  );
}
