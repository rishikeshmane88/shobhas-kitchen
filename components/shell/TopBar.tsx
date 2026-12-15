"use client";

import { Flame, Leaf, ShieldCheck, UserCheck } from "lucide-react";
import {
  setBranch,
  setRole,
  useActiveBranch,
  useRole,
} from "@/lib/shell/appStore";
import { OnlineStatus } from "@/components/shell/OnlineStatus";

export function TopBar() {
  const activeBranch = useActiveBranch();
  const role = useRole();

  const toggleRole = () => {
    setRole(role === "CASHIER" ? "OWNER" : "CASHIER");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
      <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-2 px-3 py-2.5">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-700 text-xs font-bold text-white">
            SK
          </span>
          <span className="text-sm font-bold tracking-tight text-stone-900 sm:text-base">
            Shobha&apos;s Kitchen
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleRole}
            title="Switch mock dev role (Cashier / Owner)"
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors ${
              role === "OWNER"
                ? "border-amber-300 bg-amber-50 text-amber-900"
                : "border-stone-300 bg-stone-100 text-stone-700"
            }`}
          >
            {role === "OWNER" ? (
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{role === "OWNER" ? "Owner" : "Cashier"}</span>
            <span className="rounded bg-stone-900/10 px-1 py-0.5 text-[10px] font-bold uppercase tracking-wide">
              DEV
            </span>
          </button>

          <OnlineStatus />
        </div>

        <div
          className="flex w-full rounded-xl bg-stone-100 p-1 sm:w-auto sm:flex-1 sm:justify-center"
          role="group"
          aria-label="Active Branch"
        >
          <button
            type="button"
            aria-pressed={activeBranch === "SHOP_69"}
            onClick={() => setBranch("SHOP_69")}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all sm:flex-initial ${
              activeBranch === "SHOP_69"
                ? "bg-emerald-700 text-white shadow-sm"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            <Leaf className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Shop 69 - Pure Veg</span>
          </button>
          <button
            type="button"
            aria-pressed={activeBranch === "SHOP_118"}
            onClick={() => setBranch("SHOP_118")}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all sm:flex-initial ${
              activeBranch === "SHOP_118"
                ? "bg-orange-600 text-white shadow-sm"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            <Flame className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Shop 118 - Veg &amp; Non-Veg</span>
          </button>
        </div>
      </div>
    </header>
  );
}
