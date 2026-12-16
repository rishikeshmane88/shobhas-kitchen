"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

interface SegmentedTabsProps<T extends string> {
  value: T;
  onChange: (value: T) => void;
  options: Array<{ value: T; label: string }>;
  className?: string;
}

export function SegmentedTabs<T extends string>({
  value,
  onChange,
  options,
  className,
}: SegmentedTabsProps<T>) {
  return (
    <div
      className={cn("grid gap-1 rounded-xl bg-[#EFECE4] p-1", className)}
      style={{
        gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))`,
      }}
      role="tablist"
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(option.value)}
            className={cn(
              "min-h-9 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all duration-150 active:scale-[0.98] cursor-pointer",
              active
                ? "bg-white text-[#1C1917] shadow-[0_1px_2px_rgba(28,25,23,0.08)]"
                : "text-[#6B655D] hover:text-[#1C1917]",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
