"use client";

import { useActiveBranch } from "@/lib/shell/appStore";
import { BRANCHES } from "@/types/schema";

export function ActiveBranchBanner() {
  const branch = useActiveBranch();
  const meta = BRANCHES[branch];

  return (
    <div
      className={`rounded-xl border px-4 py-3 text-sm font-medium ${
        meta.isPureVeg
          ? "border-emerald-200 bg-emerald-50 text-emerald-900"
          : "border-orange-200 bg-orange-50 text-orange-900"
      }`}
    >
      Active register: <span className="font-bold">{meta.label}</span>
      {meta.isPureVeg
        ? " (Pure Veg menu enforced)"
        : " (Veg & Non-Veg menu enabled)"}
    </div>
  );
}
