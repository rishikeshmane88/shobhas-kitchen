"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight, Lightbulb } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type { MonthIntelRow } from "@/features/calendar-panchang/engine";

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

interface MonthIntelPanelProps {
  month: number;
  insights: MonthIntelRow[];
  onMonthChange: (nextMonth: number) => void;
  isLoading?: boolean;
}

export function MonthIntelPanel({
  month,
  insights,
  onMonthChange,
  isLoading,
}: MonthIntelPanelProps) {
  const monthLabel = MONTH_NAMES[(month - 1 + 12) % 12];

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="flex items-center justify-between p-3.5">
          <button
            type="button"
            onClick={() => onMonthChange(month === 1 ? 12 : month - 1)}
            aria-label="Previous month insights"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E6E0D4] bg-[#F7F5F0] text-[#6B655D] transition-all duration-150 hover:text-[#1C1917] active:scale-95 cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" strokeWidth={1.6} />
          </button>

          <div className="text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#C86D3B]">
              Mumbai Kitchen Intel
            </p>
            <h2 className="font-serif mt-0.5 text-[18px] font-semibold text-[#1C1917]">
              {monthLabel} Playbook
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onMonthChange(month === 12 ? 1 : month + 1)}
            aria-label="Next month insights"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E6E0D4] bg-[#F7F5F0] text-[#6B655D] transition-all duration-150 hover:text-[#1C1917] active:scale-95 cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" strokeWidth={1.6} />
          </button>
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-32 animate-pulse rounded-2xl bg-[#EFECE4]"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {insights.map((card) => (
            <Card
              key={card.id}
              className="overflow-hidden border-l-[3px] border-l-[#C86D3B]"
            >
              <CardContent className="p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="info">{card.category}</Badge>
                  <span className="text-[11px] font-semibold text-[#9C958B] tabular-nums">
                    #{card.card_order}
                  </span>
                </div>
                <h3 className="font-serif text-[17px] font-semibold leading-snug text-[#1C1917]">
                  {card.title}
                </h3>
                <p className="text-[13px] leading-relaxed text-[#6B655D]">
                  {card.summary}
                </p>
                <div className="flex items-start gap-2 rounded-xl border border-[#E6E0D4] bg-[#F7F5F0] px-3 py-2.5 text-xs font-medium text-[#1F4D3A]">
                  <Lightbulb
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#C86D3B]"
                    strokeWidth={1.6}
                    aria-hidden="true"
                  />
                  <span>{card.action_tip}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
