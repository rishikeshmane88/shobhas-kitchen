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
    <Card className="border-[#F2DFB8] bg-[#FDF5E6]/70">
      <CardContent className="p-5 text-center space-y-3">
        <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl border border-[#F2DFB8] bg-white text-[#9A5B13]">
          <WifiOff className="h-5 w-5" strokeWidth={1.6} aria-hidden="true" />
        </span>
        <div className="space-y-1">
          <h2 className="font-serif text-lg font-semibold text-[#1C1917]">
            Network hiccup — check signal
          </h2>
          <p className="text-xs text-[#6B655D]">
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
