"use client";

import * as React from "react";
import { Check, ChefHat, Copy, MessageCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  formatCookPrepWhatsAppText,
  type CookPrepBrief,
  type CookPrepItem,
} from "@/features/autopilot-playbook/engine";
import { MEAL_SLOT_LABELS } from "@/features/dishes/schema";
import { cn } from "@/lib/utils";

export function TellTheCookCard({ brief }: { brief: CookPrepBrief }) {
  const [checkedKeys, setCheckedKeys] = React.useState<Record<string, boolean>>(
    {},
  );
  const [copied, setCopied] = React.useState(false);

  const whatsappText = React.useMemo(
    () => formatCookPrepWhatsAppText(brief),
    [brief],
  );
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(whatsappText)}`;

  function toggleKey(key: string) {
    setCheckedKeys((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(whatsappText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  }

  const totalCount =
    brief.sharedAndShop69.length + brief.shop118Specials.length;

  function renderSection(
    title: string,
    items: CookPrepItem[],
    variant: "veg" | "nonveg",
  ) {
    if (items.length === 0) return null;
    return (
      <div className="space-y-1.5">
        <Badge variant={variant}>{title}</Badge>
        <div className="divide-y divide-[#F0ECE3]">
          {items.map((item) => {
            const done = Boolean(checkedKeys[item.key]);
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => toggleKey(item.key)}
                className={cn(
                  "flex w-full items-start gap-3 py-2.5 text-left transition-all duration-150 active:scale-[0.99] cursor-pointer",
                  done && "opacity-50",
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors duration-150",
                    done
                      ? "border-[#1F4D3A] bg-[#1F4D3A] text-white"
                      : "border-[#D6CFC2] bg-white",
                  )}
                >
                  {done ? <Check className="h-3.5 w-3.5" strokeWidth={2} /> : null}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={cn(
                        "text-[13px] font-semibold text-[#1C1917] transition-all",
                        done && "line-through",
                      )}
                    >
                      {item.nameEn}
                    </span>
                    {item.nameLocal ? (
                      <span className="text-xs text-[#6B655D]">
                        · {item.nameLocal}
                      </span>
                    ) : null}
                    <Badge>{MEAL_SLOT_LABELS[item.mealSlot]}</Badge>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#6B655D]">
                    {item.cueText}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center gap-2.5 border-b border-[#F0ECE3] pb-3">
        <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#F2DFB8] bg-[#FDF5E6] text-[#9A5B13]">
          <ChefHat className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
        </span>
        <div>
          <h3 className="text-sm font-semibold text-[#1C1917]">
            1. Tell the Cook (T-12 Prep)
          </h3>
          <p className="text-[11px] text-[#6B655D] tabular-nums">
            {totalCount} dish prep cues for tomorrow
          </p>
        </div>
      </CardHeader>

      <CardContent className="pt-3 space-y-3.5">
        {totalCount === 0 ? (
          <p className="rounded-xl border border-dashed border-[#E6E0D4] bg-[#F7F5F0] p-3 text-xs text-[#6B655D]">
            No dishes scheduled for tomorrow yet. Assign dishes in the Menu tab.
          </p>
        ) : (
          <div className="space-y-4">
            {renderSection(
              "Shared Veg / Shop 69",
              brief.sharedAndShop69,
              "veg",
            )}
            {renderSection(
              "Shop 118 Non-Veg & Specials",
              brief.shop118Specials,
              "nonveg",
            )}
          </div>
        )}

        <div className="grid grid-cols-2 gap-2 pt-1">
          <Button
            type="button"
            variant="outline"
            onClick={handleCopy}
            data-testid="copy-cook-prep"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-[#1F4D3A]" strokeWidth={1.6} />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" strokeWidth={1.6} />
                <span>Copy</span>
              </>
            )}
          </Button>
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-[#D3E4DC] bg-[#EBF3EF] px-3 text-sm font-semibold text-[#1F4D3A] transition-all duration-150 hover:bg-[#DFECE5] active:scale-[0.98]"
          >
            <MessageCircle className="h-4 w-4" strokeWidth={1.6} />
            <span>WhatsApp</span>
          </a>
        </div>
      </CardContent>
    </Card>
  );
}
