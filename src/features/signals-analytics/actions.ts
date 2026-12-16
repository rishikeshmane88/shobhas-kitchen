"use server";

import { revalidatePath } from "next/cache";
import {
  DishIdSchema,
  UpsertDaySignalSchema,
  type DaySignalRow,
  type UpsertDaySignalInput,
} from "@/features/signals-analytics/schema";
import { requireOwner } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";

export async function upsertDaySignalAction(
  rawInput: UpsertDaySignalInput,
): Promise<{ ok: boolean; signal?: DaySignalRow; error?: string }> {
  await requireOwner();
  const parsed = UpsertDaySignalSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid day signal input.",
    };
  }

  const input = parsed.data;
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("day_signals")
    .upsert(
      {
        signal_date: input.signal_date,
        branch: input.branch,
        rating: input.rating,
        context_chips: input.context_chips,
      },
      { onConflict: "signal_date,branch" },
    )
    .select()
    .single();

  if (error) return { ok: false, error: error.message };

  revalidatePath("/command");
  revalidatePath("/signals");
  return { ok: true, signal: data };
}

export async function promoteTrialDishAction(
  dishId: string,
): Promise<{ ok: boolean; error?: string }> {
  await requireOwner();
  const parsed = DishIdSchema.safeParse({ dish_id: dishId });
  if (!parsed.success) return { ok: false, error: "Invalid dish id." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("dishes")
    .update({ status: "core" })
    .eq("id", parsed.data.dish_id)
    .eq("status", "trial");

  if (error) return { ok: false, error: error.message };

  revalidatePath("/signals");
  revalidatePath("/menu");
  revalidatePath("/command");
  return { ok: true };
}

export async function retireTrialDishAction(
  dishId: string,
): Promise<{ ok: boolean; error?: string }> {
  await requireOwner();
  const parsed = DishIdSchema.safeParse({ dish_id: dishId });
  if (!parsed.success) return { ok: false, error: "Invalid dish id." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("dishes")
    .update({ is_active: false })
    .eq("id", parsed.data.dish_id)
    .eq("status", "trial");

  if (error) return { ok: false, error: error.message };

  revalidatePath("/signals");
  revalidatePath("/menu");
  revalidatePath("/command");
  return { ok: true };
}
