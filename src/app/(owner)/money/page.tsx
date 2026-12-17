import { Suspense } from "react";
import { getIstTodayAndTomorrow } from "@/features/autopilot-playbook/engine";
import { parseUtcDateMs } from "@/features/calendar-panchang/engine";
import { attachSignedChitUrls } from "@/features/money-vendors/actions";
import { MoneyHubClient } from "@/features/money-vendors/components/MoneyHubClient";
import {
  calculateMonthlyRentCoverage,
  summarizeStapleStatus,
} from "@/features/weekly-audit-sheets/engine";
import { requireOwner } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";

async function MoneyLoader() {
  await requireOwner();
  const supabase = await createClient();
  const { today } = getIstTodayAndTomorrow();
  const currentYearMonth = today.slice(0, 7);
  const sinceDate = new Date(parseUtcDateMs(today) - 90 * 86_400_000)
    .toISOString()
    .slice(0, 10);

  const [
    custodyRes,
    vendorBalRes,
    txnsRes,
    transfersRes,
    auditsRes,
    partyOrdersRes,
    workersRes,
    udharBalRes,
  ] = await Promise.all([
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
    supabase
      .from("weekly_audits")
      .select(
        "week_start_date, branch, cash_total_paise, upi_total_paise, vendor_spend_paise, fixed_rent_share_paise, net_profit_paise, is_deleted",
      )
      .eq("is_deleted", false)
      .gte("week_start_date", `${currentYearMonth}-01`),
    supabase
      .from("party_orders")
      .select("id, total_amount_paise, advance_paid_paise, status")
      .eq("is_deleted", false)
      .in("status", ["inquiry", "confirmed"]),
    supabase
      .from("workers")
      .select("id")
      .eq("is_deleted", false)
      .eq("is_active", true),
    supabase
      .from("v_customer_udhar_balances")
      .select("customer_id, balance_due_paise"),
  ]);

  const txnsWithUrls = await attachSignedChitUrls(txnsRes.data ?? []);
  const rentCoverage = calculateMonthlyRentCoverage(
    auditsRes.data ?? [],
    currentYearMonth,
  );
  const stapleStatuses = summarizeStapleStatus(txnsWithUrls, today);

  const partyOrders = partyOrdersRes.data ?? [];
  const partyPendingPaise = partyOrders.reduce(
    (sum, o) =>
      sum + Math.max(0, o.total_amount_paise - o.advance_paid_paise),
    0,
  );

  const udharRows = udharBalRes.data ?? [];
  const customerUdharDuePaise = udharRows.reduce(
    (sum, r) => sum + Math.max(0, r.balance_due_paise ?? 0),
    0,
  );
  const customerUdharDueCount = udharRows.filter(
    (r) => (r.balance_due_paise ?? 0) > 0,
  ).length;

  return (
    <MoneyHubClient
      custodyBalances={custodyRes.data ?? []}
      vendorBalances={vendorBalRes.data ?? []}
      recentTransfers={transfersRes.data ?? []}
      recentTransactions={txnsWithUrls}
      rentCoverage={rentCoverage}
      stapleStatuses={stapleStatuses}
      opsSummary={{
        activePartyOrders: partyOrders.length,
        partyPendingPaise,
        activeWorkersCount: workersRes.data?.length ?? 0,
        customerUdharDuePaise,
        customerUdharDueCount,
      }}
    />
  );
}

export default function MoneyPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-3">
          <div className="h-20 animate-pulse rounded-2xl bg-[#F4EAD9]" />
          <div className="h-28 animate-pulse rounded-2xl bg-[#F4EAD9]" />
          <div className="h-48 animate-pulse rounded-2xl bg-[#F4EAD9]" />
        </div>
      }
    >
      <MoneyLoader />
    </Suspense>
  );
}
