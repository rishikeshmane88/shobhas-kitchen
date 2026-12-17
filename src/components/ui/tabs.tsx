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
      className={cn(
        "grid gap-1 rounded-xl border border-[#E8D9C3]/70 bg-[#F4EAD9] p-1",
        className,
      )}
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
                ? "bg-white text-[#24150E] shadow-[0_1px_3px_rgba(36,21,14,0.10)]"
                : "text-[#6E5141] hover:text-[#24150E]",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
