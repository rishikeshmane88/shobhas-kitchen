import { Suspense } from "react";
import { getIstTodayAndTomorrow } from "@/features/autopilot-playbook/engine";
import { CustomerUdharClient } from "@/features/customer-udhar/components/CustomerUdharClient";
import { requireOwner } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";

async function CustomerUdharLoader() {
  await requireOwner();
  const supabase = await createClient();
  const { today } = getIstTodayAndTomorrow();

  const [balancesRes, entriesRes] = await Promise.all([
    supabase
      .from("v_customer_udhar_balances")
      .select("*")
      .order("balance_due_paise", { ascending: false }),
    supabase
      .from("customer_udhar_entries")
      .select("*")
      .eq("is_deleted", false)
      .order("entry_date", { ascending: true })
      .order("created_at", { ascending: true })
      .limit(1000),
  ]);

  return (
    <CustomerUdharClient
      todayIst={today}
      initialBalances={balancesRes.data ?? []}
      initialEntries={entriesRes.data ?? []}
    />
  );
}

export default function CustomerUdharPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <div className="h-14 animate-pulse rounded-2xl bg-[#F4EAD9]" />
          <div className="h-24 animate-pulse rounded-2xl bg-[#F4EAD9]" />
          <div className="h-44 animate-pulse rounded-2xl bg-[#F4EAD9]" />
        </div>
      }
    >
      <CustomerUdharLoader />
    </Suspense>
  );
}
