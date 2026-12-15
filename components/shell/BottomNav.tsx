"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  Lock,
  ShoppingCart,
  Soup,
  Truck,
  Users,
} from "lucide-react";
import { useRole } from "@/lib/shell/appStore";

const NAV_ITEMS = [
  { href: "/sales", label: "Sales", icon: ShoppingCart, ownerOnly: false },
  { href: "/transfers", label: "Handis", icon: Soup, ownerOnly: false },
  { href: "/vendors", label: "Vendors", icon: Truck, ownerOnly: false },
  { href: "/udhar", label: "Udhar", icon: BookOpen, ownerOnly: false },
  { href: "/staff", label: "Staff", icon: Users, ownerOnly: false },
  {
    href: "/executive",
    label: "Owner P&L",
    icon: BarChart3,
    ownerOnly: true,
  },
] as const;

export function BottomNav() {
  const pathname = usePathname();
  const role = useRole();

  return (
    <nav
      aria-label="Primary bottom navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-stone-200 bg-white/95 backdrop-blur pb-[env(safe-area-inset-bottom)]"
    >
      <div className="mx-auto grid max-w-3xl grid-cols-6">
        {NAV_ITEMS.map((item) => {
          const isActive =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          const isLocked = item.ownerOnly && role === "CASHIER";
          const Icon = item.icon;

          if (isLocked) {
            return (
              <span
                key={item.href}
                aria-disabled="true"
                title="Owner only"
                className="flex flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-medium text-stone-400 select-none cursor-not-allowed"
              >
                <span className="relative">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  <Lock
                    className="absolute -right-1.5 -top-1 h-3 w-3 rounded-full bg-white text-stone-500"
                    aria-hidden="true"
                  />
                </span>
                <span className="truncate max-w-full px-0.5">{item.label}</span>
              </span>
            );
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-medium transition-colors ${
                isActive
                  ? "text-emerald-700 font-semibold"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span className="truncate max-w-full px-0.5">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
