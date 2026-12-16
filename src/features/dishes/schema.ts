import { z } from "zod";
import type { Database } from "@/lib/supabase/database.types";

export const MEAL_SLOTS = ["morning", "afternoon", "night"] as const;
export const MealSlotSchema = z.enum(MEAL_SLOTS);
export type MealSlot = z.infer<typeof MealSlotSchema>;

export const DIET_TYPES = ["pure_veg", "upvas", "non_veg"] as const;
export const DietTypeSchema = z.enum(DIET_TYPES);
export type DietType = z.infer<typeof DietTypeSchema>;

export const DISH_TYPES = [
  "nashta",
  "dry_bhaji",
  "gravy",
  "dal",
  "special",
  "addon",
] as const;
export const DishTypeSchema = z.enum(DISH_TYPES);
export type DishType = z.infer<typeof DishTypeSchema>;

export const DISH_STATUSES = ["core", "trial", "seasonal", "backup"] as const;
export const DishStatusSchema = z.enum(DISH_STATUSES);
export type DishStatus = z.infer<typeof DishStatusSchema>;

export const DishInputSchema = z.object({
  id: z.string().uuid().optional(),
  name_en: z
    .string()
    .trim()
    .min(1, "Dish name (English) is required")
    .max(80, "Dish name is too long"),
  name_local: z.string().trim().max(80).nullable().optional(),
  photo_url: z.string().trim().nullable().optional(),
  meal_slot: MealSlotSchema,
  dish_type: DishTypeSchema.default("dry_bhaji"),
  diet_type: DietTypeSchema,
  status: DishStatusSchema.default("core"),
  effort_level: z.number().int().min(1).max(3).default(2),
  t12_prep_cue: z.string().trim().max(300).nullable().optional(),
  core_ingredients: z.array(z.string().trim().min(1)).default([]),
  is_active: z.boolean().default(true),
});

export type DishInput = z.infer<typeof DishInputSchema>;
export type DishRow = Database["public"]["Tables"]["dishes"]["Row"];

export interface DishWithDisplay extends DishRow {
  signed_photo_url?: string | null;
}

export const MEAL_SLOT_LABELS: Record<MealSlot, string> = {
  morning: "Morning",
  afternoon: "Afternoon",
  night: "Night",
};

export const DIET_TYPE_LABELS: Record<DietType, string> = {
  pure_veg: "Pure Veg",
  upvas: "Upvas",
  non_veg: "Non-Veg",
};

export const DISH_TYPE_LABELS: Record<DishType, string> = {
  nashta: "Nashta",
  dry_bhaji: "Dry Bhaji",
  gravy: "Gravy",
  dal: "Dal",
  special: "Special",
  addon: "Addon",
};

export const DISH_STATUS_LABELS: Record<DishStatus, string> = {
  core: "Core",
  trial: "Trial",
  seasonal: "Seasonal",
  backup: "Backup",
};
