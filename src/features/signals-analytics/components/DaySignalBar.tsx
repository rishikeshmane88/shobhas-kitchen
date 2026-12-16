"use client";

import * as React from "react";
import { AlertCircle, Check, CheckCircle2, Flame } from "lucide-react";
import { runWithRetry, useToast } from "@/components/ui/toast";
import type { OperationalBranch } from "@/features/calendar-panchang/engine";
import { upsertDaySignalAction } from "@/features/signals-analytics/actions";
import {
  CONTEXT_CHIPS,
  type ContextChip,
  type DayRating,
  type DaySignalRow,
} from "@/features/signals-analytics/schema";
import { cn } from "@/lib/utils";

interface DaySignalBarProps {
  branch: OperationalBranch;
  date: string;
  initial: DaySignalRow | null;
}

const RATING_OPTIONS: Array<{
  value: DayRating;
  label: string;
  icon: typeof Flame;
  activeClass: string;
}> = [
  {
    value: "sold_out",
    label: "Sold Out",
    icon: Flame,
    activeClass: "border-[#1F4D3A] bg-[#EBF3EF] text-[#1F4D3A]",
  },
  {
    value: "normal",
    label: "Normal",
    icon: CheckCircle2,
    activeClass: "border-[#1C1917] bg-[#EFECE4] text-[#1C1917]",
  },
  {
    value: "heavy_leftover",
    label: "Leftover",
    icon: AlertCircle,
    activeClass: "border-[#C86D3B] bg-[#FDF5E6] text-[#9A5B13]",
  },
];

export function DaySignalBar(props: DaySignalBarProps) {
  return (
    <DaySignalBarContent
      key={`${props.branch}-${props.date}-${props.initial?.updated_at ?? "empty"}`}
      {...props}
    />
  );
}

function DaySignalBarContent({ branch, date, initial }: DaySignalBarProps) {
  const toast = useToast();
  const [rating, setRating] = React.useState<DayRating | null>(
    initial?.rating ?? null,
  );
  const [chips, setChips] = React.useState<ContextChip[]>(
    (initial?.context_chips as ContextChip[]) ?? [],
  );
  const [savedFlag, setSavedFlag] = React.useState(false);

  async function persist(nextRating: DayRating, nextChips: ContextChip[]) {
    const prevRating = rating;
    const prevChips = chips;
    setRating(nextRating);
    setChips(nextChips);

    const res = await runWithRetry(
      () =>
        upsertDaySignalAction({
          signal_date: date,
          branch,
          rating: nextRating,
          context_chips: nextChips,
        }),
      { toast, label: "Save day signal" },
    );

    if (res?.ok) {
      setSavedFlag(true);
      setTimeout(() => setSavedFlag(false), 1800);
    } else {
      setRating(prevRating);
      setChips(prevChips);
    }
  }

  function handleSelectRating(next: DayRating) {
    void persist(next, chips);
  }

  function handleToggleChip(chip: ContextChip) {
    const nextChips = chips.includes(chip)
      ? chips.filter((c) => c !== chip)
      : [...chips, chip];

    if (rating) {
      void persist(rating, nextChips);
    } else {
      setChips(nextChips);
    }
  }

  return (
    <div className="border-t border-[#F0ECE3] pt-3 space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-semibold uppercase tracking-[0.09em] text-[#9C958B]">
          2-Sec Closing Signal
        </span>
        {savedFlag ? (
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#1F4D3A]">
            <Check className="h-3 w-3" strokeWidth={1.8} />
            <span>Saved</span>
          </span>
        ) : null}
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        {RATING_OPTIONS.map((opt) => {
          const active = rating === opt.value;
          const Icon = opt.icon;
          return (
            <button
              key={opt.value}
              type="button"
              aria-pressed={active}
              onClick={() => handleSelectRating(opt.value)}
              className={cn(
                "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-xl border px-2 py-1 text-[11px] font-semibold transition-all duration-150 active:scale-[0.98] cursor-pointer",
                active
                  ? opt.activeClass
                  : "border-[#E6E0D4] bg-[#F7F5F0] text-[#6B655D] hover:text-[#1C1917]",
              )}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {CONTEXT_CHIPS.map((chip) => {
          const active = chips.includes(chip);
          return (
            <button
              key={chip}
              type="button"
              aria-pressed={active}
              onClick={() => handleToggleChip(chip)}
              className={cn(
                "min-h-7 rounded-full border px-2.5 text-[11px] font-medium transition-all duration-150 active:scale-[0.98] cursor-pointer",
                active
                  ? "border-[#1F4D3A] bg-[#EBF3EF] text-[#1F4D3A]"
                  : "border-[#E6E0D4] bg-white text-[#6B655D] hover:text-[#1C1917]",
              )}
            >
              {chip}
            </button>
          );
        })}
      </div>
    </div>
  );
}
