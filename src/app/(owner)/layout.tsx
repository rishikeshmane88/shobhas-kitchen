import { Suspense } from "react";
import { LogOut } from "lucide-react";
import { BottomNav } from "@/components/shell/BottomNav";
import { DesktopSidebar } from "@/components/shell/DesktopSidebar";
import { ToastProvider } from "@/components/ui/toast";
import { signOutAction } from "@/features/auth/actions";
import {
  formatHumanDate,
  getIstTodayAndTomorrow,
} from "@/features/autopilot-playbook/engine";
import { FloatingMoneyLogger } from "@/features/money-vendors/components/FloatingMoneyLogger";
import { MoneyLoggerProvider } from "@/features/money-vendors/components/MoneyLoggerProvider";
import { requireOwner } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";

async function AuthenticatedShellChrome() {
  await requireOwner();
  const supabase = await createClient();
  const { today } = getIstTodayAndTomorrow();

  const { data: panchang } = await supabase
    .from("panchang_calendar")
    .select("name_en")
    .eq("panchang_date", today)
    .maybeSingle();

  const todayLabel = formatHumanDate(today);
  const panchangName = panchang?.name_en ?? null;

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-[#E6E0D4]/70 bg-[#F7F5F0]/85 px-4 py-3 backdrop-blur-md lg:hidden">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <p className="font-serif truncate text-[19px] font-semibold tracking-tight text-[#1C1917]">
                Shobha&apos;s Kitchen
              </p>
              {panchangName ? (
                <span className="inline-flex shrink-0 items-center rounded-full border border-[#F2DFB8] bg-[#FDF5E6] px-2 py-0.5 text-[10px] font-medium text-[#9A5B13]">
                  {panchangName}
                </span>
              ) : null}
            </div>
            <p className="mt-0.5 text-[11px] font-medium text-[#6B655D] tabular-nums">
              {todayLabel}
            </p>
          </div>

          <form action={signOutAction}>
            <button
              type="submit"
              title="Sign out"
              aria-label="Sign out"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E6E0D4] bg-white/90 text-[#6B655D] transition-all duration-150 hover:text-[#1C1917] active:scale-95 cursor-pointer"
            >
              <LogOut className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
            </button>
          </form>
        </div>
      </header>

      <DesktopSidebar todayLabel={todayLabel} panchangName={panchangName} />
    </>
  );
}

async function MoneyLoggerLoader() {
  await requireOwner();
  const supabase = await createClient();
  const { today } = getIstTodayAndTomorrow();

  const [vendorsRes, ownersRes] = await Promise.all([
    supabase
      .from("vendors")
      .select("*")
      .eq("is_deleted", false)
      .order("name"),
    supabase.from("allowed_owners").select("*").order("display_name"),
  ]);

  return (
    <FloatingMoneyLogger
      initialVendors={vendorsRes.data ?? []}
      owners={ownersRes.data ?? []}
      todayIst={today}
    />
  );
}

export default function AppShellLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ToastProvider>
      <MoneyLoggerProvider>
        <div className="min-h-dvh bg-[#F7F5F0]">
          <Suspense
            fallback={
              <div className="h-[62px] border-b border-[#E6E0D4]/60 bg-[#F7F5F0]/85 px-4 py-3 animate-pulse lg:hidden" />
            }
          >
            <AuthenticatedShellChrome />
          </Suspense>

          <div className="lg:pl-64">
            <main className="mx-auto w-full max-w-2xl px-4 pb-28 pt-5 sm:px-6 lg:max-w-6xl lg:px-8 lg:pb-12 lg:pt-8">
              {children}
            </main>
          </div>

          <Suspense fallback={null}>
            <MoneyLoggerLoader />
          </Suspense>
          <BottomNav />
        </div>
      </MoneyLoggerProvider>
    </ToastProvider>
  );
}
