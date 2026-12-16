import { Suspense } from "react";
import { getIstTodayAndTomorrow } from "@/features/autopilot-playbook/engine";
import { parseUtcDateMs } from "@/features/calendar-panchang/engine";
import { attachSignedChitUrls } from "@/features/money-vendors/actions";
import { MoneyHubClient } from "@/features/money-vendors/components/MoneyHubClient";
import { requireOwner } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";

async function MoneyLoader() {
  await requireOwner();
  const supabase = await createClient();
  const { today } = getIstTodayAndTomorrow();
  const sinceDate = new Date(parseUtcDateMs(today) - 90 * 86_400_000)
    .toISOString()
    .slice(0, 10);

  const [custodyRes, vendorBalRes, txnsRes, transfersRes] = await Promise.all([
    supabase
      .from("v_family_cash_custody")
      .select("*")
      .order("sort_order", { ascending: true }),
    supabase
      .from("v_vendor_udhari_balances")
      .select("*")
      .order("outstanding_paise", { ascending: false }),
    supabase
      .from("money_transactions")
      .select("*")
      .eq("is_deleted", false)
      .gte("txn_date", sinceDate)
      .order("txn_date", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(200),
    supabase
      .from("cash_custody_transfers")
      .select("*")
      .eq("is_deleted", false)
      .order("transfer_date", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(8),
  ]);

  const txnsWithUrls = await attachSignedChitUrls(txnsRes.data ?? []);

  return (
    <MoneyHubClient
      custodyBalances={custodyRes.data ?? []}
      vendorBalances={vendorBalRes.data ?? []}
      recentTransfers={transfersRes.data ?? []}
      recentTransactions={txnsWithUrls}
    />
  );
}

export default function MoneyPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-3">
          <div className="h-20 animate-pulse rounded-2xl bg-stone-200" />
          <div className="h-28 animate-pulse rounded-2xl bg-stone-200" />
          <div className="h-48 animate-pulse rounded-2xl bg-stone-200" />
        </div>
      }
    >
      <MoneyLoader />
    </Suspense>
  );
}
