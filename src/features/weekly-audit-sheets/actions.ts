"use server";

import { revalidatePath } from "next/cache";
import { parseUtcDateMs } from "@/features/calendar-panchang/engine";
import { calculateWeeklyBranchAudit } from "@/features/weekly-audit-sheets/engine";
import {
  SaveWeeklyAuditSchema,
  WeekKeySchema,
  type SaveWeeklyAuditInput,
  type WeeklyAuditRow,
} from "@/features/weekly-audit-sheets/schema";
import { syncToGoogleSheets, type SheetsSyncResult } from "@/lib/sheets/sync";
import { requireOwner } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";

const MS_PER_DAY = 86_400_000;

export async function saveWeeklyAuditAction(
  rawInput: SaveWeeklyAuditInput,
): Promise<{
  ok: boolean;
  audits?: WeeklyAuditRow[];
  sync?: SheetsSyncResult;
  error?: string;
}> {
  await requireOwner();
  const parsed = SaveWeeklyAuditSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid weekly audit input.",
    };
  }

  const input = parsed.data;
  const weekEnd = new Date(parseUtcDateMs(input.week_start) + 6 * MS_PER_DAY)
    .toISOString()
    .slice(0, 10);

  const supabase = await createClient();

  const { data: weekTxns, error: txnErr } = await supabase
    .from("money_transactions")
    .select(
      "id, txn_date, branch, vendor_id, amount_paise, payment_mode, staple_tag, is_deleted",
    )
    .eq("is_deleted", false)
    .gte("txn_date", input.week_start)
    .lte("txn_date", weekEnd);

  if (txnErr) {
    return { ok: false, error: txnErr.message };
  }

  const computed = calculateWeeklyBranchAudit({
    cashPaise: {
      SHOP_69: input.shop69CashPaise,
      SHOP_118: input.shop118CashPaise,
    },
    upiPaise: {
      SHOP_69: input.shop69UpiPaise,
      SHOP_118: input.shop118UpiPaise,
    },
    transactions: weekTxns ?? [],
    weekStart: input.week_start,
  });

  const rowsToUpsert = [
    {
      week_start_date: input.week_start,
      branch: "SHOP_69" as const,
      cash_total_paise: computed.SHOP_69.cashPaise,
      upi_total_paise: computed.SHOP_69.upiPaise,
      vendor_spend_paise: computed.SHOP_69.vendorSpendPaise,
      fixed_rent_share_paise: computed.SHOP_69.fixedRentSharePaise,
      net_profit_paise: computed.SHOP_69.netProfitPaise,
      is_deleted: false,
      deleted_at: null,
    },
    {
      week_start_date: input.week_start,
      branch: "SHOP_118" as const,
      cash_total_paise: computed.SHOP_118.cashPaise,
      upi_total_paise: computed.SHOP_118.upiPaise,
      vendor_spend_paise: computed.SHOP_118.vendorSpendPaise,
      fixed_rent_share_paise: computed.SHOP_118.fixedRentSharePaise,
      net_profit_paise: computed.SHOP_118.netProfitPaise,
      is_deleted: false,
      deleted_at: null,
    },
  ];

  const { data: savedAudits, error: upsertErr } = await supabase
    .from("weekly_audits")
    .upsert(rowsToUpsert, { onConflict: "week_start_date,branch" })
    .select();

  if (upsertErr || !savedAudits) {
    return { ok: false, error: upsertErr?.message ?? "Failed to save audit." };
  }

  const { data: vendorBalances } = await supabase
    .from("v_vendor_udhari_balances")
    .select("*");

  const sync = await syncToGoogleSheets({
    audits: savedAudits,
    vendorBalances: vendorBalances ?? [],
  });

  let finalAudits = savedAudits;
  if (sync.ok) {
    const syncedAt = new Date().toISOString();
    const { data: stamped } = await supabase
      .from("weekly_audits")
      .update({ sheets_synced_at: syncedAt })
      .in(
        "id",
        savedAudits.map((a) => a.id),
      )
      .select();
    if (stamped) finalAudits = stamped;
  }

  revalidatePath("/money");
  revalidatePath("/money/audit");
  revalidatePath("/signals");
  return { ok: true, audits: finalAudits, sync };
}

export async function resyncWeeklyAuditAction(weekStart: string): Promise<{
  ok: boolean;
  sync?: SheetsSyncResult;
  error?: string;
}> {
  await requireOwner();
  const parsed = WeekKeySchema.safeParse({ week_start: weekStart });
  if (!parsed.success) return { ok: false, error: "Invalid week date." };

  const supabase = await createClient();
  const [auditsRes, vendorRes] = await Promise.all([
    supabase
      .from("weekly_audits")
      .select("*")
      .eq("week_start_date", parsed.data.week_start)
      .eq("is_deleted", false),
    supabase.from("v_vendor_udhari_balances").select("*"),
  ]);

  const audits = auditsRes.data ?? [];
  if (audits.length === 0) {
    return { ok: false, error: "No saved audit found for this week." };
  }

  const sync = await syncToGoogleSheets({
    audits,
    vendorBalances: vendorRes.data ?? [],
  });

  if (sync.ok) {
    await supabase
      .from("weekly_audits")
      .update({ sheets_synced_at: new Date().toISOString() })
      .in(
        "id",
        audits.map((a) => a.id),
      );
  }

  revalidatePath("/money/audit");
  return { ok: true, sync };
}

export async function softDeleteWeeklyAuditAction(
  weekStart: string,
): Promise<{ ok: boolean; error?: string }> {
  await requireOwner();
  const parsed = WeekKeySchema.safeParse({ week_start: weekStart });
  if (!parsed.success) return { ok: false, error: "Invalid week date." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("weekly_audits")
    .update({ is_deleted: true, deleted_at: new Date().toISOString() })
    .eq("week_start_date", parsed.data.week_start);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/money/audit");
  revalidatePath("/signals");
  return { ok: true };
}

export async function restoreWeeklyAuditAction(
  weekStart: string,
): Promise<{ ok: boolean; error?: string }> {
  await requireOwner();
  const parsed = WeekKeySchema.safeParse({ week_start: weekStart });
  if (!parsed.success) return { ok: false, error: "Invalid week date." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("weekly_audits")
    .update({ is_deleted: false, deleted_at: null })
    .eq("week_start_date", parsed.data.week_start);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/money/audit");
  revalidatePath("/signals");
  return { ok: true };
}
