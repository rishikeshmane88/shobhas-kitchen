"use client";

import type { ReactNode } from "react";
import { Lock } from "lucide-react";
import { useRole } from "@/lib/shell/appStore";

export function ExecutiveGate({ children }: { children: ReactNode }) {
  const role = useRole();

  if (role !== "OWNER") {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center shadow-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-800">
          <Lock className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 className="mt-3 text-base font-bold text-stone-900">
          Owner only — switch role to Owner (dev)
        </h2>
        <p className="mt-1 text-sm text-stone-600">
          Executive P&amp;L, payroll balances, vendor payables, and overheads are
          restricted to the Owner role.
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
