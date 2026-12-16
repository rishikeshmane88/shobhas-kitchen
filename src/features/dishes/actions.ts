"use server";

import { revalidatePath } from "next/cache";
import { requireOwner } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import {
  DishInputSchema,
  type DishInput,
  type DishWithDisplay,
} from "@/features/dishes/schema";

export interface DishMutationResult {
  ok: boolean;
  dish?: DishWithDisplay;
  error?: string;
}

export async function attachSignedDishUrls(
  dishes: DishWithDisplay[],
): Promise<DishWithDisplay[]> {
  const paths = dishes
    .map((d) => d.photo_url)
    .filter(
      (p): p is string => Boolean(p && !p.startsWith("http")),
    );

  if (paths.length === 0) {
    return dishes.map((d) => ({
      ...d,
      signed_photo_url: d.photo_url?.startsWith("http") ? d.photo_url : null,
    }));
  }

  const supabase = await createClient();
  const { data } = await supabase.storage
    .from("dish-photos")
    .createSignedUrls(paths, 60 * 60);

  const urlMap = new Map<string, string>();
  for (const entry of data ?? []) {
    if (entry.path && entry.signedUrl) {
      urlMap.set(entry.path, entry.signedUrl);
    }
  }

  return dishes.map((d) => ({
    ...d,
    signed_photo_url: d.photo_url
      ? d.photo_url.startsWith("http")
        ? d.photo_url
        : (urlMap.get(d.photo_url) ?? null)
      : null,
  }));
}

export async function upsertDishAction(
  rawInput: DishInput,
): Promise<DishMutationResult> {
  await requireOwner();

  const parsed = DishInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid dish details",
    };
  }

  const input = parsed.data;
  const supabase = await createClient();

  const payload = {
    name_en: input.name_en,
    name_local: input.name_local?.trim() || null,
    photo_url: input.photo_url?.trim() || null,
    meal_slot: input.meal_slot,
    dish_type: input.dish_type,
    diet_type: input.diet_type,
    status: input.status,
    effort_level: input.effort_level,
    t12_prep_cue: input.t12_prep_cue?.trim() || null,
    core_ingredients: input.core_ingredients,
    is_active: input.is_active,
  };

  if (input.id) {
    const { data, error } = await supabase
      .from("dishes")
      .update(payload)
      .eq("id", input.id)
      .select()
      .single();

    if (error) {
      return { ok: false, error: error.message };
    }

    const [withUrl] = await attachSignedDishUrls([data]);
    revalidatePath("/menu");
    return { ok: true, dish: withUrl };
  }

  const { data, error } = await supabase
    .from("dishes")
    .insert(payload)
    .select()
    .single();

  if (error) {
    return { ok: false, error: error.message };
  }

  const [withUrl] = await attachSignedDishUrls([data]);
  revalidatePath("/menu");
  return { ok: true, dish: withUrl };
}

export async function archiveDishAction(
  dishId: string,
): Promise<{ ok: boolean; error?: string }> {
  await requireOwner();

  const supabase = await createClient();
  const { error } = await supabase
    .from("dishes")
    .update({ is_active: false })
    .eq("id", dishId);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/menu");
  return { ok: true };
}
