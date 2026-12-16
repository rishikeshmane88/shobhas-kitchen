import { z } from "zod";
import type { Database } from "@/lib/supabase/database.types";

export const DAY_RATINGS = ["sold_out", "normal", "heavy_leftover"] as const;
export type DayRating = (typeof DAY_RATINGS)[number];

export const CONTEXT_CHIPS = [
  "Rain",
  "Festival",
  "Staff Short",
  "Taste",
] as const;
export type ContextChip = (typeof CONTEXT_CHIPS)[number];

export const DAY_RATING_LABELS: Record<DayRating, string> = {
  sold_out: "Sold Out",
  normal: "Normal",
  heavy_leftover: "Heavy Leftover",
};

export const UpsertDaySignalSchema = z.object({
  signal_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid signal date"),
  branch: z.enum(["SHOP_69", "SHOP_118"]),
  rating: z.enum(DAY_RATINGS),
  context_chips: z.array(z.enum(CONTEXT_CHIPS)).max(4).default([]),
});
export type UpsertDaySignalInput = z.infer<typeof UpsertDaySignalSchema>;

export const DishIdSchema = z.object({
  dish_id: z.string().uuid(),
});

export type DaySignalRow = Database["public"]["Tables"]["day_signals"]["Row"];
