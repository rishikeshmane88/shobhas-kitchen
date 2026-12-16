"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRightLeft, Flame, Leaf, Loader2, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { MobileDrawer } from "@/components/ui/drawer";
import { swapDishPlanBAction } from "@/features/autopilot-playbook/actions";
import { getEligiblePlanBBackups } from "@/features/autopilot-playbook/engine";
import type {
  DateOverrideRow,
  OperationalBranch,
  PanchangRow,
  ResolvedDishEntry,
} from "@/features/calendar-panchang/engine";
import {
  DIET_TYPE_LABELS,
  MEAL_SLOT_LABELS,
  type DishWithDisplay,
  type MealSlot,
} from "@/features/dishes/schema";
import { cn } from "@/lib/utils";

interface PlanBSwapDrawerProps {
  open: boolean;
  onClose: () => void;
  target: {
    date: string;
    branch: OperationalBranch;
    mealSlot: MealSlot;
    entry: ResolvedDishEntry;
  } | null;
  dishes: DishWithDisplay[];
  panchang: PanchangRow | null;
  panchangOverrideActive: boolean;
  onSwapped: (override: DateOverrideRow, replacedOverrideId?: string) => void;
}

export function PlanBSwapDrawer(props: PlanBSwapDrawerProps) {
  if (!props.open || !props.target) return null;

  return (
    <PlanBSwapDrawerContent
      key={`${props.target.date}-${props.target.branch}-${props.target.mealSlot}-${props.target.entry.dish.id}`}
      {...props}
      target={props.target}
    />
  );
}

function PlanBSwapDrawerContent({
  open,
  onClose,
  target,
  dishes,
  panchang,
  panchangOverrideActive,
  onSwapped,
}: PlanBSwapDrawerProps & {
  target: NonNullable<PlanBSwapDrawerProps["target"]>;
}) {
  const [isSwappingId, setIsSwappingId] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const backups = React.useMemo(
    () =>
      getEligiblePlanBBackups({
        dishToSwap: target.entry.dish,
        branch: target.branch,
        scope: target.entry.branchScope,
        dishes,
        panchang,
        panchangOverrideActive,
      }),
    [target, dishes, panchang, panchangOverrideActive],
  );

  async function handleSelectBackup(replacement: DishWithDisplay) {
    setError(null);
    setIsSwappingId(replacement.id);
    try {
      const res = await swapDishPlanBAction({
        menu_date: target.date,
        branch: target.branch,
        meal_slot: target.mealSlot,
        replaced_dish_id: target.entry.dish.id,
        replacement_dish_id: replacement.id,
        panchang_override: panchangOverrideActive,
      });

      if (!res.ok || !res.override) {
        setError(res.error ?? "Plan B swap failed.");
        return;
      }

      onSwapped(res.override, res.replacedOverrideId);
      onClose();
    } finally {
      setIsSwappingId(null);
    }
  }

  return (
    <MobileDrawer
      open={open}
      onClose={onClose}
      title={`Plan B Swap · ${target.entry.dish.name_en}`}
      subtitle={`${target.branch === "SHOP_69" ? "Shop 69 (Pure Veg)" : "Shop 118"} · ${MEAL_SLOT_LABELS[target.mealSlot]} · Master Template stays untouched`}
    >
      {error ? (
        <div
          role="alert"
          className="mb-3 rounded-xl border border-[#F4D0D0] bg-[#FDECEC] px-3 py-2 text-xs font-medium text-[#A62C2B]"
        >
          {error}
        </div>
      ) : null}

      {backups.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#E6E0D4] bg-white p-6 text-center space-y-2">
          <p className="text-sm font-semibold text-[#1C1917]">
            No compatible backup dishes found
          </p>
          <p className="text-xs text-[#6B655D]">
            Tag quick-prep dishes as &ldquo;Backup&rdquo; in Dish Palette to
            unlock 1-tap Plan B swaps.
          </p>
          <Link
            href="/menu"
            className="inline-flex min-h-10 items-center justify-center rounded-xl bg-[#1F4D3A] px-4 text-xs font-semibold text-white"
          >
            Open Dish Palette
          </Link>
        </div>
      ) : (
        <div className="divide-y divide-[#F0ECE3] overflow-hidden rounded-2xl border border-[#E6E0D4] bg-white">
          {backups.map((dish) => {
            const busy = isSwappingId === dish.id;
            const sameSlot = dish.meal_slot === target.mealSlot;
            return (
              <button
                key={dish.id}
                type="button"
                disabled={Boolean(isSwappingId)}
                onClick={() => handleSelectBackup(dish)}
                className={cn(
                  "flex w-full items-center justify-between gap-3 p-3.5 text-left transition-all duration-150 hover:bg-[#F7F5F0]/70 active:scale-[0.99] cursor-pointer",
                )}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    {dish.diet_type === "pure_veg" ? (
                      <Leaf
                        className="h-3.5 w-3.5 shrink-0 text-[#1F4D3A]"
                        strokeWidth={1.6}
                      />
                    ) : dish.diet_type === "upvas" ? (
                      <Sparkles
                        className="h-3.5 w-3.5 shrink-0 text-[#9A5B13]"
                        strokeWidth={1.6}
                      />
                    ) : (
                      <Flame
                        className="h-3.5 w-3.5 shrink-0 text-[#8C3B2B]"
                        strokeWidth={1.6}
                      />
                    )}
                    <span className="truncate text-sm font-semibold text-[#1C1917]">
                      {dish.name_en}
                    </span>
                    {dish.name_local ? (
                      <span className="truncate text-xs text-[#6B655D]">
                        ({dish.name_local})
                      </span>
                    ) : null}
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1">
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
                    <Badge>Backup</Badge>
                    {!sameSlot ? (
                      <Badge>{MEAL_SLOT_LABELS[dish.meal_slot]}</Badge>
                    ) : null}
                  </div>
                  {dish.t12_prep_cue ? (
                    <p className="mt-1.5 text-xs text-[#6B655D] line-clamp-1">
                      {dish.t12_prep_cue}
                    </p>
                  ) : null}
                </div>

                <span className="inline-flex h-9 shrink-0 items-center gap-1 rounded-xl border border-[#D3E4DC] bg-[#EBF3EF] px-3 text-xs font-semibold text-[#1F4D3A]">
                  {busy ? (
                    <Loader2
                      className="h-3.5 w-3.5 animate-spin"
                      strokeWidth={1.6}
                    />
                  ) : (
                    <>
                      <ArrowRightLeft
                        className="h-3.5 w-3.5"
                        strokeWidth={1.6}
                      />
                      <span>Swap</span>
                    </>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </MobileDrawer>
  );
}
