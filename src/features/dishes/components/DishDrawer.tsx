"use client";

import * as React from "react";
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Flame,
  Leaf,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { MobileDrawer } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { archiveDishAction, upsertDishAction } from "@/features/dishes/actions";
import { uploadDishPhoto } from "@/features/dishes/imageCompress";
import {
  DIET_TYPES,
  DIET_TYPE_LABELS,
  DISH_STATUSES,
  DISH_STATUS_LABELS,
  DISH_TYPES,
  DISH_TYPE_LABELS,
  MEAL_SLOTS,
  MEAL_SLOT_LABELS,
  type DietType,
  type DishStatus,
  type DishType,
  type DishWithDisplay,
  type MealSlot,
} from "@/features/dishes/schema";
import { cn } from "@/lib/utils";

interface DishDrawerProps {
  open: boolean;
  onClose: () => void;
  editingDish: DishWithDisplay | null;
  onSaved: (dish: DishWithDisplay) => void;
  onArchived?: (dishId: string) => void;
}

export function DishDrawer({
  open,
  onClose,
  editingDish,
  onSaved,
  onArchived,
}: DishDrawerProps) {
  if (!open) return null;

  return (
    <DishDrawerContent
      key={editingDish?.id ?? "new"}
      open={open}
      onClose={onClose}
      editingDish={editingDish}
      onSaved={onSaved}
      onArchived={onArchived}
    />
  );
}

