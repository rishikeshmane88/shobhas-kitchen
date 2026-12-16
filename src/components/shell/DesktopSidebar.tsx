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
import { signOutAction } from "@/features/auth/actions";
import { useMoneyLogger } from "@/features/money-vendors/components/MoneyLoggerProvider";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/command", label: "Command", icon: Compass },
  { href: "/menu", label: "Menu", icon: BookOpen },
  { href: "/money", label: "Money", icon: Wallet },
  { href: "/signals", label: "Signals", icon: BarChart2 },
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
      className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col border-r border-[#E6E0D4] bg-white"
    >
      {/* Top Brand Block */}
      <div className="border-b border-[#F0ECE3] px-5 py-6">
        <p className="font-serif text-[22px] font-semibold leading-tight tracking-tight text-[#1C1917]">
          Shobha&apos;s Kitchen
        </p>
        <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#6B655D]">
          Owner OS · Shop 69 &amp; 118
        </p>
        <p className="mt-2.5 text-xs font-medium text-[#6B655D] tabular-nums">
          {todayLabel}
        </p>
        {panchangName ? (
          <span className="mt-2 inline-flex items-center rounded-full border border-[#F2DFB8] bg-[#FDF5E6] px-2.5 py-0.5 text-[11px] font-medium text-[#9A5B13]">
            {panchangName}
          </span>
        ) : null}
      </div>

      {/* Primary Action + Navigation */}
      <div className="flex flex-1 flex-col gap-5 px-4 py-5 overflow-y-auto">
        <button
          type="button"
          onClick={() => openLogger()}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#1F4D3A] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-all duration-150 hover:bg-[#173B2C] active:scale-[0.98] cursor-pointer"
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
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-11 items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm font-medium transition-all duration-150",
                  active
                    ? "border-[#D3E4DC] bg-[#EBF3EF] font-semibold text-[#1F4D3A]"
                    : "border-transparent text-[#6B655D] hover:bg-[#F7F5F0] hover:text-[#1C1917]",
                )}
              >
                <Icon
                  className="h-[18px] w-[18px] shrink-0"
                  strokeWidth={active ? 1.9 : 1.6}
                  aria-hidden="true"
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Footer Branch Badges & Sign Out */}
      <div className="border-t border-[#F0ECE3] px-4 py-4 space-y-3">
        <div className="flex flex-wrap gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full border border-[#D3E4DC] bg-[#EBF3EF] px-2.5 py-0.5 text-[10px] font-semibold text-[#1F4D3A]">
            <Leaf className="h-3 w-3" strokeWidth={1.6} aria-hidden="true" />
            <span>Shop 69 · Pure Veg</span>
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-[#EED3CD] bg-[#F9ECE9] px-2.5 py-0.5 text-[10px] font-semibold text-[#8C3B2B]">
            <Flame className="h-3 w-3" strokeWidth={1.6} aria-hidden="true" />
            <span>Shop 118 · Veg+NV</span>
          </span>
        </div>

        <form action={signOutAction}>
          <button
            type="submit"
            className="flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#E6E0D4] bg-[#F7F5F0] px-3 text-xs font-semibold text-[#6B655D] transition-all duration-150 hover:bg-[#EFECE4] hover:text-[#1C1917] active:scale-[0.98] cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </form>
      </div>
    </aside>
  );
}
