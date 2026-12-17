"use server";

import { revalidatePath } from "next/cache";
import {
  PARTY_ORDER_STATUSES,
  UpsertPartyOrderSchema,
  type PartyOrderRow,
  type PartyOrderStatus,
  type UpsertPartyOrderInput,
} from "@/features/party-orders/schema";
import { requireOwner } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";

export async function upsertPartyOrderAction(
  rawInput: UpsertPartyOrderInput,
): Promise<{ ok: boolean; order?: PartyOrderRow; error?: string }> {
  await requireOwner();
  const parsed = UpsertPartyOrderSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid party order input.",
    };
  }

  const input = parsed.data;
  const supabase = await createClient();

  const payload = {
    customer_name: input.customer_name,
    customer_phone: input.customer_phone?.trim() || null,
    branch: input.branch,
    is_non_veg: input.branch === "SHOP_69" ? false : input.is_non_veg,
    event_date: input.event_date,
    event_time: input.event_time?.trim() || null,
    guest_count: input.guest_count ?? null,
    items_summary: input.items_summary,
    total_amount_paise: input.total_amount_paise,
    advance_paid_paise: input.advance_paid_paise,
    status: input.status,
    note: input.note?.trim() || null,
  };

  if (input.id) {
    const { data, error } = await supabase
      .from("party_orders")
      .update(payload)
      .eq("id", input.id)
      .select("*")
      .single();

    if (error) return { ok: false, error: error.message };
    revalidatePath("/money/orders");
    revalidatePath("/money");
    revalidatePath("/command");
    return { ok: true, order: data };
  }

  const { data, error } = await supabase
    .from("party_orders")
    .insert(payload)
    .select("*")
    .single();

  if (error) return { ok: false, error: error.message };

  revalidatePath("/money/orders");
  revalidatePath("/money");
  revalidatePath("/command");
  return { ok: true, order: data };
}

export async function updatePartyOrderStatusAction(
  orderId: string,
  status: PartyOrderStatus,
): Promise<{ ok: boolean; order?: PartyOrderRow; error?: string }> {
  await requireOwner();
  if (!orderId || !PARTY_ORDER_STATUSES.includes(status)) {
    return { ok: false, error: "Invalid order status update." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("party_orders")
    .update({ status })
    .eq("id", orderId)
    .select("*")
    .single();

  if (error) return { ok: false, error: error.message };

  revalidatePath("/money/orders");
  revalidatePath("/money");
  revalidatePath("/command");
  return { ok: true, order: data };
}

export async function markPartyOrderBalancePaidAction(
  orderId: string,
): Promise<{ ok: boolean; order?: PartyOrderRow; error?: string }> {
  await requireOwner();
  if (!orderId) return { ok: false, error: "Missing order ID." };

  const supabase = await createClient();
  const { data: existing, error: fetchErr } = await supabase
    .from("party_orders")
    .select("total_amount_paise")
    .eq("id", orderId)
    .single();

  if (fetchErr || !existing) {
    return { ok: false, error: fetchErr?.message ?? "Order not found." };
  }

  const { data, error } = await supabase
    .from("party_orders")
    .update({
      advance_paid_paise: existing.total_amount_paise,
      status: "completed",
    })
    .eq("id", orderId)
    .select("*")
    .single();

  if (error) return { ok: false, error: error.message };

  revalidatePath("/money/orders");
  revalidatePath("/money");
  revalidatePath("/command");
  return { ok: true, order: data };
}

export async function softDeletePartyOrderAction(
  orderId: string,
): Promise<{ ok: boolean; error?: string }> {
  await requireOwner();
  if (!orderId) return { ok: false, error: "Missing order ID." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("party_orders")
    .update({ is_deleted: true, deleted_at: new Date().toISOString() })
    .eq("id", orderId);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/money/orders");
  revalidatePath("/money");
  revalidatePath("/command");
  return { ok: true };
}

export async function restorePartyOrderAction(
  orderId: string,
): Promise<{ ok: boolean; error?: string }> {
  await requireOwner();
  if (!orderId) return { ok: false, error: "Missing order ID." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("party_orders")
    .update({ is_deleted: false, deleted_at: null })
    .eq("id", orderId);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/money/orders");
  revalidatePath("/money");
  revalidatePath("/command");
  return { ok: true };
}
