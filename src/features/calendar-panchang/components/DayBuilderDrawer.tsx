"use client";

import * as React from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CalendarCheck,
  Flame,
  Leaf,
  Lock,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MobileDrawer } from "@/components/ui/drawer";
import { Switch } from "@/components/ui/switch";
import {
  assignDishToDateAction,
  assignDishToTemplateAction,
  removeDishFromDateAction,
  removeDishFromTemplateAction,
  togglePanchangOverrideAction,
} from "@/features/calendar-panchang/actions";
import {
  analyzeDayMenu,
  buildLastUsedMap,
  getAllowedScopesForBranch,
  getTemplateDayNumber,
  resolveMenuForDate,
  sortPaletteForPicker,
  type DateOverrideRow,
  type MenuScope,
  type OperationalBranch,
  type PanchangRow,
  type ResolvedDishEntry,
  type TemplateSlotRow,
} from "@/features/calendar-panchang/engine";
import {
  DIET_TYPE_LABELS,
  MEAL_SLOTS,
  MEAL_SLOT_LABELS,
  type DishWithDisplay,
  type MealSlot,
} from "@/features/dishes/schema";
import { cn } from "@/lib/utils";

interface DayBuilderDrawerProps {
  open: boolean;
  onClose: () => void;
  mode: "live" | "template";
  selectedDate: string | null;
  selectedTemplateDay: number | null;
  branch: OperationalBranch;
  dishes: DishWithDisplay[];
  templateSlots: TemplateSlotRow[];
  overrides: DateOverrideRow[];
  panchangMap: Map<string, PanchangRow>;
  onTemplateSlotAdded: (slot: TemplateSlotRow) => void;
  onTemplateSlotRemoved: (slotId: string) => void;
  onDateOverrideAdded: (ov: DateOverrideRow) => void;
  onDateOverrideDeleted: (overrideId: string) => void;
}

export function DayBuilderDrawer(props: DayBuilderDrawerProps) {
  if (!props.open) return null;

  return (
    <DayBuilderDrawerContent
      key={`${props.mode}-${props.selectedDate ?? "none"}-${props.selectedTemplateDay ?? "none"}-${props.branch}`}
      {...props}
    />
  );
}

