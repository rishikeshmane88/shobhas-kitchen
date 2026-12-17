import { Suspense } from "react";
import { getIstTodayAndTomorrow } from "@/features/autopilot-playbook/engine";
import { parseUtcDateMs } from "@/features/calendar-panchang/engine";
import {
  analyzeFoodPatterns,
  buildResolvedHistory,
  evaluateTrialDishes,
} from "@/features/signals-analytics/engine";
import { SignalsHubClient } from "@/features/signals-analytics/components/SignalsHubClient";
import { requireOwner } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";

async function SignalsLoader() {
  await requireOwner();
  const supabase = await createClient();
  const { today } = getIstTodayAndTomorrow();
  const sixtyDaysAgo = new Date(parseUtcDateMs(today) - 60 * 86_400_000)
    .toISOString()
    .slice(0, 10);
  const tenWeeksAgo = new Date(parseUtcDateMs(today) - 70 * 86_400_000)
    .toISOString()
    .slice(0, 10);

  const [
    dishesRes,
    templateRes,
    overridesRes,
    panchangRes,
    signalsRes,
    auditsRes,
    baselinesRes,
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
      .gte("menu_date", sixtyDaysAgo)
      .lte("menu_date", today),
    supabase
      .from("panchang_calendar")
      .select("*")
      .gte("panchang_date", sixtyDaysAgo)
      .lte("panchang_date", today),
    supabase
      .from("day_signals")
      .select("*")
      .gte("signal_date", sixtyDaysAgo)
      .lte("signal_date", today)
      .order("signal_date", { ascending: false }),
    supabase
      .from("weekly_audits")
      .select("*")
      .eq("is_deleted", false)
      .gte("week_start_date", tenWeeksAgo),
    supabase.from("ingredient_baselines").select("*"),
  ]);

  const dishes = (dishesRes.data ?? []).map((d) => ({
    ...d,
    signed_photo_url: null,
  }));
  const dishesById = new Map(dishes.map((d) => [d.id, d]));
  const panchangMap = new Map(
    (panchangRes.data ?? []).map((p) => [p.panchang_date, p]),
  );

  const resolvedHistory = buildResolvedHistory({
    fromDate: sixtyDaysAgo,
    toDate: today,
    templateSlots: templateRes.data ?? [],
    overrides: overridesRes.data ?? [],
    dishesById,
    panchangMap,
  });

  const signals = signalsRes.data ?? [];
  const patterns = analyzeFoodPatterns(
    signals,
    resolvedHistory,
    auditsRes.data ?? [],
  );
  const trialEvaluations = evaluateTrialDishes(
    dishes,
    resolvedHistory,
    signals,
    today,
  );

  return (
    <SignalsHubClient
      patterns={patterns}
      initialTrials={trialEvaluations}
      templateSlots={templateRes.data ?? []}
      dishes={dishes}
      initialBaselines={baselinesRes.data ?? []}
      recentSignals={signals.slice(0, 14)}
    />
  );
}

export default function SignalsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-3">
          <div className="h-14 animate-pulse rounded-2xl bg-[#F4EAD9]" />
          <div className="h-48 animate-pulse rounded-2xl bg-[#F4EAD9]" />
        </div>
      }
    >
      <SignalsLoader />
    </Suspense>
  );
}
