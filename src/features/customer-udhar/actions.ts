"use server";

import { revalidatePath } from "next/cache";
import {
  AddCustomerUdharEntrySchema,
  UpsertUdharCustomerSchema,
  type AddCustomerUdharEntryInput,
  type CustomerUdharEntryRow,
  type UdharCustomerRow,
  type UpsertUdharCustomerInput,
} from "@/features/customer-udhar/schema";
import { requireOwner } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";

export async function upsertUdharCustomerAction(
  rawInput: UpsertUdharCustomerInput,
): Promise<{ ok: boolean; customer?: UdharCustomerRow; error?: string }> {
  await requireOwner();
  const parsed = UpsertUdharCustomerSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid customer details.",
    };
  }

  const input = parsed.data;
  const supabase = await createClient();
  const payload = {
    name: input.name,
    phone: input.phone?.trim() || null,
    branch: input.branch,
    note: input.note?.trim() || null,
  };

  if (input.id) {
    const { data, error } = await supabase
      .from("udhar_customers")
      .update(payload)
      .eq("id", input.id)
      .select("*")
      .single();

    if (error) return { ok: false, error: error.message };
    revalidatePath("/money/udhar");
    revalidatePath("/money");
    return { ok: true, customer: data };
  }

  const { data, error } = await supabase
    .from("udhar_customers")
    .insert(payload)
    .select("*")
    .single();

  if (error) return { ok: false, error: error.message };
  revalidatePath("/money/udhar");
  revalidatePath("/money");
  return { ok: true, customer: data };
}

export async function addCustomerUdharEntryAction(
  rawInput: AddCustomerUdharEntryInput,
): Promise<{ ok: boolean; entry?: CustomerUdharEntryRow; error?: string }> {
  await requireOwner();
  const parsed = AddCustomerUdharEntrySchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid khata entry.",
    };
  }

  const input = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("customer_udhar_entries")
    .insert({
      customer_id: input.customer_id,
      entry_date: input.entry_date,
      entry_type: input.entry_type,
      amount_paise: input.amount_paise,
      payment_mode:
        input.entry_type === "PAYMENT" ? (input.payment_mode ?? "CASH") : null,
      note: input.note?.trim() || null,
    })
    .select("*")
    .single();

  if (error) return { ok: false, error: error.message };
  revalidatePath("/money/udhar");
  revalidatePath("/money");
  return { ok: true, entry: data };
}

export async function softDeleteCustomerUdharEntryAction(
  entryId: string,
): Promise<{ ok: boolean; error?: string }> {
  await requireOwner();
  if (!entryId) return { ok: false, error: "Missing entry ID." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("customer_udhar_entries")
    .update({ is_deleted: true, deleted_at: new Date().toISOString() })
    .eq("id", entryId);

  if (error) return { ok: false, error: error.message };
  revalidatePath("/money/udhar");
  revalidatePath("/money");
  return { ok: true };
}

export async function restoreCustomerUdharEntryAction(
  entryId: string,
): Promise<{ ok: boolean; error?: string }> {
  await requireOwner();
  if (!entryId) return { ok: false, error: "Missing entry ID." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("customer_udhar_entries")
    .update({ is_deleted: false, deleted_at: null })
    .eq("id", entryId);

  if (error) return { ok: false, error: error.message };
  revalidatePath("/money/udhar");
  revalidatePath("/money");
  return { ok: true };
}
