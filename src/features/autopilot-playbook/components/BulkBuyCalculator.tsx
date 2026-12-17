"use client";

import * as React from "react";
import { Check, Copy, Loader2, MessageCircle, Package } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { SegmentedTabs } from "@/components/ui/tabs";
import { saveIngredientBaselineAction } from "@/features/autopilot-playbook/actions";
import {
  calculateMonthlyBulkBuy,
  formatBulkBuyWhatsAppText,
} from "@/features/autopilot-playbook/engine";
import type { IngredientBaselineRow } from "@/features/autopilot-playbook/schema";
import type { TemplateSlotRow } from "@/features/calendar-panchang/engine";
import type { DishWithDisplay } from "@/features/dishes/schema";

type GroupFilter = "all" | "dry_staple" | "perishable";

interface BulkBuyCalculatorProps {
  templateSlots: TemplateSlotRow[];
  dishes: DishWithDisplay[];
  initialBaselines: IngredientBaselineRow[];
}

export function BulkBuyCalculator({
  templateSlots,
  dishes,
  initialBaselines,
}: BulkBuyCalculatorProps) {
  const [groupFilter, setGroupFilter] = React.useState<GroupFilter>("all");
  const [baselines, setBaselines] =
    React.useState<IngredientBaselineRow[]>(initialBaselines);
  const [draftQty, setDraftQty] = React.useState<Record<string, string>>({});
  const [savingKey, setSavingKey] = React.useState<string | null>(null);
  const [copied, setCopied] = React.useState(false);

  const items = React.useMemo(
    () => calculateMonthlyBulkBuy(templateSlots, dishes, baselines),
    [templateSlots, dishes, baselines],
  );

  const filtered = React.useMemo(() => {
    if (groupFilter === "all") return items;
    return items.filter((item) => item.group === groupFilter);
  }, [items, groupFilter]);

  const exportText = React.useMemo(
    () => formatBulkBuyWhatsAppText(filtered),
    [filtered],
  );
  const waUrl = `https://wa.me/?text=${encodeURIComponent(exportText)}`;

  async function handleSaveBaseline(
    ingredientKey: string,
    displayName: string,
    unit: "kg" | "L" | "pcs",
  ) {
    const rawVal = draftQty[ingredientKey];
    const parsedNum = Number(rawVal);
    if (!Number.isFinite(parsedNum) || parsedNum <= 0) return;

    setSavingKey(ingredientKey);
    try {
      const res = await saveIngredientBaselineAction({
        ingredient_key: ingredientKey,
        display_name: displayName,
        qty_per_run: parsedNum,
        unit,
      });
      if (res.ok && res.baseline) {
        setBaselines((prev) => {
          const exists = prev.some(
            (b) => b.ingredient_key === res.baseline!.ingredient_key,
          );
          return exists
            ? prev.map((b) =>
                b.ingredient_key === res.baseline!.ingredient_key
                  ? res.baseline!
                  : b,
              )
            : [...prev, res.baseline!];
        });
      }
    } finally {
      setSavingKey(null);
    }
  }

  async function handleCopyExport() {
    try {
      await navigator.clipboard.writeText(exportText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard restriction
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#DF6A18]">
            30-Day Template Aggregator
          </p>
          <h2 className="font-serif mt-0.5 text-[20px] font-semibold text-[#24150E]">
            Wholesale Bulk Buy Calculator
          </h2>
          <p className="mt-0.5 text-xs text-[#6E5141]">
            Enter per-batch quantity to compute monthly Borlas, Tins &amp;
            Crates.
          </p>
        </div>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#C9E4D2] bg-[#EBF5EE] text-[#1F5E3B]">
          <Package className="h-4 w-4" strokeWidth={1.6} />
        </span>
      </div>

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <SegmentedTabs
          value={groupFilter}
          onChange={setGroupFilter}
          className="md:w-80"
          options={[
            { value: "all", label: `All (${items.length})` },
            { value: "dry_staple", label: "Dry Staples" },
            { value: "perishable", label: "Perishables" },
          ]}
        />

        <div className="grid grid-cols-2 gap-2 md:flex md:items-center">
          <Button type="button" variant="outline" onClick={handleCopyExport}>
            {copied ? (
              <>
                <Check className="h-4 w-4 text-[#1F5E3B]" strokeWidth={1.6} />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" strokeWidth={1.6} />
                <span>Copy List</span>
              </>
            )}
          </Button>
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-[#C9E4D2] bg-[#EBF5EE] px-3.5 text-sm font-semibold text-[#1F5E3B] transition-all duration-150 hover:bg-[#DCF0E2] active:scale-[0.98]"
          >
            <MessageCircle className="h-4 w-4" strokeWidth={1.6} />
            <span>WhatsApp Order</span>
          </a>
        </div>
      </div>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-center text-xs text-[#6E5141]">
            No ingredients found in the 30-Day Master Template yet.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {filtered.map((item) => {
            const currentInput =
              draftQty[item.ingredientKey] ??
              (item.baselineQtyPerRun !== null
                ? String(item.baselineQtyPerRun)
                : "");
            const isSaving = savingKey === item.ingredientKey;
            const freqPct = Math.min(
              100,
              Math.max(4, Math.round((item.daysUsed / 30) * 100)),
            );

            return (
              <Card key={item.ingredientKey}>
                <CardContent className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-[#24150E] truncate">
                        {item.displayName}
                      </h3>
                      <p className="text-[11px] text-[#9E8271] truncate">
                        Used in: {item.dishesUsing.join(", ")}
                      </p>
                    </div>
                    <Badge variant="veg" className="shrink-0 tabular-nums">
                      {item.daysUsed}d/mo
                    </Badge>
                  </div>

                  {/* Subtle frequency bar */}
                  <div className="h-1 w-full overflow-hidden rounded-full bg-[#F4EAD9]">
                    <div
                      className="h-full rounded-full bg-[#1F5E3B]"
                      style={{ width: `${freqPct}%` }}
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge>
                      {item.group === "dry_staple"
                        ? "Dry Staple"
                        : "Perishable"}
                    </Badge>
                    <Badge className="tabular-nums">
                      {item.totalAppearances} batches / 30d
                    </Badge>
                    {item.wholesalePreset ? (
                      <Badge variant="upvas">
                        {item.wholesalePreset.label}
                      </Badge>
                    ) : null}
                  </div>

                  <div className="flex items-center gap-2 pt-0.5">
                    <div className="flex flex-1 items-center gap-1.5">
                      <Input
                        type="number"
                        step="0.5"
                        min="0.1"
                        inputMode="decimal"
                        value={currentInput}
                        onChange={(e) =>
                          setDraftQty((prev) => ({
                            ...prev,
                            [item.ingredientKey]: e.target.value,
                          }))
                        }
                        placeholder={`Qty/batch (${item.baselineUnit})`}
                        aria-label={`Per-batch quantity for ${item.displayName}`}
                        className="min-h-9 h-9 bg-[#FBF6EE] text-xs tabular-nums"
                      />
                      <span className="text-xs font-semibold text-[#6E5141] shrink-0">
                        {item.baselineUnit}
                      </span>
                    </div>

                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      disabled={isSaving || !currentInput}
                      onClick={() =>
                        handleSaveBaseline(
                          item.ingredientKey,
                          item.displayName,
                          item.baselineUnit,
                        )
                      }
                    >
                      {isSaving ? (
                        <Loader2
                          className="h-3.5 w-3.5 animate-spin"
                          strokeWidth={1.6}
                        />
                      ) : (
                        "Compute"
                      )}
                    </Button>
                  </div>

                  {item.monthlyTotalQty !== null ? (
                    <div className="flex items-center justify-between rounded-xl border border-[#C9E4D2] bg-[#EBF5EE] px-3 py-2 text-xs font-semibold text-[#1F5E3B] tabular-nums">
                      <span>
                        Monthly: {item.monthlyTotalQty} {item.baselineUnit}
                      </span>
                      {item.wholesalePacksNeeded !== null &&
                      item.wholesalePreset ? (
                        <span className="rounded-lg bg-[#1F5E3B] px-2 py-0.5 text-[11px] text-white">
                          Order {item.wholesalePacksNeeded}{" "}
                          {item.wholesalePreset.unitName}
                          {item.wholesalePacksNeeded === 1 ? "" : "s"}
                        </span>
                      ) : null}
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