function DayBuilderDrawerContent({
  open,
  onClose,
  mode,
  selectedDate,
  selectedTemplateDay,
  branch,
  dishes,
  templateSlots,
  overrides,
  panchangMap,
  onTemplateSlotAdded,
  onTemplateSlotRemoved,
  onDateOverrideAdded,
  onDateOverrideDeleted,
}: DayBuilderDrawerProps) {
  const [pickerSlot, setPickerSlot] = React.useState<MealSlot | null>(null);
  const [assignScope, setAssignScope] = React.useState<MenuScope>("shared_veg");
  const [manualNvUnlock, setManualNvUnlock] = React.useState(false);
  const [isBusy, setIsBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const dishesById = React.useMemo(
    () => new Map(dishes.map((d) => [d.id, d])),
    [dishes],
  );

  const activeDate = selectedDate ?? "2026-12-15";
  const panchang =
    mode === "live" && selectedDate
      ? (panchangMap.get(selectedDate) ?? null)
      : null;

  const lastUsedMap = React.useMemo(() => {
    if (mode !== "live" || !selectedDate) return new Map<string, string>();
    return buildLastUsedMap({
      targetDate: selectedDate,
      branch,
      templateSlots,
      overrides,
      dishesById,
    });
  }, [mode, selectedDate, branch, templateSlots, overrides, dishesById]);

  const resolvedLive = React.useMemo(() => {
    if (mode !== "live" || !selectedDate) return null;
    return resolveMenuForDate({
      date: selectedDate,
      branch,
      templateSlots,
      overrides,
      dishesById,
      panchang,
      recentHistory: lastUsedMap,
    });
  }, [
    mode,
    selectedDate,
    branch,
    templateSlots,
    overrides,
    dishesById,
    panchang,
    lastUsedMap,
  ]);

  const resolvedTemplateSlots = React.useMemo(() => {
    const empty: Record<MealSlot, ResolvedDishEntry[]> = {
      morning: [],
      afternoon: [],
      night: [],
    };
    if (mode !== "template" || !selectedTemplateDay) return empty;
    const allowedScopes = getAllowedScopesForBranch(branch);
    const matching = templateSlots.filter(
      (s) =>
        s.day_number === selectedTemplateDay &&
        allowedScopes.includes(s.branch_scope),
    );
    for (const row of matching) {
      const dish = dishesById.get(row.dish_id);
      if (!dish || !dish.is_active) continue;
      if (branch === "SHOP_69" && dish.diet_type === "non_veg") continue;
      empty[row.meal_slot].push({
        dish,
        source:
          row.branch_scope === "shared_veg"
            ? "mirrored_shared_veg"
            : "branch_delta",
        branchScope: row.branch_scope,
        templateSlotId: row.id,
        lockedByPanchang: false,
        panchangOverridden: false,
      });
    }
    return empty;
  }, [mode, selectedTemplateDay, branch, templateSlots, dishesById]);

  const slots =
    mode === "live" && resolvedLive ? resolvedLive.slots : resolvedTemplateSlots;

  const warnings = React.useMemo(() => {
    if (mode === "live" && resolvedLive) return resolvedLive.warnings;
    return analyzeDayMenu(resolvedTemplateSlots, new Map(), activeDate);
  }, [mode, resolvedLive, resolvedTemplateSlots, activeDate]);

  const isHardNvLockDate =
    mode === "live" &&
    branch === "SHOP_118" &&
    panchang?.lock_level === "hard_nv_lock";

  const hasExistingOverride = Boolean(resolvedLive?.hasPanchangOverride);
  const panchangOverrideActive = manualNvUnlock || hasExistingOverride;

  const pickerOptions = React.useMemo(() => {
    if (!pickerSlot) return [];
    return sortPaletteForPicker({
      dishes,
      mealSlot: pickerSlot,
      branch,
      panchang,
      panchangOverrideActive,
      lastUsedMap,
      targetDate: activeDate,
    });
  }, [
    pickerSlot,
    dishes,
    branch,
    panchang,
    panchangOverrideActive,
    lastUsedMap,
    activeDate,
  ]);

  async function handleTogglePanchangOverride(checked: boolean) {
    if (!selectedDate) return;
    setManualNvUnlock(checked);
    setError(null);

    const nonVegEntries = MEAL_SLOTS.flatMap((slot) =>
      slots[slot]
        .filter((e) => e.dish.diet_type === "non_veg")
        .map((e) => ({
          meal_slot: slot,
          dish_id: e.dish.id,
          overrideId: e.overrideId,
        })),
    );

    if (nonVegEntries.length === 0) return;

    setIsBusy(true);
    try {
      const res = await togglePanchangOverrideAction({
        menu_date: selectedDate,
        allowNonVeg: checked,
        nonVegEntries,
      });
      if (!res.ok) {
        setError(res.error ?? "Failed to update Panchang override.");
        return;
      }
      for (const ov of res.updatedOverrides) {
        onDateOverrideAdded(ov);
      }
    } finally {
      setIsBusy(false);
    }
  }

  async function handlePickDish(dish: DishWithDisplay) {
    if (!pickerSlot) return;
    setError(null);
    setIsBusy(true);

    const targetScope: MenuScope =
      dish.diet_type === "non_veg" ? "SHOP_118" : assignScope;

    try {
      if (mode === "template" && selectedTemplateDay) {
        const res = await assignDishToTemplateAction({
          day_number: selectedTemplateDay,
          branch_scope: targetScope,
          meal_slot: pickerSlot,
          dish_id: dish.id,
        });
        if (!res.ok || !res.slot) {
          setError(res.error ?? "Could not add dish to template.");
          return;
        }
        onTemplateSlotAdded(res.slot);
        setPickerSlot(null);
      } else if (mode === "live" && selectedDate) {
        const res = await assignDishToDateAction({
          menu_date: selectedDate,
          branch_scope: targetScope,
          meal_slot: pickerSlot,
          dish_id: dish.id,
          panchang_override:
            dish.diet_type === "non_veg" ? panchangOverrideActive : false,
        });
        if (!res.ok || !res.override) {
          setError(res.error ?? "Could not assign dish to date.");
          return;
        }
        onDateOverrideAdded(res.override);
        setPickerSlot(null);
      }
    } finally {
      setIsBusy(false);
    }
  }

  async function handleRemoveEntry(slot: MealSlot, entry: ResolvedDishEntry) {
    setError(null);
    setIsBusy(true);
    try {
      if (mode === "template" && entry.templateSlotId) {
        const res = await removeDishFromTemplateAction(entry.templateSlotId);
        if (!res.ok) {
          setError(res.error ?? "Could not remove template dish.");
          return;
        }
        onTemplateSlotRemoved(entry.templateSlotId);
      } else if (mode === "live" && selectedDate) {
        const res = await removeDishFromDateAction({
          menu_date: selectedDate,
          branch_scope: entry.branchScope,
          meal_slot: slot,
          dish_id: entry.dish.id,
          overrideId: entry.overrideId,
          isFromTemplate: entry.source !== "date_override",
        });
        if (!res.ok) {
          setError(res.error ?? "Could not remove dish from date.");
          return;
        }
        if (res.deletedOverrideId) {
          onDateOverrideDeleted(res.deletedOverrideId);
        }
        if (res.createdRemoveOverride) {
          onDateOverrideAdded(res.createdRemoveOverride);
        }
      }
    } finally {
      setIsBusy(false);
    }
  }

  const title =
    mode === "template"
      ? `Master Template · Day ${selectedTemplateDay ?? 1}`
      : selectedDate
        ? `${selectedDate} (Day ${getTemplateDayNumber(selectedDate)})`
        : "Day Menu";

  const subtitle =
    branch === "SHOP_69"
      ? "Shop 69 · Pure Veg Kitchen (Non-Veg Locked)"
      : "Shop 118 · Mirror Shared Veg + Shop 118 Delta";

  return (
    <MobileDrawer
      open={open}
      onClose={onClose}
      title={pickerSlot ? `Pick ${MEAL_SLOT_LABELS[pickerSlot]} Dish` : title}
      subtitle={subtitle}
    >
      {error ? (
        <div
          role="alert"
          className="mb-3 rounded-xl border border-[#F3BDBD] bg-[#FEEBEB] px-3 py-2 text-xs font-medium text-[#991B1B]"
        >
          {error}
        </div>
      ) : null}

      {pickerSlot ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setPickerSlot(null)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[#E8D9C3] bg-white px-3 text-xs font-semibold text-[#24150E] transition-all duration-150 active:scale-[0.98] cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span>Back to Day</span>
            </button>

            <div className="flex rounded-xl bg-[#F4EAD9] p-1 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setAssignScope("shared_veg")}
                className={cn(
                  "rounded-lg px-2.5 py-1 transition-all cursor-pointer",
                  assignScope === "shared_veg"
                    ? "bg-white text-[#1F5E3B] shadow-xs"
                    : "text-[#6E5141]",
                )}
              >
                Shared Veg Core
              </button>
              <button
                type="button"
                onClick={() => setAssignScope(branch)}
                className={cn(
                  "rounded-lg px-2.5 py-1 transition-all cursor-pointer",
                  assignScope === branch
                    ? "bg-white text-[#24150E] shadow-xs"
                    : "text-[#6E5141]",
                )}
              >
                {branch === "SHOP_69" ? "Shop 69 Only" : "Shop 118 Only"}
              </button>
            </div>
          </div>

          {panchang ? (
            <div className="rounded-xl border border-[#F5D594] bg-[#FEF4DF] px-3 py-2 text-xs text-[#9C4E08]">
              <span className="font-semibold">{panchang.name_en}</span> (
              {panchang.name_mr}) —{" "}
              {panchang.lock_level === "hard_nv_lock"
                ? "Upvas pinned to top; Non-Veg locked unless overridden."
                : "Upvas dishes pinned to top."}
            </div>
          ) : null}

          {pickerOptions.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#E8D9C3] bg-white p-6 text-center text-xs text-[#6E5141]">
              No {MEAL_SLOT_LABELS[pickerSlot].toLowerCase()} dishes available
              for {branch === "SHOP_69" ? "Shop 69 (Pure Veg)" : "Shop 118"}.
              Add one in the Palette tab first.
            </div>
          ) : (
            <div className="divide-y divide-[#F2E7D6] overflow-hidden rounded-2xl border border-[#E8D9C3] bg-white">
              {pickerOptions.map((option) => {
                const {
                  dish,
                  usedDaysAgo,
                  isPinnedUpvas,
                  isLockedByPanchang,
                } = option;
                return (
                  <button
                    key={dish.id}
                    type="button"
                    disabled={isBusy || isLockedByPanchang}
                    onClick={() => handlePickDish(dish)}
                    className={cn(
                      "flex w-full items-center justify-between gap-3 p-3.5 text-left transition-all duration-150",
                      isLockedByPanchang
                        ? "bg-[#F4EAD9]/50 opacity-55 cursor-not-allowed"
                        : isPinnedUpvas
                          ? "bg-[#FEF4DF]/50 hover:bg-[#FEF4DF] active:scale-[0.99] cursor-pointer"
                          : "hover:bg-[#FBF6EE]/70 active:scale-[0.99] cursor-pointer",
                    )}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        {dish.diet_type === "pure_veg" ? (
                          <Leaf
                            className="h-3.5 w-3.5 shrink-0 text-[#1F5E3B]"
                            strokeWidth={1.6}
                          />
                        ) : dish.diet_type === "upvas" ? (
                          <Sparkles
                            className="h-3.5 w-3.5 shrink-0 text-[#9C4E08]"
                            strokeWidth={1.6}
                          />
                        ) : (
                          <Flame
                            className="h-3.5 w-3.5 shrink-0 text-[#9B1C1C]"
                            strokeWidth={1.6}
                          />
                        )}
                        <span className="truncate text-sm font-semibold text-[#24150E]">
                          {dish.name_en}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-1">
                        <Badge
                          variant={
                            dish.diet_type === "pure_veg"
                              ? "veg"
                              : dish.diet_type === "upvas"
                                ? "upvas"
                                : "nonveg"
                          }
                        >
                          {DIET_TYPE_LABELS[dish.diet_type]}
                        </Badge>
                        {isPinnedUpvas ? (
                          <Badge variant="upvas">Upvas Pinned</Badge>
                        ) : null}
                        {usedDaysAgo !== null ? (
                          <Badge
                            variant={usedDaysAgo <= 4 ? "warning" : "default"}
                          >
                            Used {usedDaysAgo}d ago
                          </Badge>
                        ) : null}
                        {isLockedByPanchang ? (
                          <Badge variant="danger">
                            <Lock className="h-3 w-3" strokeWidth={1.6} />
                            Locked · Panchang
                          </Badge>
                        ) : null}
                      </div>
                    </div>

                    {isLockedByPanchang ? (
                      <Lock
                        className="h-4 w-4 shrink-0 text-[#9E8271]"
                        strokeWidth={1.6}
                      />
                    ) : (
                      <Plus
                        className="h-5 w-5 shrink-0 text-[#1F5E3B]"
                        strokeWidth={1.6}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Panchang Banner */}
          {panchang ? (
            <div
              className={cn(
                "rounded-2xl border p-3.5 space-y-2.5",
                panchang.lock_level === "hard_nv_lock"
                  ? "border-[#F5D594] bg-[#FEF4DF]"
                  : "border-[#C9E4D2] bg-[#EBF5EE]",
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#9C4E08]">
                    Marathi Panchang
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-[#24150E]">
                    {panchang.name_en} · {panchang.name_mr}
                  </p>
                  {panchang.description ? (
                    <p className="mt-0.5 text-xs text-[#6E5141]">
                      {panchang.description}
                    </p>
                  ) : null}
                </div>
                <CalendarCheck
                  className="h-5 w-5 shrink-0 text-[#9C4E08]"
                  strokeWidth={1.6}
                />
              </div>

              {isHardNvLockDate ? (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-[#F5D594] bg-white px-3 py-2">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#24150E]">
                      Non-Veg Locked on Shop 118
                    </p>
                    <p className="text-[11px] text-[#6E5141]">
                      1-tap owner override for this date only
                    </p>
                  </div>
                  <Switch
                    checked={panchangOverrideActive}
                    onCheckedChange={handleTogglePanchangOverride}
                    disabled={isBusy}
                    aria-label="Override Panchang non-veg lock"
                  />
                </div>
              ) : null}
            </div>
          ) : null}

          {/* Quiet Sanity Warnings */}
          {warnings.length > 0 ? (
            <div className="space-y-1.5">
              {warnings.map((w, idx) => (
                <div
                  key={`${w.kind}-${idx}`}
                  className="flex items-center gap-2 rounded-xl border border-[#F5D594] bg-[#FEF4DF] px-3 py-2 text-xs font-medium text-[#9C4E08]"
                >
                  <AlertTriangle
                    className="h-4 w-4 shrink-0"
                    strokeWidth={1.6}
                  />
                  <span>{w.message}</span>
                </div>
              ))}
            </div>
          ) : null}

          {/* Morning / Afternoon / Night Sections */}
          {MEAL_SLOTS.map((slot) => {
            const entries = slots[slot];
            return (
              <div
                key={slot}
                className="rounded-2xl border border-[#E8D9C3] bg-white p-3.5 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[#24150E]">
                    {MEAL_SLOT_LABELS[slot]}
                  </h3>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => setPickerSlot(slot)}
                  >
                    <Plus className="h-3.5 w-3.5" strokeWidth={1.6} />
                    <span>Pick from Palette</span>
                  </Button>
                </div>

                {entries.length === 0 ? (
                  <p className="text-xs text-[#9E8271]">
                    No dishes scheduled yet.
                  </p>
                ) : (
                  <div className="divide-y divide-[#F2E7D6]">
                    {entries.map((entry) => (
                      <div
                        key={`${slot}-${entry.dish.id}-${entry.branchScope}`}
                        className={cn(
                          "flex items-center justify-between gap-2 py-2 first:pt-0.5 last:pb-0.5",
                          entry.lockedByPanchang && "opacity-60",
                        )}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-sm font-semibold text-[#24150E]">
                              {entry.dish.name_en}
                            </span>
                            {entry.lockedByPanchang ? (
                              <Lock
                                className="h-3.5 w-3.5 text-[#991B1B]"
                                strokeWidth={1.6}
                              />
                            ) : null}
                          </div>
                          <div className="mt-1 flex flex-wrap gap-1">
                            <Badge
                              variant={
                                entry.dish.diet_type === "pure_veg"
                                  ? "veg"
                                  : entry.dish.diet_type === "upvas"
                                    ? "upvas"
                                    : "nonveg"
                              }
                            >
                              {DIET_TYPE_LABELS[entry.dish.diet_type]}
                            </Badge>
                            <Badge>
                              {entry.source === "mirrored_shared_veg"
                                ? "Shared Veg"
                                : entry.source === "branch_delta"
                                  ? `${branch === "SHOP_69" ? "69" : "118"} Delta`
                                  : "Date Override"}
                            </Badge>
                            {entry.lockedByPanchang ? (
                              <Badge variant="danger">Locked · Panchang</Badge>
                            ) : entry.panchangOverridden ? (
                              <Badge variant="warning">Owner Override</Badge>
                            ) : null}
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleRemoveEntry(slot, entry)}
                          aria-label={`Remove ${entry.dish.name_en}`}
                          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#9E8271] transition-colors hover:bg-[#FEEBEB] hover:text-[#991B1B] cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" strokeWidth={1.6} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </MobileDrawer>
  );
}
