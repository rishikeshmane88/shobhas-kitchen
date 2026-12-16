"use server";

import { revalidatePath } from "next/cache";
import { requireOwner } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import {
  CreateCashTransferSchema,
  CreateMoneyTxnSchema,
  HOLDER_KEYS,
  isVendorAllowedForBranch,
  mapBranchUiToDb,
  SoftDeleteSchema,
  type CashTransferRow,
  type CreateCashTransferInput,
  type CreateMoneyTxnInput,
  type MoneyTxnRow,
  type MoneyTxnWithDisplay,
} from "@/features/money-vendors/schema";

export async function attachSignedChitUrls(
  txns: MoneyTxnRow[],
): Promise<MoneyTxnWithDisplay[]> {
  const paths = txns
    .map((t) => t.chit_photo_url)
    .filter((p): p is string => Boolean(p && !p.startsWith("http")));

  if (paths.length === 0) {
    return txns.map((t) => ({
      ...t,
      signed_chit_url: t.chit_photo_url?.startsWith("http")
        ? t.chit_photo_url
        : null,
    }));
  }

  const supabase = await createClient();
  const { data } = await supabase.storage
    .from("vendor-chits")
    .createSignedUrls(paths, 60 * 60);

  const urlMap = new Map<string, string>();
  for (const entry of data ?? []) {
    if (entry.path && entry.signedUrl) {
      urlMap.set(entry.path, entry.signedUrl);
    }
  }

  return txns.map((t) => ({
    ...t,
    signed_chit_url: t.chit_photo_url
      ? t.chit_photo_url.startsWith("http")
        ? t.chit_photo_url
        : (urlMap.get(t.chit_photo_url) ?? null)
      : null,
  }));
}

export async function logMoneyTransactionAction(
  rawInput: CreateMoneyTxnInput,
): Promise<{
  ok: boolean;
  transaction?: MoneyTxnRow;
  outstandingPaise?: number;
  error?: string;
}> {
  await requireOwner();
  const parsed = CreateMoneyTxnSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid transaction input.",
    };
  }

  const input = parsed.data;
  const dbBranch = mapBranchUiToDb(input.branch_ui);
  const supabase = await createClient();

  if (input.vendor_id) {
    const { data: vendor, error: vErr } = await supabase
      .from("vendors")
      .select("*")
      .eq("id", input.vendor_id)
      .eq("is_deleted", false)
      .maybeSingle();

    if (vErr || !vendor) {
      return { ok: false, error: "Selected vendor not found." };
    }

    if (!isVendorAllowedForBranch(vendor, input.branch_ui)) {
      return {
        ok: false,
        error:
          "Pure Veg Violation: Meat / Non-Veg vendors can only be logged for Shop 118.",
      };
    }
  }

  const settlementVia =
    input.payment_mode === "UDHARI_SETTLEMENT"
      ? (input.settlement_via ?? "CASH")
      : null;

  const { data, error } = await supabase
    .from("money_transactions")
    .insert({
      txn_date: input.txn_date,
      branch: dbBranch,
      vendor_id: input.vendor_id ?? null,
      amount_paise: input.amount_paise,
      payment_mode: input.payment_mode,
      settlement_via: settlementVia,
      staple_tag: input.staple_tag ?? null,
      chit_photo_url: input.chit_photo_url?.trim() || null,
      note: input.note?.trim() || null,
    })
    .select()
    .single();

  if (error) {
    return { ok: false, error: error.message };
  }

  let outstandingPaise = 0;
  if (input.vendor_id) {
    const { data: balRow } = await supabase
      .from("v_vendor_udhari_balances")
      .select("outstanding_paise")
      .eq("vendor_id", input.vendor_id)
      .maybeSingle();
    outstandingPaise = balRow?.outstanding_paise ?? 0;
  }

  revalidatePath("/money");
  revalidatePath("/money/audit");
  revalidatePath("/command");

  return { ok: true, transaction: data, outstandingPaise };
}

export async function softDeleteMoneyTransactionAction(
  id: string,
): Promise<{ ok: boolean; error?: string }> {
  await requireOwner();
  const parsed = SoftDeleteSchema.safeParse({ id });
  if (!parsed.success) return { ok: false, error: "Invalid transaction id." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("money_transactions")
    .update({ is_deleted: true, deleted_at: new Date().toISOString() })
    .eq("id", parsed.data.id);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/money");
  revalidatePath("/money/audit");
  revalidatePath("/command");
  return { ok: true };
}

export async function restoreMoneyTransactionAction(
  id: string,
): Promise<{ ok: boolean; error?: string }> {
  await requireOwner();
  const parsed = SoftDeleteSchema.safeParse({ id });
  if (!parsed.success) return { ok: false, error: "Invalid transaction id." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("money_transactions")
    .update({ is_deleted: false, deleted_at: null })
    .eq("id", parsed.data.id);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/money");
  revalidatePath("/money/audit");
  revalidatePath("/command");
  return { ok: true };
}

export async function logCashTransferAction(
  rawInput: CreateCashTransferInput,
): Promise<{ ok: boolean; transfer?: CashTransferRow; error?: string }> {
  await requireOwner();
  const parsed = CreateCashTransferSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid cash handoff input.",
    };
  }

  const input = parsed.data;
  const supabase = await createClient();

  const { data: owners } = await supabase
    .from("allowed_owners")
    .select("email");
  const validHolders = new Set<string>([
    HOLDER_KEYS.SHOP_69_COUNTER,
    HOLDER_KEYS.SHOP_118_COUNTER,
    HOLDER_KEYS.BANK_DEPOSIT,
    ...(owners ?? []).map((o) => o.email),
  ]);

  if (
    !validHolders.has(input.from_holder) ||
    !validHolders.has(input.to_holder)
  ) {
    return {
      ok: false,
      error: "Cash handoff holders must be valid shop counters or family owners.",
    };
  }

  const { data, error } = await supabase
    .from("cash_custody_transfers")
    .insert({
      transfer_date: input.transfer_date,
      from_holder: input.from_holder,
      to_holder: input.to_holder,
      amount_paise: input.amount_paise,
      note: input.note?.trim() || null,
    })
    .select()
    .single();

  if (error) return { ok: false, error: error.message };

  revalidatePath("/money");
  return { ok: true, transfer: data };
}

export async function softDeleteCashTransferAction(
  id: string,
): Promise<{ ok: boolean; error?: string }> {
  await requireOwner();
  const parsed = SoftDeleteSchema.safeParse({ id });
  if (!parsed.success) return { ok: false, error: "Invalid transfer id." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("cash_custody_transfers")
    .update({ is_deleted: true, deleted_at: new Date().toISOString() })
    .eq("id", parsed.data.id);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/money");
  return { ok: true };
}

export async function restoreCashTransferAction(
  id: string,
): Promise<{ ok: boolean; error?: string }> {
  await requireOwner();
  const parsed = SoftDeleteSchema.safeParse({ id });
  if (!parsed.success) return { ok: false, error: "Invalid transfer id." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("cash_custody_transfers")
    .update({ is_deleted: false, deleted_at: null })
    .eq("id", parsed.data.id);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/money");
  return { ok: true };
}

export async function softDeleteVendorAction(
  id: string,
): Promise<{ ok: boolean; error?: string }> {
  await requireOwner();
  const parsed = SoftDeleteSchema.safeParse({ id });
  if (!parsed.success) return { ok: false, error: "Invalid vendor id." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("vendors")
    .update({ is_deleted: true, deleted_at: new Date().toISOString() })
    .eq("id", parsed.data.id);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/money");
  revalidatePath("/command");
  return { ok: true };
}
