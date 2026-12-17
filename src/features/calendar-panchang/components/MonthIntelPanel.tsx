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
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E8D9C3] bg-[#FBF6EE] text-[#6E5141] transition-all duration-150 hover:text-[#24150E] active:scale-95 cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" strokeWidth={1.6} />
          </button>

          <div className="text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#DF6A18]">
              Mumbai Kitchen Intel
            </p>
            <h2 className="font-serif mt-0.5 text-[18px] font-semibold text-[#24150E]">
              {monthLabel} Playbook
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onMonthChange(month === 12 ? 1 : month + 1)}
            aria-label="Next month insights"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E8D9C3] bg-[#FBF6EE] text-[#6E5141] transition-all duration-150 hover:text-[#24150E] active:scale-95 cursor-pointer"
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
              className="h-32 animate-pulse rounded-2xl bg-[#F4EAD9]"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {insights.map((card) => (
            <Card
              key={card.id}
              className="overflow-hidden border-l-[3px] border-l-[#DF6A18]"
            >
              <CardContent className="p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="info">{card.category}</Badge>
                  <span className="text-[11px] font-semibold text-[#9E8271] tabular-nums">
                    #{card.card_order}
                  </span>
                </div>
                <h3 className="font-serif text-[17px] font-semibold leading-snug text-[#24150E]">
                  {card.title}
                </h3>
                <p className="text-[13px] leading-relaxed text-[#6E5141]">
                  {card.summary}
                </p>
                <div className="flex items-start gap-2 rounded-xl border border-[#E8D9C3] bg-[#FBF6EE] px-3 py-2.5 text-xs font-medium text-[#1F5E3B]">
                  <Lightbulb
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#DF6A18]"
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
