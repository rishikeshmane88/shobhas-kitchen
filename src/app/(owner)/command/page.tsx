import { Suspense } from "react";
import { CommandDashboardClient } from "@/features/autopilot-playbook/components/CommandDashboardClient";
import { getIstTodayAndTomorrow } from "@/features/autopilot-playbook/engine";
import { parseUtcDateMs } from "@/features/calendar-panchang/engine";
import { attachSignedDishUrls } from "@/features/dishes/actions";
import { detectPurchaseLeaks } from "@/features/weekly-audit-sheets/engine";
import { requireOwner } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";

async function CommandLoader() {
  await requireOwner();
  const supabase = await createClient();
  const { today, tomorrow } = getIstTodayAndTomorrow();
  const ninetyDaysAgo = new Date(parseUtcDateMs(today) - 90 * 86_400_000)
    .toISOString()
    .slice(0, 10);
  const threeDaysAhead = new Date(parseUtcDateMs(today) + 3 * 86_400_000)
    .toISOString()
    .slice(0, 10);

  const [
    dishesRes,
    templateRes,
    overridesRes,
    panchangRes,
    vendorsRes,
    txnsRes,
    signalsRes,
    partyOrdersRes,
  ] = await Promise.all([
    supabase
      .from("dishes")
      .select("*")
      .eq("is_active", true)
      .order("name_en"),
    supabase.from("menu_template_slots").select("*").order("sort_order"),
    supabase
      .from("menu_date_overrides")
      .select("*")
      .in("menu_date", [today, tomorrow])
      .order("created_at", { ascending: true }),
    supabase
      .from("panchang_calendar")
      .select("*")
      .in("panchang_date", [today, tomorrow]),
    supabase
      .from("vendors")
      .select("*")
      .eq("is_deleted", false)
      .order("name"),
    supabase
      .from("money_transactions")
      .select(
        "id, txn_date, branch, vendor_id, amount_paise, payment_mode, staple_tag, is_deleted",
      )
      .eq("is_deleted", false)
      .gte("txn_date", ninetyDaysAgo),
    supabase.from("day_signals").select("*").eq("signal_date", today),
    supabase
      .from("party_orders")
      .select("*")
      .eq("is_deleted", false)
      .in("status", ["inquiry", "confirmed"])
      .gte("event_date", today)
      .lte("event_date", threeDaysAhead)
      .order("event_date", { ascending: true }),
  ]);

  const dishesWithUrls = await attachSignedDishUrls(dishesRes.data ?? []);
  const vendors = vendorsRes.data ?? [];
  const vendorsById = new Map(vendors.map((v) => [v.id, { name: v.name }]));
  const leakAlerts = detectPurchaseLeaks(txnsRes.data ?? [], {
    asOf: today,
    vendorsById,
  });

  return (
    <CommandDashboardClient
      todayDate={today}
      tomorrowDate={tomorrow}
      dishes={dishesWithUrls}
      templateSlots={templateRes.data ?? []}
      initialOverrides={overridesRes.data ?? []}
      panchangList={panchangRes.data ?? []}
      initialVendors={vendors}
      leakAlerts={leakAlerts}
      todaySignals={signalsRes.data ?? []}
      upcomingPartyOrders={partyOrdersRes.data ?? []}
    />
  );
}

export default function CommandPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-3">
          <div className="h-20 animate-pulse rounded-2xl bg-[#F4EAD9]" />
          <div className="h-56 animate-pulse rounded-2xl bg-[#F4EAD9]" />
          <div className="h-56 animate-pulse rounded-2xl bg-[#F4EAD9]" />
        </div>
      }
    >
      <CommandLoader />
    </Suspense>
  );
}
