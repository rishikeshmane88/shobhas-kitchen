"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireOwner } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import type {
  DateOverrideRow,
  MenuScope,
  MonthIntelRow,
  PanchangRow,
  TemplateSlotRow,
} from "@/features/calendar-panchang/engine";

const TemplateSlotInputSchema = z.object({
  day_number: z.number().int().min(1).max(30),
  branch_scope: z.enum(["shared_veg", "SHOP_69", "SHOP_118"]),
  meal_slot: z.enum(["morning", "afternoon", "night"]),
  dish_id: z.string().uuid(),
});

const DateOverrideInputSchema = z.object({
  menu_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  branch_scope: z.enum(["shared_veg", "SHOP_69", "SHOP_118"]),
  meal_slot: z.enum(["morning", "afternoon", "night"]),
  dish_id: z.string().uuid(),
  panchang_override: z.boolean().default(false),
});

export async function assignDishToTemplateAction(rawInput: {
  day_number: number;
  branch_scope: MenuScope;
  meal_slot: "morning" | "afternoon" | "night";
  dish_id: string;
}): Promise<{ ok: boolean; slot?: TemplateSlotRow; error?: string }> {
  await requireOwner();
  const parsed = TemplateSlotInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid template slot",
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("menu_template_slots")
    .upsert(parsed.data, {
      onConflict: "day_number,branch_scope,meal_slot,dish_id",
    })
    .select()
    .single();

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/menu");
  return { ok: true, slot: data };
}

export async function removeDishFromTemplateAction(
  slotId: string,
): Promise<{ ok: boolean; error?: string }> {
  await requireOwner();
  const supabase = await createClient();
  const { error } = await supabase
    .from("menu_template_slots")
    .delete()
    .eq("id", slotId);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/menu");
  return { ok: true };
}

export async function assignDishToDateAction(rawInput: {
  menu_date: string;
  branch_scope: MenuScope;
  meal_slot: "morning" | "afternoon" | "night";
  dish_id: string;
  panchang_override?: boolean;
}): Promise<{ ok: boolean; override?: DateOverrideRow; error?: string }> {
  await requireOwner();
  const parsed = DateOverrideInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid date override",
    };
  }

  const input = parsed.data;
  const supabase = await createClient();

  // Remove any prior 'remove' override for the same dish/slot/date
  await supabase
    .from("menu_date_overrides")
    .delete()
    .eq("menu_date", input.menu_date)
    .eq("branch_scope", input.branch_scope)
    .eq("meal_slot", input.meal_slot)
    .eq("dish_id", input.dish_id)
    .eq("action", "remove");

  const { data, error } = await supabase
    .from("menu_date_overrides")
    .upsert(
      {
        menu_date: input.menu_date,
        branch_scope: input.branch_scope,
        meal_slot: input.meal_slot,
        dish_id: input.dish_id,
        action: "add",
        panchang_override: input.panchang_override,
      },
      {
        onConflict: "menu_date,branch_scope,meal_slot,dish_id,action",
      },
    )
    .select()
    .single();

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/menu");
  return { ok: true, override: data };
}

export async function removeDishFromDateAction(params: {
  menu_date: string;
  branch_scope: MenuScope;
  meal_slot: "morning" | "afternoon" | "night";
  dish_id: string;
  overrideId?: string;
  isFromTemplate: boolean;
}): Promise<{
  ok: boolean;
  deletedOverrideId?: string;
  createdRemoveOverride?: DateOverrideRow;
  error?: string;
}> {
  await requireOwner();
  const supabase = await createClient();

  if (params.overrideId && !params.isFromTemplate) {
    const { error } = await supabase
      .from("menu_date_overrides")
      .delete()
      .eq("id", params.overrideId);

    if (error) {
      return { ok: false, error: error.message };
    }
    revalidatePath("/menu");
    return { ok: true, deletedOverrideId: params.overrideId };
  }

  const { data, error } = await supabase
    .from("menu_date_overrides")
    .upsert(
      {
        menu_date: params.menu_date,
        branch_scope: params.branch_scope,
        meal_slot: params.meal_slot,
        dish_id: params.dish_id,
        action: "remove",
        panchang_override: false,
      },
      {
        onConflict: "menu_date,branch_scope,meal_slot,dish_id,action",
      },
    )
    .select()
    .single();

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/menu");
  return { ok: true, createdRemoveOverride: data };
}

export async function togglePanchangOverrideAction(params: {
  menu_date: string;
  allowNonVeg: boolean;
  nonVegEntries: Array<{
    meal_slot: "morning" | "afternoon" | "night";
    dish_id: string;
    overrideId?: string;
  }>;
}): Promise<{ ok: boolean; updatedOverrides: DateOverrideRow[]; error?: string }> {
  await requireOwner();
  const supabase = await createClient();
  const updatedOverrides: DateOverrideRow[] = [];

  if (params.nonVegEntries.length === 0) {
    return { ok: true, updatedOverrides };
  }

  for (const entry of params.nonVegEntries) {
    const { data, error } = await supabase
      .from("menu_date_overrides")
      .upsert(
        {
          menu_date: params.menu_date,
          branch_scope: "SHOP_118",
          meal_slot: entry.meal_slot,
          dish_id: entry.dish_id,
          action: "add",
          panchang_override: params.allowNonVeg,
        },
        {
          onConflict: "menu_date,branch_scope,meal_slot,dish_id,action",
        },
      )
      .select()
      .single();

    if (error) {
      return { ok: false, updatedOverrides, error: error.message };
    }
    updatedOverrides.push(data);
  }

  revalidatePath("/menu");
  return { ok: true, updatedOverrides };
}

export async function fetchMonthDataAction(
  year: number,
  month: number,
): Promise<{
  overrides: DateOverrideRow[];
  panchang: PanchangRow[];
  insights: MonthIntelRow[];
}> {
  await requireOwner();
  const supabase = await createClient();

  const startDate = new Date(Date.UTC(year, month - 1, 1));
  const lookbackStart = new Date(startDate.getTime() - 15 * 86_400_000)
    .toISOString()
    .slice(0, 10);
  const endDate = new Date(Date.UTC(year, month, 0))
    .toISOString()
    .slice(0, 10);
  const monthStart = startDate.toISOString().slice(0, 10);

  const [overridesRes, panchangRes, insightsRes] = await Promise.all([
    supabase
      .from("menu_date_overrides")
      .select("*")
      .gte("menu_date", lookbackStart)
      .lte("menu_date", endDate),
    supabase
      .from("panchang_calendar")
      .select("*")
      .gte("panchang_date", monthStart)
      .lte("panchang_date", endDate)
      .order("panchang_date"),
    supabase
      .from("month_intel_insights")
      .select("*")
      .eq("month_number", month)
      .order("card_order"),
  ]);

  return {
    overrides: overridesRes.data ?? [],
    panchang: panchangRes.data ?? [],
    insights: insightsRes.data ?? [],
  };
}
