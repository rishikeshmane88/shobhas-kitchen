import { Suspense } from "react";
import { MenuHubClient } from "@/features/calendar-panchang/components/MenuHubClient";
import { attachSignedDishUrls } from "@/features/dishes/actions";
import { requireOwner } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";

async function MenuLoader() {
  await requireOwner();
  const supabase = await createClient();

  const now = new Date();
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth() + 1;

  const monthStartDate = new Date(Date.UTC(year, month - 1, 1));
  const lookbackStart = new Date(monthStartDate.getTime() - 15 * 86_400_000)
    .toISOString()
    .slice(0, 10);
  const monthStart = monthStartDate.toISOString().slice(0, 10);
  const monthEnd = new Date(Date.UTC(year, month, 0))
    .toISOString()
    .slice(0, 10);

  const [dishesRes, templateRes, overridesRes, panchangRes, insightsRes] =
    await Promise.all([
      supabase
        .from("dishes")
        .select("*")
        .eq("is_active", true)
        .order("created_at", { ascending: false }),
      supabase.from("menu_template_slots").select("*").order("sort_order"),
      supabase
        .from("menu_date_overrides")
        .select("*")
        .gte("menu_date", lookbackStart)
        .lte("menu_date", monthEnd),
      supabase
        .from("panchang_calendar")
        .select("*")
        .gte("panchang_date", monthStart)
        .lte("panchang_date", monthEnd)
        .order("panchang_date"),
      supabase
        .from("month_intel_insights")
        .select("*")
        .eq("month_number", month)
        .order("card_order"),
    ]);

  const dishesWithUrls = await attachSignedDishUrls(dishesRes.data ?? []);

  return (
    <MenuHubClient
      initialYear={year}
      initialMonth={month}
      initialDishes={dishesWithUrls}
      initialTemplateSlots={templateRes.data ?? []}
      initialOverrides={overridesRes.data ?? []}
      initialPanchang={panchangRes.data ?? []}
      initialInsights={insightsRes.data ?? []}
    />
  );
}

export default function MenuPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-3">
          <div className="h-12 animate-pulse rounded-2xl bg-stone-200" />
          <div className="h-72 animate-pulse rounded-2xl bg-stone-200" />
        </div>
      }
    >
      <MenuLoader />
    </Suspense>
  );
}
