"use client";

import * as React from "react";
import { Check, MessageCircle, Plus, ShoppingBasket } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { QuickVendorDrawer } from "@/features/autopilot-playbook/components/QuickVendorDrawer";
import {
  buildVendorWhatsAppOrderUrl,
  type BuyCategory,
  type BuyTomorrowGroup,
} from "@/features/autopilot-playbook/engine";
import type {
  VendorCategory,
  VendorRow,
} from "@/features/autopilot-playbook/schema";
import { cn } from "@/lib/utils";

interface BuyTomorrowCardProps {
  date: string;
  groups: BuyTomorrowGroup[];
  onVendorSaved: (vendor: VendorRow) => void;
}

export function BuyTomorrowCard({
  date,
  groups,
  onVendorSaved,
}: BuyTomorrowCardProps) {
  const [unticked, setUnticked] = React.useState<Record<string, boolean>>({});
  const [qtyNotes, setQtyNotes] = React.useState<Record<string, string>>({});
  const [vendorDrawerOpen, setVendorDrawerOpen] = React.useState(false);
  const [drawerCategory, setDrawerCategory] =
    React.useState<VendorCategory>("sabzi");

  function openVendorDrawer(cat: BuyCategory) {
    setDrawerCategory(cat === "unassigned" ? "kirana" : cat);
    setVendorDrawerOpen(true);
  }

  function toggleIngredient(ingredientKey: string) {
    setUnticked((prev) => ({
      ...prev,
      [ingredientKey]: !prev[ingredientKey],
    }));
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-[#F0ECE3] pb-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#D3E4DC] bg-[#EBF3EF] text-[#1F4D3A]">
            <ShoppingBasket
              className="h-4 w-4"
              strokeWidth={1.6}
              aria-hidden="true"
            />
          </span>
          <div>
            <h3 className="text-sm font-semibold text-[#1C1917]">
              2. Buy Tomorrow
            </h3>
            <p className="text-[11px] text-[#6B655D]">
              Untick stock on hand before WhatsApp dispatch
            </p>
          </div>
        </div>

        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => openVendorDrawer("sabzi")}
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={1.6} />
          <span>Vendor</span>
        </Button>
      </CardHeader>

      <CardContent className="pt-3 divide-y divide-[#F0ECE3]">
        {groups.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[#E6E0D4] bg-[#F7F5F0] p-3 text-xs text-[#6B655D]">
            No core ingredients found in tomorrow&apos;s dishes yet.
          </p>
        ) : (
          groups.map((group) => {
            const effectiveItems = group.items.map((item) => ({
              ...item,
              checked: !unticked[item.ingredientKey],
              qtyNote: qtyNotes[item.ingredientKey] ?? "",
            }));

            const checkedCount = effectiveItems.filter((i) => i.checked).length;
            const waUrl = buildVendorWhatsAppOrderUrl({
              phone: group.vendor?.phone,
              vendorName: group.vendor?.name,
              date,
              items: effectiveItems,
            });

            return (
              <div
                key={group.groupKey}
                className="py-3.5 first:pt-0 last:pb-0 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-[#1C1917] truncate">
                      {group.vendor
                        ? `${group.vendor.name}`
                        : group.categoryLabel}
                    </p>
                    <p className="text-[11px] text-[#6B655D]">
                      {group.vendor
                        ? `${group.categoryLabel}${group.vendor.phone ? ` · ${group.vendor.phone}` : " · No phone"}`
                        : "No vendor assigned yet"}
                    </p>
                  </div>

                  {!group.vendor ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => openVendorDrawer(group.category)}
                    >
                      <Plus className="h-3 w-3" strokeWidth={1.6} />
                      <span>Assign</span>
                    </Button>
                  ) : null}
                </div>

                <div className="divide-y divide-[#F0ECE3]/75">
                  {effectiveItems.map((item) => (
                    <div
                      key={item.ingredientKey}
                      className={cn(
                        "flex items-center gap-2.5 py-2 transition-opacity duration-150",
                        !item.checked && "opacity-50",
                      )}
                    >
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={item.checked}
                        aria-label={`Toggle ${item.displayName}`}
                        onClick={() => toggleIngredient(item.ingredientKey)}
                        className="flex flex-1 items-center gap-2.5 text-left min-w-0 transition-transform duration-150 active:scale-[0.98] cursor-pointer"
                      >
                        <span
                          className={cn(
                            "flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors duration-150",
                            item.checked
                              ? "border-[#1F4D3A] bg-[#1F4D3A] text-white"
                              : "border-[#D6CFC2] bg-white",
                          )}
                        >
                          {item.checked ? (
                            <Check className="h-3.5 w-3.5" strokeWidth={2} />
                          ) : null}
                        </span>
                        <div className="min-w-0 flex-1">
                          <span
                            className={cn(
                              "block truncate text-xs font-semibold text-[#1C1917]",
                              !item.checked && "line-through",
                            )}
                          >
                            {item.displayName}
                          </span>
                          <span className="block truncate text-[10px] text-[#9C958B]">
                            {item.dishNames.join(", ")}
                          </span>
                        </div>
                      </button>

                      {item.branches.length === 1 &&
                      item.branches[0] === "SHOP_118" ? (
                        <Badge variant="nonveg">118</Badge>
                      ) : null}

                      <Input
                        value={item.qtyNote}
                        onChange={(e) =>
                          setQtyNotes((prev) => ({
                            ...prev,
                            [item.ingredientKey]: e.target.value,
                          }))
                        }
                        placeholder="Qty"
                        aria-label={`Quantity for ${item.displayName}`}
                        className="min-h-8 h-8 w-20 bg-[#F7F5F0] px-2 py-1 text-xs tabular-nums"
                      />
                    </div>
                  ))}
                </div>

                {waUrl ? (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid={`wa-order-${group.category}`}
                    className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-[#D3E4DC] bg-[#EBF3EF] px-3 text-xs font-semibold text-[#1F4D3A] transition-all duration-150 hover:bg-[#DFECE5] active:scale-[0.98]"
                  >
                    <MessageCircle className="h-4 w-4" strokeWidth={1.6} />
                    <span className="tabular-nums">
                      Send WhatsApp ({checkedCount} item
                      {checkedCount === 1 ? "" : "s"})
                    </span>
                  </a>
                ) : (
                  <div className="rounded-xl border border-dashed border-[#E6E0D4] py-2 text-center text-[11px] font-medium text-[#9C958B]">
                    All items unticked (in stock)
                  </div>
                )}
              </div>
            );
          })
        )}
      </CardContent>

      <QuickVendorDrawer
        open={vendorDrawerOpen}
        onClose={() => setVendorDrawerOpen(false)}
        defaultCategory={drawerCategory}
        onSaved={onVendorSaved}
      />
    </Card>
  );
}
