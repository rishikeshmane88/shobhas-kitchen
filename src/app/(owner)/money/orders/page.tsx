import { Suspense } from "react";
import { getIstTodayAndTomorrow } from "@/features/autopilot-playbook/engine";
import { PartyOrdersClient } from "@/features/party-orders/components/PartyOrdersClient";
import { requireOwner } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";

async function PartyOrdersLoader() {
  await requireOwner();
  const supabase = await createClient();
  const { today } = getIstTodayAndTomorrow();

  const { data } = await supabase
    .from("party_orders")
    .select("*")
    .eq("is_deleted", false)
    .order("event_date", { ascending: true })
    .limit(200);

  return <PartyOrdersClient todayIst={today} initialOrders={data ?? []} />;
}

export default function PartyOrdersPage() {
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
      <PartyOrdersLoader />
    </Suspense>
  );
}
