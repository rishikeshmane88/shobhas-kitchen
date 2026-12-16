"use server";

import { revalidatePath } from "next/cache";
import { requireOwner } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import type { DateOverrideRow } from "@/features/calendar-panchang/engine";
import { normalizeIngredientKey } from "@/features/autopilot-playbook/engine";
import {
  IngredientBaselineInputSchema,
  PlanBSwapInputSchema,
  QuickVendorInputSchema,
  type IngredientBaselineInput,
  type IngredientBaselineRow,
  type PlanBSwapInput,
  type QuickVendorInput,
  type VendorRow,
} from "@/features/autopilot-playbook/schema";

export async function swapDishPlanBAction(
  rawInput: PlanBSwapInput,
): Promise<{
  ok: boolean;
  override?: DateOverrideRow;
  replacedOverrideId?: string;
  error?: string;
}> {
  await requireOwner();
  const parsed = PlanBSwapInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid Plan B swap input",
    };
  }

  const input = parsed.data;
  const supabase = await createClient();

  const { data: replacementDish, error: dishErr } = await supabase
    .from("dishes")
    .select("*")
    .eq("id", input.replacement_dish_id)
    .maybeSingle();

  if (dishErr || !replacementDish || !replacementDish.is_active) {
    return { ok: false, error: "Replacement backup dish not found." };
  }

  if (replacementDish.status !== "backup") {
    return {
      ok: false,
      error: "Only dishes tagged with status 'backup' can be used for Plan B.",
    };
  }

  if (input.branch === "SHOP_69" && replacementDish.diet_type === "non_veg") {
    return {
      ok: false,
      error: "Pure Veg Violation: Shop 69 cannot accept non_veg backup dishes.",
    };
  }

  // Check if the dish being swapped out was itself placed by a date override
  const { data: priorOverride } = await supabase
    .from("menu_date_overrides")
    .select("*")
    .eq("menu_date", input.menu_date)
    .eq("branch_scope", input.branch)
    .eq("meal_slot", input.meal_slot)
    .eq("dish_id", input.replaced_dish_id)
    .in("action", ["add", "replace"])
    .maybeSingle();

  if (priorOverride) {
    const { data: updated, error: updateErr } = await supabase
      .from("menu_date_overrides")
      .update({
        dish_id: input.replacement_dish_id,
        override_reason: "plan_b",
        panchang_override:
          replacementDish.diet_type === "non_veg"
            ? input.panchang_override
            : priorOverride.panchang_override,
      })
      .eq("id", priorOverride.id)
      .select()
      .single();

    if (updateErr) {
      return { ok: false, error: updateErr.message };
    }
    revalidatePath("/command");
    revalidatePath("/menu");
    return {
      ok: true,
      override: updated,
      replacedOverrideId: priorOverride.id,
    };
  }

  const { data, error } = await supabase
    .from("menu_date_overrides")
    .upsert(
      {
        menu_date: input.menu_date,
        branch_scope: input.branch,
        meal_slot: input.meal_slot,
        dish_id: input.replacement_dish_id,
        action: "replace",
        replaced_dish_id: input.replaced_dish_id,
        override_reason: "plan_b",
        panchang_override:
          replacementDish.diet_type === "non_veg"
            ? input.panchang_override
            : false,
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

  revalidatePath("/command");
  revalidatePath("/menu");
  return { ok: true, override: data };
}

export async function upsertQuickVendorAction(
  rawInput: QuickVendorInput,
): Promise<{ ok: boolean; vendor?: VendorRow; error?: string }> {
  await requireOwner();
  const parsed = QuickVendorInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid vendor details",
    };
  }

  const input = parsed.data;
  const isNonVeg = input.category === "meat_118";
  const branchScope = isNonVeg ? "SHOP_118" : input.branch_scope;
  const supabase = await createClient();

  const payload = {
    name: input.name,
    phone: input.phone?.trim() || null,
    category: input.category,
    branch_scope: branchScope,
    is_non_veg: isNonVeg,
  };

  if (input.id) {
    const { data, error } = await supabase
      .from("vendors")
      .update(payload)
      .eq("id", input.id)
      .select()
      .single();

    if (error) return { ok: false, error: error.message };
    revalidatePath("/command");
    return { ok: true, vendor: data };
  }

  const { data, error } = await supabase
    .from("vendors")
    .insert(payload)
    .select()
    .single();

  if (error) return { ok: false, error: error.message };
  revalidatePath("/command");
  return { ok: true, vendor: data };
}

export async function saveIngredientBaselineAction(
  rawInput: IngredientBaselineInput,
): Promise<{
  ok: boolean;
  baseline?: IngredientBaselineRow;
  error?: string;
}> {
  await requireOwner();
  const parsed = IngredientBaselineInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid baseline quantity",
    };
  }

  const input = parsed.data;
  const key = normalizeIngredientKey(input.ingredient_key);
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("ingredient_baselines")
    .upsert(
      {
        ingredient_key: key,
        display_name: input.display_name.trim(),
        qty_per_run: input.qty_per_run,
        unit: input.unit,
      },
      { onConflict: "ingredient_key" },
    )
    .select()
    .single();

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/signals");
  return { ok: true, baseline: data };
}