function DishDrawerContent({
  open,
  onClose,
  editingDish,
  onSaved,
  onArchived,
}: DishDrawerProps) {
  const [nameEn, setNameEn] = React.useState(editingDish?.name_en ?? "");
  const [mealSlot, setMealSlot] = React.useState<MealSlot>(
    editingDish?.meal_slot ?? "afternoon",
  );
  const [dietType, setDietType] = React.useState<DietType>(
    editingDish?.diet_type ?? "pure_veg",
  );

  const [moreOpen, setMoreOpen] = React.useState(() =>
    Boolean(
      editingDish &&
        (editingDish.name_local ||
          editingDish.photo_url ||
          editingDish.t12_prep_cue ||
          editingDish.core_ingredients.length > 0 ||
          editingDish.status !== "core"),
    ),
  );
  const [nameLocal, setNameLocal] = React.useState(
    editingDish?.name_local ?? "",
  );
  const [photoPath, setPhotoPath] = React.useState<string | null>(
    editingDish?.photo_url ?? null,
  );
  const [photoPreview, setPhotoPreview] = React.useState<string | null>(
    editingDish?.signed_photo_url ?? null,
  );
  const [dishType, setDishType] = React.useState<DishType>(
    editingDish?.dish_type ?? "dry_bhaji",
  );
  const [status, setStatus] = React.useState<DishStatus>(
    editingDish?.status ?? "core",
  );
  const [effortLevel, setEffortLevel] = React.useState<number>(
    editingDish?.effort_level ?? 2,
  );
  const [t12PrepCue, setT12PrepCue] = React.useState(
    editingDish?.t12_prep_cue ?? "",
  );
  const [ingredients, setIngredients] = React.useState<string[]>(
    editingDish?.core_ingredients ?? [],
  );
  const [ingredientDraft, setIngredientDraft] = React.useState("");

  const [isUploading, setIsUploading] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setIsUploading(true);
    try {
      const { storagePath, signedUrl } = await uploadDishPhoto(file);
      setPhotoPath(storagePath);
      setPhotoPreview(signedUrl ?? URL.createObjectURL(file));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to upload dish photo.",
      );
    } finally {
      setIsUploading(false);
    }
  }

  function addIngredientTag() {
    const cleaned = ingredientDraft.trim();
    if (!cleaned) return;
    if (!ingredients.includes(cleaned)) {
      setIngredients((prev) => [...prev, cleaned]);
    }
    setIngredientDraft("");
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const pendingIngredient = ingredientDraft.trim();
    const finalIngredients =
      pendingIngredient && !ingredients.includes(pendingIngredient)
        ? [...ingredients, pendingIngredient]
        : ingredients;

    setIsSaving(true);
    try {
      const result = await upsertDishAction({
        id: editingDish?.id,
        name_en: nameEn,
        name_local: nameLocal || null,
        photo_url: photoPath,
        meal_slot: mealSlot,
        dish_type: dishType,
        diet_type: dietType,
        status,
        effort_level: effortLevel,
        t12_prep_cue: t12PrepCue || null,
        core_ingredients: finalIngredients,
        is_active: true,
      });

      if (!result.ok || !result.dish) {
        setError(result.error ?? "Could not save dish.");
        return;
      }

      onSaved(result.dish);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save dish.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleArchive() {
    if (!editingDish) return;
    setIsSaving(true);
    setError(null);
    try {
      const res = await archiveDishAction(editingDish.id);
      if (!res.ok) {
        setError(res.error ?? "Could not archive dish.");
        return;
      }
      onArchived?.(editingDish.id);
      onClose();
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <MobileDrawer
      open={open}
      onClose={onClose}
      title={editingDish ? "Edit Dish" : "Add Dish (20s)"}
      subtitle="Required: Name, Meal Slot & Diet. Everything else is optional."
      footer={
        <div className="flex items-center gap-2">
          {editingDish ? (
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={handleArchive}
              disabled={isSaving}
              title="Archive dish"
              aria-label="Archive dish"
              className="text-[#A62C2B] border-[#F4D0D0] hover:bg-[#FDECEC]"
            >
              <Trash2 className="h-4 w-4" strokeWidth={1.6} />
            </Button>
          ) : null}
          <Button
            type="submit"
            form="dish-registry-form"
            size="lg"
            className="flex-1"
            disabled={isSaving || isUploading}
          >
            {isSaving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.6} />
                <span>Saving...</span>
              </>
            ) : editingDish ? (
              "Save Changes"
            ) : (
              "Save Dish to Palette"
            )}
          </Button>
        </div>
      }
    >
      <form
        id="dish-registry-form"
        onSubmit={handleSave}
        className="space-y-4"
      >
        {error ? (
          <div
            role="alert"
            className="rounded-xl border border-[#F4D0D0] bg-[#FDECEC] px-3 py-2 text-xs font-medium text-[#A62C2B]"
          >
            {error}
          </div>
        ) : null}

        <div className="rounded-2xl border border-[#E6E0D4] bg-white p-4 space-y-4">
          {/* 1. Dish Name */}
          <div className="space-y-1.5">
            <label
              htmlFor="dish-name-en"
              className="block text-[11px] font-semibold uppercase tracking-[0.09em] text-[#6B655D]"
            >
              Dish Name (English) *
            </label>
            <Input
              id="dish-name-en"
              value={nameEn}
              onChange={(e) => setNameEn(e.target.value)}
              placeholder="e.g., Aloo Bhaji, Sabudana Khichdi"
              required
            />
          </div>

          {/* 2. Meal Slot */}
          <div className="space-y-1.5">
            <span className="block text-[11px] font-semibold uppercase tracking-[0.09em] text-[#6B655D]">
              Meal Slot *
            </span>
            <div className="grid grid-cols-3 gap-2">
              {MEAL_SLOTS.map((slot) => {
                const selected = mealSlot === slot;
                return (
                  <button
                    key={slot}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setMealSlot(slot)}
                    className={cn(
                      "min-h-11 rounded-xl border px-3 py-2 text-xs font-semibold transition-all duration-150 active:scale-[0.98] cursor-pointer",
                      selected
                        ? "border-[#1F4D3A] bg-[#1F4D3A] text-white"
                        : "border-[#E6E0D4] bg-[#F7F5F0] text-[#6B655D]",
                    )}
                  >
                    {MEAL_SLOT_LABELS[slot]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Diet Type */}
          <div className="space-y-1.5">
            <span className="block text-[11px] font-semibold uppercase tracking-[0.09em] text-[#6B655D]">
              Diet Type *
            </span>
            <div className="grid grid-cols-3 gap-2">
              {DIET_TYPES.map((diet) => {
                const selected = dietType === diet;
                const activeClass =
                  diet === "pure_veg"
                    ? "border-[#1F4D3A] bg-[#1F4D3A] text-white"
                    : diet === "upvas"
                      ? "border-[#C86D3B] bg-[#C86D3B] text-white"
                      : "border-[#8C3B2B] bg-[#8C3B2B] text-white";
                return (
                  <button
                    key={diet}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setDietType(diet)}
                    className={cn(
                      "flex min-h-11 items-center justify-center gap-1.5 rounded-xl border px-2 py-2 text-xs font-semibold transition-all duration-150 active:scale-[0.98] cursor-pointer",
                      selected
                        ? activeClass
                        : "border-[#E6E0D4] bg-[#F7F5F0] text-[#6B655D]",
                    )}
                  >
                    {diet === "pure_veg" ? (
                      <Leaf
                        className="h-3.5 w-3.5"
                        strokeWidth={1.6}
                        aria-hidden="true"
                      />
                    ) : diet === "upvas" ? (
                      <Sparkles
                        className="h-3.5 w-3.5"
                        strokeWidth={1.6}
                        aria-hidden="true"
                      />
                    ) : (
                      <Flame
                        className="h-3.5 w-3.5"
                        strokeWidth={1.6}
                        aria-hidden="true"
                      />
                    )}
                    <span>{DIET_TYPE_LABELS[diet]}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Collapsible More Details */}
        <div className="rounded-2xl border border-[#E6E0D4] bg-white">
          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            aria-expanded={moreOpen}
            className="flex min-h-11 w-full items-center justify-between px-4 py-2.5 text-xs font-semibold text-[#1C1917] cursor-pointer"
          >
            <span>More Details (Marathi, Photo, Prep Cue)</span>
            {moreOpen ? (
              <ChevronUp
                className="h-4 w-4 text-[#6B655D]"
                strokeWidth={1.6}
              />
            ) : (
              <ChevronDown
                className="h-4 w-4 text-[#6B655D]"
                strokeWidth={1.6}
              />
            )}
          </button>

          {moreOpen ? (
            <div className="space-y-4 border-t border-[#F0ECE3] px-4 py-4">
              {/* Local Name */}
              <div className="space-y-1.5">
                <label
                  htmlFor="dish-name-local"
                  className="block text-[11px] font-semibold uppercase tracking-[0.09em] text-[#6B655D]"
                >
                  Marathi / Hindi Name
                </label>
                <Input
                  id="dish-name-local"
                  value={nameLocal}
                  onChange={(e) => setNameLocal(e.target.value)}
                  placeholder="e.g., बटाटा भाजी / साबुदाणा खिचडी"
                />
              </div>

              {/* Photo Upload */}
              <div className="space-y-1.5">
                <span className="block text-[11px] font-semibold uppercase tracking-[0.09em] text-[#6B655D]">
                  Dish Photo (WebP ≤ 800px)
                </span>
                <div className="flex items-center gap-3">
                  <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-[#E6E0D4] bg-[#F7F5F0] px-3.5 py-2 text-xs font-semibold text-[#1C1917] transition-all duration-150 active:scale-[0.98]">
                    {isUploading ? (
                      <Loader2
                        className="h-4 w-4 animate-spin"
                        strokeWidth={1.6}
                      />
                    ) : (
                      <Camera
                        className="h-4 w-4 text-[#1F4D3A]"
                        strokeWidth={1.6}
                      />
                    )}
                    <span>{isUploading ? "Compressing..." : "Upload Photo"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={handlePhotoChange}
                      disabled={isUploading}
                    />
                  </label>
                  {photoPreview ? (
                    <div className="relative h-12 w-12 overflow-hidden rounded-xl border border-[#E6E0D4]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photoPreview}
                        alt={nameEn || "Dish preview"}
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setPhotoPath(null);
                          setPhotoPreview(null);
                        }}
                        aria-label="Remove photo"
                        className="absolute right-0.5 top-0.5 rounded-full bg-[#1C1917]/75 p-0.5 text-white cursor-pointer"
                      >
                        <X className="h-3 w-3" strokeWidth={1.6} />
                      </button>
                    </div>
                  ) : null}
                </div>
              </div>

              {/* Dish Type */}
              <div className="space-y-1.5">
                <span className="block text-[11px] font-semibold uppercase tracking-[0.09em] text-[#6B655D]">
                  Dish Type
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {DISH_TYPES.map((dt) => (
                    <button
                      key={dt}
                      type="button"
                      onClick={() => setDishType(dt)}
                      className={cn(
                        "min-h-9 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-all duration-150 active:scale-[0.98] cursor-pointer",
                        dishType === dt
                          ? "border-[#1C1917] bg-[#1C1917] text-white"
                          : "border-[#E6E0D4] bg-[#F7F5F0] text-[#6B655D]",
                      )}
                    >
                      {DISH_TYPE_LABELS[dt]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Status */}
              <div className="space-y-1.5">
                <span className="block text-[11px] font-semibold uppercase tracking-[0.09em] text-[#6B655D]">
                  Palette Status
                </span>
                <div className="grid grid-cols-4 gap-1.5">
                  {DISH_STATUSES.map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatus(st)}
                      className={cn(
                        "min-h-9 rounded-lg border px-2 py-1 text-xs font-semibold transition-all duration-150 active:scale-[0.98] cursor-pointer",
                        status === st
                          ? "border-[#1F4D3A] bg-[#EBF3EF] text-[#1F4D3A]"
                          : "border-[#E6E0D4] bg-[#F7F5F0] text-[#6B655D]",
                      )}
                    >
                      {DISH_STATUS_LABELS[st]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Effort Level */}
              <div className="space-y-1.5">
                <span className="block text-[11px] font-semibold uppercase tracking-[0.09em] text-[#6B655D]">
                  Effort Level (1 = Easy, 3 = Heavy)
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {[1, 2, 3].map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setEffortLevel(lvl)}
                      className={cn(
                        "min-h-10 rounded-xl border text-xs font-semibold tabular-nums transition-all duration-150 active:scale-[0.98] cursor-pointer",
                        effortLevel === lvl
                          ? "border-[#1C1917] bg-[#1C1917] text-white"
                          : "border-[#E6E0D4] bg-[#F7F5F0] text-[#6B655D]",
                      )}
                    >
                      Level {lvl}
                    </button>
                  ))}
                </div>
              </div>

              {/* T-12 Prep Cue */}
              <div className="space-y-1.5">
                <label
                  htmlFor="dish-prep-cue"
                  className="block text-[11px] font-semibold uppercase tracking-[0.09em] text-[#6B655D]"
                >
                  T-12 Night Prep Cue
                </label>
                <Textarea
                  id="dish-prep-cue"
                  value={t12PrepCue}
                  onChange={(e) => setT12PrepCue(e.target.value)}
                  placeholder="e.g., Boil 8kg potatoes & soak sabudana overnight"
                />
              </div>

              {/* Core Ingredients */}
              <div className="space-y-1.5">
                <label
                  htmlFor="dish-ingredient-input"
                  className="block text-[11px] font-semibold uppercase tracking-[0.09em] text-[#6B655D]"
                >
                  Core Ingredients
                </label>
                <div className="flex gap-2">
                  <Input
                    id="dish-ingredient-input"
                    value={ingredientDraft}
                    onChange={(e) => setIngredientDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addIngredientTag();
                      }
                    }}
                    placeholder="e.g., Sabudana, Peanuts"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={addIngredientTag}
                    aria-label="Add ingredient"
                  >
                    <Plus className="h-4 w-4" strokeWidth={1.6} />
                  </Button>
                </div>
                {ingredients.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {ingredients.map((item) => (
                      <span
                        key={item}
                        className="inline-flex items-center gap-1 rounded-full border border-[#E6E0D4] bg-[#F7F5F0] px-2.5 py-1 text-xs font-medium text-[#1C1917]"
                      >
                        <span>{item}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setIngredients((prev) =>
                              prev.filter((i) => i !== item),
                            )
                          }
                          aria-label={`Remove ${item}`}
                          className="text-[#9C958B] hover:text-[#1C1917] cursor-pointer"
                        >
                          <X className="h-3 w-3" strokeWidth={1.6} />
                        </button>
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>
      </form>
    </MobileDrawer>
  );
}
