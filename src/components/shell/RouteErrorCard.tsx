"use client";

import * as React from "react";
import { RotateCcw, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export function RouteErrorCard({
  error,
  retry,
  sectionLabel,
}: {
  error: unknown;
  retry: () => void;
  sectionLabel: string;
}) {
  React.useEffect(() => {
    console.error(`[${sectionLabel}] route error:`, error);
  }, [error, sectionLabel]);

  return (
    <Card className="border-[#F5D594] bg-[#FEF4DF]/75">
      <CardContent className="p-5 text-center space-y-3">
        <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl border border-[#F5D594] bg-white text-[#9C4E08]">
          <WifiOff className="h-5 w-5" strokeWidth={1.6} aria-hidden="true" />
        </span>
        <div className="space-y-1">
          <h2 className="font-serif text-lg font-semibold text-[#24150E]">
            Network hiccup — check signal
          </h2>
          <p className="text-xs text-[#6E5141]">
            Could not load {sectionLabel}. Your saved records are safe in
            Supabase.
          </p>
        </div>
        <Button type="button" onClick={() => retry()} className="w-full">
          <RotateCcw className="h-4 w-4" strokeWidth={1.6} />
          <span>Retry {sectionLabel}</span>
        </Button>
      </CardContent>
    </Card>
  );
}
