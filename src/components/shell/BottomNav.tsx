"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart2,
  BookOpen,
  Compass,
  Plus,
  Wallet,
} from "lucide-react";
import { useMoneyLogger } from "@/features/money-vendors/components/MoneyLoggerProvider";
import { cn } from "@/lib/utils";

const LEFT_TABS = [
  { href: "/command", label: "Command", icon: Compass },
  { href: "/menu", label: "Menu", icon: BookOpen },
] as const;

const RIGHT_TABS = [
  { href: "/money", label: "Money", icon: Wallet },
  { href: "/signals", label: "Signals", icon: BarChart2 },
] as const;

export function BottomNav() {
  const pathname = usePathname();
  const { openLogger } = useMoneyLogger();

  function renderTab(tab: {
    href: string;
    label: string;
    icon: typeof Compass;
  }) {
    const active =
      pathname === tab.href || pathname.startsWith(`${tab.href}/`);
    const Icon = tab.icon;

    return (
      <Link
        key={tab.href}
        href={tab.href}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex min-h-14 flex-col items-center justify-center gap-1 py-1.5 text-[11px] font-medium transition-colors duration-150 active:scale-95",
          active ? "text-[#1F4D3A] font-semibold" : "text-[#9C958B] hover:text-[#1C1917]",
        )}
      >
        <Icon
          className="h-[19px] w-[19px]"
          strokeWidth={active ? 2 : 1.6}
          aria-hidden="true"
        />
        <span>{tab.label}</span>
        <span
          className={cn(
            "h-1 w-1 rounded-full transition-opacity",
            active ? "bg-[#1F4D3A] opacity-100" : "opacity-0",
          )}
        />
      </Link>
    );
  }

  return (
    <nav
      aria-label="Primary mobile navigation"
      className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-md border-t border-[#E6E0D4] bg-[#F7F5F0]/90 backdrop-blur-xl pb-[env(safe-area-inset-bottom)] md:max-w-2xl lg:hidden"
    >
      <div className="grid grid-cols-5 items-center px-1">
        {LEFT_TABS.map(renderTab)}

        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={() => openLogger()}
            aria-label="Open 2-tap money logger"
            className="-mt-5 flex h-13 w-13 items-center justify-center rounded-full bg-[#1F4D3A] text-white shadow-lg shadow-[#1F4D3A]/20 ring-4 ring-[#F7F5F0] transition-all duration-150 hover:bg-[#173B2C] active:scale-95 cursor-pointer"
          >
            <Plus className="h-6 w-6" strokeWidth={1.8} aria-hidden="true" />
          </button>
        </div>

        {RIGHT_TABS.map(renderTab)}
      </div>
    </nav>
  );
}
