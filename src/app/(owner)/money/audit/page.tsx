import { Suspense } from "react";
import { getIstTodayAndTomorrow } from "@/features/autopilot-playbook/engine";
import { parseUtcDateMs } from "@/features/calendar-panchang/engine";
import { WeeklyAuditClient } from "@/features/weekly-audit-sheets/components/WeeklyAuditClient";
import { isSheetsConfigured } from "@/lib/sheets/sync";
import { requireOwner } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";

async function WeeklyAuditLoader() {
  await requireOwner();
  const supabase = await createClient();
  const { today } = getIstTodayAndTomorrow();
  const sinceDate = new Date(parseUtcDateMs(today) - 65 * 86_400_000)
    .toISOString()
    .slice(0, 10);

  const [txnsRes, auditsRes] = await Promise.all([
    supabase
      .from("money_transactions")
      .select(
        "id, txn_date, branch, vendor_id, amount_paise, payment_mode, staple_tag, is_deleted",
      )
      .eq("is_deleted", false)
      .gte("txn_date", sinceDate)
      .order("txn_date", { ascending: false }),
    supabase
      .from("weekly_audits")
      .select("*")
      .eq("is_deleted", false)
      .order("week_start_date", { ascending: false })
      .limit(20),
  ]);

  return (
    <WeeklyAuditClient
      todayIst={today}
      transactions={txnsRes.data ?? []}
      savedAudits={auditsRes.data ?? []}
      sheetsConfigured={isSheetsConfigured()}
    />
  );
}

export default function WeeklyAuditPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-3">
          <div className="h-14 animate-pulse rounded-2xl bg-stone-200" />
          <div className="h-64 animate-pulse rounded-2xl bg-stone-200" />
        </div>
      }
    >
      <WeeklyAuditLoader />
    </Suspense>
  );
}
