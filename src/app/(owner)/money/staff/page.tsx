import { Suspense } from "react";
import { getIstTodayAndTomorrow } from "@/features/autopilot-playbook/engine";
import { parseUtcDateMs } from "@/features/calendar-panchang/engine";
import { StaffPayrollClient } from "@/features/staff-payroll/components/StaffPayrollClient";
import { requireOwner } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";

async function StaffPayrollLoader() {
  await requireOwner();
  const supabase = await createClient();
  const { today } = getIstTodayAndTomorrow();
  const yearMonth = today.slice(0, 7);
  const ninetyDaysAgo = new Date(parseUtcDateMs(today) - 90 * 86_400_000)
    .toISOString()
    .slice(0, 10);

  const [workersRes, attendanceRes, advancesRes] = await Promise.all([
    supabase
      .from("workers")
      .select("*")
      .eq("is_deleted", false)
      .eq("is_active", true)
      .order("name"),
    supabase
      .from("worker_attendance")
      .select("*")
      .gte("attendance_date", ninetyDaysAgo)
      .order("attendance_date", { ascending: false }),
    supabase
      .from("worker_advances")
      .select("*")
      .eq("is_deleted", false)
      .gte("advance_date", ninetyDaysAgo)
      .order("advance_date", { ascending: false }),
  ]);

  return (
    <StaffPayrollClient
      todayIst={today}
      yearMonth={yearMonth}
      initialWorkers={workersRes.data ?? []}
      initialAttendance={attendanceRes.data ?? []}
      initialAdvances={advancesRes.data ?? []}
    />
  );
}

export default function StaffPayrollPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <div className="h-14 animate-pulse rounded-2xl bg-[#F4EAD9]" />
          <div className="h-24 animate-pulse rounded-2xl bg-[#F4EAD9]" />
          <div className="h-56 animate-pulse rounded-2xl bg-[#F4EAD9]" />
        </div>
      }
    >
      <StaffPayrollLoader />
    </Suspense>
  );
}
