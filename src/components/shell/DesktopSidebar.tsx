"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart2,
  BookOpen,
  Compass,
  Flame,
  Leaf,
  LogOut,
  Plus,
  Wallet,
} from "lucide-react";
import { ShobhasEmblem, ToranAccentRule } from "@/components/brand/ShobhasLogo";
import { signOutAction } from "@/features/auth/actions";
import { useMoneyLogger } from "@/features/money-vendors/components/MoneyLoggerProvider";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/command", label: "Command", icon: Compass },
  { href: "/menu", label: "Menu", icon: BookOpen },
  { href: "/money", label: "Money", icon: Wallet },
  { href: "/signals", label: "Signals", icon: BarChart2 },
] as const;

const MONEY_SUB_LINKS = [
  { href: "/money/audit", label: "Weekly Audit" },
  { href: "/money/orders", label: "Party Orders" },
  { href: "/money/staff", label: "Staff Payroll" },
  { href: "/money/udhar", label: "Customer Udhar" },
] as const;

interface DesktopSidebarProps {
  todayLabel: string;
  panchangName: string | null;
}

export function DesktopSidebar({
  todayLabel,
  panchangName,
}: DesktopSidebarProps) {
  const pathname = usePathname();
  const { openLogger } = useMoneyLogger();

  return (
    <aside
      aria-label="Desktop sidebar navigation"
      className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col border-r border-[#E8D9C3] bg-white"
    >
      {/* Espresso Wood Brand Block */}
      <div className="bg-[#2D1810] text-[#FBF6EE]">
        <ToranAccentRule />
        <div className="px-5 py-5">
          <div className="flex items-center gap-3">
            <ShobhasEmblem size="md" />
            <div className="min-w-0">
              <p className="text-[10px] font-semibold tracking-[0.1em] text-[#F6C343]">
                ॥ शोभा च किचन ॥
              </p>
              <p className="font-serif truncate text-[19px] font-semibold leading-tight tracking-tight text-[#FFF9F0]">
                Shobha&apos;s Kitchen
              </p>
            </div>
          </div>
          <p className="mt-3 text-xs font-medium text-[#D9C5B2] tabular-nums">
            {todayLabel}
          </p>
          {panchangName ? (
            <span className="mt-2 inline-flex items-center rounded-full border border-[#E5A01D]/50 bg-[#E5A01D]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#F6C343]">
              {panchangName}
            </span>
          ) : null}
        </div>
      </div>

      {/* Primary Action + Navigation */}
      <div className="flex flex-1 flex-col gap-5 px-4 py-5 overflow-y-auto">
        <button
          type="button"
          onClick={() => openLogger()}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#A61C1C] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_2px_6px_rgba(166,28,28,0.22)] transition-all duration-150 hover:bg-[#881515] active:scale-[0.98] cursor-pointer"
        >
          <Plus className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
          <span>Quick Log Money</span>
        </button>

        <nav className="space-y-1" aria-label="Primary desktop navigation">
          {NAV_ITEMS.map((item) => {
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <div key={item.href} className="space-y-1">
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm font-medium transition-all duration-150",
                    active
                      ? "border-[#F3C8C8] bg-[#FCECEC] font-semibold text-[#A61C1C]"
                      : "border-transparent text-[#6E5141] hover:bg-[#FBF6EE] hover:text-[#24150E]",
                  )}
                >
                  <Icon
                    className="h-[18px] w-[18px] shrink-0"
                    strokeWidth={active ? 1.9 : 1.6}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </Link>

                {item.href === "/money" ? (
                  <div className="ml-6 space-y-0.5 border-l border-[#E8D9C3] pl-3">
                    {MONEY_SUB_LINKS.map((sub) => {
                      const subActive = pathname === sub.href;
                      return (
                        <Link
                          key={sub.href}
                          href={sub.href}
                          aria-current={subActive ? "page" : undefined}
                          className={cn(
                            "block rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors",
                            subActive
                              ? "bg-[#FEF4DF] font-semibold text-[#9C4E08]"
                              : "text-[#6E5141] hover:bg-[#FBF6EE] hover:text-[#24150E]",
                          )}
                        >
                          {sub.label}
                        </Link>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            );
          })}
        </nav>
      </div>

      {/* Footer Branch Badges & Sign Out */}
      <div className="border-t border-[#F2E7D6] px-4 py-4 space-y-3">
        <div className="flex flex-wrap gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full border border-[#C9E4D2] bg-[#EBF5EE] px-2.5 py-0.5 text-[10px] font-semibold text-[#1F5E3B]">
            <Leaf className="h-3 w-3" strokeWidth={1.6} aria-hidden="true" />
            <span>Shop 69 · Pure Veg</span>
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-[#F3C8C8] bg-[#FCECEC] px-2.5 py-0.5 text-[10px] font-semibold text-[#9B1C1C]">
            <Flame className="h-3 w-3" strokeWidth={1.6} aria-hidden="true" />
            <span>Shop 118 · Veg+NV</span>
          </span>
        </div>

        <p className="text-[10px] font-medium uppercase tracking-[0.08em] text-[#9E8271]">
          Ananta Tower · Ulwe
        </p>

        <form action={signOutAction}>
          <button
            type="submit"
            className="flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#E8D9C3] bg-[#FBF6EE] px-3 text-xs font-semibold text-[#6E5141] transition-all duration-150 hover:bg-[#F4EAD9] hover:text-[#24150E] active:scale-[0.98] cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </form>
      </div>
    </aside>
  );
}
