"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MobileDrawer } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { upsertQuickVendorAction } from "@/features/autopilot-playbook/actions";
import {
  VENDOR_CATEGORIES,
  VENDOR_CATEGORY_LABELS,
  type VendorCategory,
  type VendorRow,
} from "@/features/autopilot-playbook/schema";
import { cn } from "@/lib/utils";

interface QuickVendorDrawerProps {
  open: boolean;
  onClose: () => void;
  defaultCategory?: VendorCategory;
  onSaved: (vendor: VendorRow) => void;
}

export function QuickVendorDrawer(props: QuickVendorDrawerProps) {
  if (!props.open) return null;

  return (
    <QuickVendorDrawerContent
      key={`vendor-${props.defaultCategory ?? "sabzi"}`}
      {...props}
    />
  );
}

function QuickVendorDrawerContent({
  open,
  onClose,
  defaultCategory = "sabzi",
  onSaved,
}: QuickVendorDrawerProps) {
  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [category, setCategory] =
    React.useState<VendorCategory>(defaultCategory);
  const [branchScope, setBranchScope] = React.useState<
    "SHOP_69" | "SHOP_118" | "BOTH"
  >(defaultCategory === "meat_118" ? "SHOP_118" : "BOTH");
  const [isSaving, setIsSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  function handleCategoryChange(nextCat: VendorCategory) {
    setCategory(nextCat);
    if (nextCat === "meat_118") {
      setBranchScope("SHOP_118");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setIsSaving(true);
    try {
      const res = await upsertQuickVendorAction({
        name,
        phone: phone || null,
        category,
        branch_scope: category === "meat_118" ? "SHOP_118" : branchScope,
      });

      if (!res.ok || !res.vendor) {
        setError(res.error ?? "Failed to save vendor.");
        return;
      }

      onSaved(res.vendor);
      onClose();
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <MobileDrawer
      open={open}
      onClose={onClose}
      title="Add / Assign Vendor"
      subtitle="Wire a WhatsApp number for 1-tap Buy Tomorrow orders."
      footer={
        <Button
          type="submit"
          form="quick-vendor-form"
          size="lg"
          className="w-full"
          disabled={isSaving}
        >
          {isSaving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.6} />
              <span>Saving Vendor...</span>
            </>
          ) : (
            "Save Vendor"
          )}
        </Button>
      }
    >
      <form id="quick-vendor-form" onSubmit={handleSubmit} className="space-y-4">
        {error ? (
          <div
            role="alert"
            className="rounded-xl border border-[#F3BDBD] bg-[#FEEBEB] px-3 py-2 text-xs font-medium text-[#991B1B]"
          >
            {error}
          </div>
        ) : null}

        <div className="rounded-2xl border border-[#E8D9C3] bg-white p-4 space-y-3.5">
          <div className="space-y-1.5">
            <label
              htmlFor="quick-vendor-name"
              className="block text-[11px] font-semibold uppercase tracking-[0.09em] text-[#6E5141]"
            >
              Vendor Name *
            </label>
            <Input
              id="quick-vendor-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Rajesh Sabzi"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="quick-vendor-phone"
              className="block text-[11px] font-semibold uppercase tracking-[0.09em] text-[#6E5141]"
            >
              WhatsApp Number
            </label>
            <Input
              id="quick-vendor-phone"
              type="tel"
              inputMode="numeric"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g., 9820012345"
              className="tabular-nums"
            />
          </div>
        </div>

        <div className="rounded-2xl border border-[#E8D9C3] bg-white p-4 space-y-3">
          <span className="block text-[11px] font-semibold uppercase tracking-[0.09em] text-[#6E5141]">
            Category *
          </span>
          <div className="grid grid-cols-2 gap-2">
            {VENDOR_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                aria-pressed={category === cat}
                onClick={() => handleCategoryChange(cat)}
                className={cn(
                  "min-h-10 rounded-xl border px-2.5 py-2 text-xs font-semibold text-left transition-all duration-150 active:scale-[0.98] cursor-pointer",
                  category === cat
                    ? "border-[#1F5E3B] bg-[#1F5E3B] text-white"
                    : "border-[#E8D9C3] bg-[#FBF6EE] text-[#6E5141]",
                )}
              >
                {VENDOR_CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-[#E8D9C3] bg-white p-4 space-y-2.5">
          <span className="block text-[11px] font-semibold uppercase tracking-[0.09em] text-[#6E5141]">
            Branch Scope
          </span>
          <div className="grid grid-cols-3 gap-2">
            {(["BOTH", "SHOP_69", "SHOP_118"] as const).map((sc) => {
              const disabled = category === "meat_118" && sc !== "SHOP_118";
              return (
                <button
                  key={sc}
                  type="button"
                  disabled={disabled}
                  onClick={() => setBranchScope(sc)}
                  className={cn(
                    "min-h-10 rounded-xl border px-2 text-xs font-semibold transition-all duration-150 active:scale-[0.98]",
                    branchScope === sc
                      ? "border-[#24150E] bg-[#24150E] text-white"
                      : "border-[#E8D9C3] bg-[#FBF6EE] text-[#6E5141]",
                    disabled
                      ? "opacity-40 cursor-not-allowed"
                      : "cursor-pointer",
                  )}
                >
                  {sc === "BOTH"
                    ? "Both"
                    : sc === "SHOP_69"
                      ? "Shop 69"
                      : "Shop 118"}
                </button>
              );
            })}
          </div>
          {category === "meat_118" ? (
            <p className="text-[11px] font-medium text-[#9B1C1C]">
              Meat &amp; Egg vendors are strictly locked to Shop 118.
            </p>
          ) : null}
        </div>
      </form>
    </MobileDrawer>
  );
}
