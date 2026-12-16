import { z } from "zod";
import type { Database } from "@/lib/supabase/database.types";

export const VENDOR_CATEGORIES = [
  "sabzi",
  "kirana",
  "dairy",
  "meat_118",
  "gas",
  "other",
] as const;
export const VendorCategorySchema = z.enum(VENDOR_CATEGORIES);
export type VendorCategory = z.infer<typeof VendorCategorySchema>;

export const VENDOR_CATEGORY_LABELS: Record<VendorCategory, string> = {
  sabzi: "Sabzi & Produce",
  kirana: "Kirana & Dry Staples",
  dairy: "Dairy & Milk",
  meat_118: "Meat & Eggs (Shop 118)",
  gas: "LPG & Fuel",
  other: "Other",
};

export const PlanBSwapInputSchema = z.object({
  menu_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  branch: z.enum(["SHOP_69", "SHOP_118"]),
  meal_slot: z.enum(["morning", "afternoon", "night"]),
  replaced_dish_id: z.string().uuid(),
  replacement_dish_id: z.string().uuid(),
  panchang_override: z.boolean().default(false),
});
export type PlanBSwapInput = z.infer<typeof PlanBSwapInputSchema>;

export const QuickVendorInputSchema = z
  .object({
    id: z.string().uuid().optional(),
    name: z.string().trim().min(1, "Vendor name is required").max(80),
    phone: z
      .string()
      .trim()
      .max(20)
      .nullable()
      .optional(),
    category: VendorCategorySchema,
    branch_scope: z.enum(["SHOP_69", "SHOP_118", "BOTH"]),
  })
  .superRefine((val, ctx) => {
    if (
      val.category === "meat_118" &&
      (val.branch_scope === "SHOP_69" || val.branch_scope === "BOTH")
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["branch_scope"],
        message: "Meat/Non-Veg vendors can only be assigned to Shop 118.",
      });
    }
  });
export type QuickVendorInput = z.infer<typeof QuickVendorInputSchema>;

export const IngredientBaselineInputSchema = z.object({
  ingredient_key: z.string().trim().min(1).max(80),
  display_name: z.string().trim().min(1).max(80),
  qty_per_run: z.number().positive("Quantity must be greater than 0").max(10000),
  unit: z.enum(["kg", "L", "pcs"]),
});
export type IngredientBaselineInput = z.infer<
  typeof IngredientBaselineInputSchema
>;

export type VendorRow = Database["public"]["Tables"]["vendors"]["Row"];
export type IngredientBaselineRow =
  Database["public"]["Tables"]["ingredient_baselines"]["Row"];
