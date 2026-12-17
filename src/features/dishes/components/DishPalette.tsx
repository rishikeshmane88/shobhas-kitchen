"use client";

import * as React from "react";
import {
  Flame,
  Leaf,
  Plus,
  Search,
  Sparkles,
  UtensilsCrossed,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DishDrawer } from "@/features/dishes/components/DishDrawer";
import {
  DIET_TYPES,
  DIET_TYPE_LABELS,
  DISH_STATUSES,
  DISH_STATUS_LABELS,
  DISH_TYPE_LABELS,
  MEAL_SLOTS,
  MEAL_SLOT_LABELS,
  type DietType,
  type DishStatus,
  type DishWithDisplay,
  type MealSlot,
} from "@/features/dishes/schema";
import { cn } from "@/lib/utils";

interface DishPaletteProps {
  dishes: DishWithDisplay[];
  onDishUpserted: (dish: DishWithDisplay) => void;
  onDishArchived: (dishId: string) => void;
}

export function DishPalette({
  dishes,
  onDishUpserted,
  onDishArchived,
}: DishPaletteProps) {
  const [search, setSearch] = React.useState("");
  const [slotFilter, setSlotFilter] = React.useState<MealSlot | "ALL">("ALL");
  const [dietFilter, setDietFilter] = React.useState<DietType | "ALL">("ALL");
  const [statusFilter, setStatusFilter] = React.useState<DishStatus | "ALL">(
    "ALL",
  );

  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [editingDish, setEditingDish] = React.useState<DishWithDisplay | null>(
    null,
  );

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return dishes.filter((d) => {
      if (!d.is_active) return false;
      if (slotFilter !== "ALL" && d.meal_slot !== slotFilter) return false;
      if (dietFilter !== "ALL" && d.diet_type !== dietFilter) return false;
      if (statusFilter !== "ALL" && d.status !== statusFilter) return false;
      if (!q) return true;
      const inName = d.name_en.toLowerCase().includes(q);
      const inLocal = d.name_local?.toLowerCase().includes(q) ?? false;
      const inIng = d.core_ingredients.some((i) =>
        i.toLowerCase().includes(q),
      );
      return inName || inLocal || inIng;
    });
  }, [dishes, search, slotFilter, dietFilter, statusFilter]);

  return (
    <div className="space-y-4">
      {/* Search + Add CTA */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9E8271]"
            strokeWidth={1.6}
            aria-hidden="true"
          />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search dish or ingredient..."
            className="pl-9"
          />
        </div>
        <Button
          type="button"
          onClick={() => {
            setEditingDish(null);
            setDrawerOpen(true);
          }}
        >
          <Plus className="h-4 w-4" strokeWidth={1.6} />
          <span>Add Dish</span>
        </Button>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-col gap-2 md:flex-row md:flex-wrap md:items-center md:justify-between">
        <div className="flex gap-1.5 overflow-x-auto pb-0.5 no-scrollbar md:flex-wrap md:overflow-visible">
          <button
            type="button"
            onClick={() => setSlotFilter("ALL")}
            className={cn(
              "shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-all duration-150 active:scale-[0.98] cursor-pointer",
              slotFilter === "ALL"
                ? "border-[#24150E] bg-[#24150E] text-white"
                : "border-[#E8D9C3] bg-white text-[#6E5141]",
            )}
          >
            All Slots
          </button>
          {MEAL_SLOTS.map((slot) => (
            <button
              key={slot}
              type="button"
              onClick={() => setSlotFilter(slot)}
              className={cn(
                "shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-all duration-150 active:scale-[0.98] cursor-pointer",
                slotFilter === slot
                  ? "border-[#24150E] bg-[#24150E] text-white"
                  : "border-[#E8D9C3] bg-white text-[#6E5141]",
              )}
            >
              {MEAL_SLOT_LABELS[slot]}
            </button>
          ))}
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-0.5 no-scrollbar md:flex-wrap md:overflow-visible">
          <button
            type="button"
            onClick={() => setDietFilter("ALL")}
            className={cn(
              "shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-all duration-150 active:scale-[0.98] cursor-pointer",
              dietFilter === "ALL"
                ? "border-[#1F5E3B] bg-[#1F5E3B] text-white"
                : "border-[#E8D9C3] bg-white text-[#6E5141]",
            )}
          >
            All Diets
          </button>
          {DIET_TYPES.map((diet) => (
            <button
              key={diet}
              type="button"
              onClick={() => setDietFilter(diet)}
              className={cn(
                "shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-all duration-150 active:scale-[0.98] cursor-pointer",
                dietFilter === diet
                  ? "border-[#1F5E3B] bg-[#1F5E3B] text-white"
                  : "border-[#E8D9C3] bg-white text-[#6E5141]",
              )}
            >
              {DIET_TYPE_LABELS[diet]}
            </button>
          ))}
          {DISH_STATUSES.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() =>
                setStatusFilter((prev) => (prev === st ? "ALL" : st))
              }
              className={cn(
                "shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-all duration-150 active:scale-[0.98] cursor-pointer",
                statusFilter === st
                  ? "border-[#DF6A18] bg-[#DF6A18] text-white"
                  : "border-[#E8D9C3] bg-white text-[#6E5141]",
              )}
            >
              {DISH_STATUS_LABELS[st]}
            </button>
          ))}
        </div>
      </div>

      {/* Dish Cards Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#E8D9C3] bg-white p-8 text-center">
          <UtensilsCrossed
            className="mx-auto h-7 w-7 text-[#9E8271]"
            strokeWidth={1.6}
            aria-hidden="true"
          />
          <p className="mt-2.5 text-sm font-semibold text-[#24150E]">
            No matching dishes yet
          </p>
          <p className="mt-1 text-xs text-[#6E5141]">
            Tap &ldquo;+ Add Dish&rdquo; to register your first dish in 20
            seconds.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {filtered.map((dish) => {
            const dietBadgeVariant =
              dish.diet_type === "pure_veg"
                ? "veg"
                : dish.diet_type === "upvas"
                  ? "upvas"
                  : "nonveg";

            return (
              <button
                key={dish.id}
                type="button"
                onClick={() => {
                  setEditingDish(dish);
                  setDrawerOpen(true);
                }}
                className="flex flex-col overflow-hidden rounded-2xl border border-[#E8D9C3] bg-white p-2.5 text-left shadow-[0_1px_2px_rgba(28,25,23,0.04)] transition-all duration-150 hover:border-[#1F5E3B]/40 active:scale-[0.98] cursor-pointer"
              >
                {dish.signed_photo_url ? (
                  <div className="h-24 w-full overflow-hidden rounded-xl bg-[#F4EAD9]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={dish.signed_photo_url}
                      alt={dish.name_en}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </div>
                ) : (
                  <div
                    className={cn(
                      "flex h-12 w-full items-center justify-between rounded-xl px-3",
                      dish.diet_type === "pure_veg"
                        ? "bg-[#EBF5EE]"
                        : dish.diet_type === "upvas"
                          ? "bg-[#FEF4DF]"
                          : "bg-[#FCECEC]",
                    )}
                  >
                    {dish.diet_type === "pure_veg" ? (
                      <Leaf
                        className="h-4 w-4 text-[#1F5E3B]"
                        strokeWidth={1.6}
                      />
                    ) : dish.diet_type === "upvas" ? (
                      <Sparkles
                        className="h-4 w-4 text-[#9C4E08]"
                        strokeWidth={1.6}
                      />
                    ) : (
                      <Flame
                        className="h-4 w-4 text-[#9B1C1C]"
                        strokeWidth={1.6}
                      />
                    )}
                    <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#6E5141]">
                      {MEAL_SLOT_LABELS[dish.meal_slot]}
                    </span>
                  </div>
                )}

                <div className="flex flex-1 flex-col justify-between pt-2.5">
                  <div>
                    <h3 className="text-[13px] font-semibold leading-snug text-[#24150E] line-clamp-2">
                      {dish.name_en}
                    </h3>
                    {dish.name_local ? (
                      <p className="mt-0.5 text-xs text-[#6E5141] truncate">
                        {dish.name_local}
                      </p>
                    ) : null}
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center gap-1">
                    <Badge variant={dietBadgeVariant}>
                      {DIET_TYPE_LABELS[dish.diet_type]}
                    </Badge>
                    <Badge>{DISH_TYPE_LABELS[dish.dish_type]}</Badge>
                    {dish.status !== "core" ? (
                      <Badge variant="upvas">
                        {DISH_STATUS_LABELS[dish.status]}
                      </Badge>
                    ) : null}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      <DishDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        editingDish={editingDish}
        onSaved={onDishUpserted}
        onArchived={onDishArchived}
      />
    </div>
  );
}
