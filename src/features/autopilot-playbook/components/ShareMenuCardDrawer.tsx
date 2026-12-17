"use client";

import * as React from "react";
import { Check, Copy, Download, Share2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MobileDrawer } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { SegmentedTabs } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import type {
  DualBranchMenus,
  SpecialPosterPresetId,
} from "@/features/autopilot-playbook/engine";
import type { OperationalBranch } from "@/features/calendar-panchang/engine";
import {
  formatDailyMenuWhatsAppText,
  formatSpecialPosterWhatsAppText,
  renderDailyMenuStatusPng,
  renderSpecialPosterPng,
  SPECIAL_POSTER_PRESETS,
} from "@/lib/pwa-whatsapp/menu-card";
import { cn } from "@/lib/utils";

type DrawerMode = "daily" | "poster";

interface ShareMenuCardDrawerProps {
  open: boolean;
  onClose: () => void;
  dualMenu: DualBranchMenus;
  initialBranch?: OperationalBranch;
  initialMode?: DrawerMode;
  initialPosterPreset?: SpecialPosterPresetId;
}

export function ShareMenuCardDrawer(props: ShareMenuCardDrawerProps) {
  if (!props.open) return null;

  return (
    <ShareMenuCardContent
      key={`${props.dualMenu.date}-${props.initialBranch ?? "SHOP_69"}-${props.initialMode ?? "daily"}-${props.initialPosterPreset ?? "tuesday_puran_poli"}`}
      {...props}
    />
  );
}

function ShareMenuCardContent({
  open,
  onClose,
  dualMenu,
  initialBranch = "SHOP_69",
  initialMode = "daily",
  initialPosterPreset = "tuesday_puran_poli",
}: ShareMenuCardDrawerProps) {
  const [mode, setMode] = React.useState<DrawerMode>(initialMode);
  const [branch, setBranch] = React.useState<OperationalBranch>(initialBranch);

  const [presetId, setPresetId] =
    React.useState<SpecialPosterPresetId>(initialPosterPreset);
  const basePreset = SPECIAL_POSTER_PRESETS[presetId];
  const [posterTitle, setPosterTitle] = React.useState(basePreset.title);
  const [posterPrice, setPosterPrice] = React.useState(basePreset.priceTag);
  const [posterTiming, setPosterTiming] = React.useState(basePreset.timing);
  const [posterItemsText, setPosterItemsText] = React.useState(
    basePreset.items.join("\n"),
  );

  const [pngDataUrl, setPngDataUrl] = React.useState<string | null>(null);
  const [pngBlob, setPngBlob] = React.useState<Blob | null>(null);
  const [pngFileName, setPngFileName] = React.useState<string>(
    `shobhas-kitchen-${initialBranch.toLowerCase()}-${dualMenu.date}.png`,
  );
  const [copied, setCopied] = React.useState(false);

  function handleSelectPreset(nextId: SpecialPosterPresetId) {
    const p = SPECIAL_POSTER_PRESETS[nextId];
    setPresetId(nextId);
    setPosterTitle(p.title);
    setPosterPrice(p.priceTag);
    setPosterTiming(p.timing);
    setPosterItemsText(p.items.join("\n"));
  }

  const resolvedMenu =
    branch === "SHOP_69" ? dualMenu.shop69 : dualMenu.shop118;

  const posterInput = React.useMemo(
    () => ({
      presetId,
      marathiBadge: SPECIAL_POSTER_PRESETS[presetId].marathiBadge,
      title: posterTitle.trim() || SPECIAL_POSTER_PRESETS[presetId].title,
      priceTag: posterPrice.trim() || SPECIAL_POSTER_PRESETS[presetId].priceTag,
      timing: posterTiming.trim() || SPECIAL_POSTER_PRESETS[presetId].timing,
      branchLine: SPECIAL_POSTER_PRESETS[presetId].branchLine,
      items: posterItemsText
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean),
      accentColor: SPECIAL_POSTER_PRESETS[presetId].accentColor,
    }),
    [presetId, posterTitle, posterPrice, posterTiming, posterItemsText],
  );

  const broadcastText = React.useMemo(
    () =>
      mode === "daily"
        ? formatDailyMenuWhatsAppText({
            date: dualMenu.date,
            branch,
            resolvedMenu,
          })
        : formatSpecialPosterWhatsAppText(posterInput),
    [mode, dualMenu.date, branch, resolvedMenu, posterInput],
  );

  React.useEffect(() => {
    let cancelled = false;
    const renderPromise =
      mode === "daily"
        ? renderDailyMenuStatusPng({
            date: dualMenu.date,
            branch,
            resolvedMenu,
          })
        : renderSpecialPosterPng(posterInput);

    renderPromise
      .then((result) => {
        if (cancelled) return;
        setPngDataUrl(result.dataUrl);
        setPngBlob(result.blob);
        setPngFileName(result.fileName);
      })
      .catch(() => {
        if (!cancelled) {
          setPngDataUrl(null);
          setPngBlob(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [mode, dualMenu.date, branch, resolvedMenu, posterInput]);

  async function handleCopyText() {
    try {
      await navigator.clipboard.writeText(broadcastText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard may be blocked in insecure contexts
    }
  }

  async function handleNativeShare() {
    if (!pngBlob || typeof navigator === "undefined" || !navigator.share) {
      return;
    }
    const file = new File([pngBlob], pngFileName, { type: "image/png" });
    try {
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          files: [file],
          title:
            mode === "daily"
              ? "Shobha's Kitchen Today's Menu"
              : posterInput.title,
          text: broadcastText,
        });
      } else {
        await navigator.share({
          title:
            mode === "daily"
              ? "Shobha's Kitchen Today's Menu"
              : posterInput.title,
          text: broadcastText,
        });
      }
    } catch {
      // Ignore user cancel
    }
  }

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(broadcastText)}`;
  const presetList = Object.values(SPECIAL_POSTER_PRESETS);

  return (
    <MobileDrawer
      open={open}
      onClose={onClose}
      title={mode === "daily" ? "Share Today's Menu" : "Special Promo Poster"}
      subtitle="1080×1920 WhatsApp Status & Instagram Story PNG + broadcast text"
    >
      <div className="space-y-4">
        <SegmentedTabs
          value={mode}
          onChange={setMode}
          options={[
            { value: "daily", label: "Daily Menu" },
            { value: "poster", label: "Special Poster" },
          ]}
        />

        {mode === "daily" ? (
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#F4EAD9] p-1">
            <button
              type="button"
              aria-pressed={branch === "SHOP_69"}
              onClick={() => setBranch("SHOP_69")}
              className={cn(
                "min-h-10 rounded-lg px-2 text-xs font-semibold transition-all duration-150 active:scale-[0.98] cursor-pointer",
                branch === "SHOP_69"
                  ? "bg-[#1F5E3B] text-white shadow-xs"
                  : "text-[#6E5141]",
              )}
            >
              Shop 69 (Pure Veg)
            </button>
            <button
              type="button"
              aria-pressed={branch === "SHOP_118"}
              onClick={() => setBranch("SHOP_118")}
              className={cn(
                "min-h-10 rounded-lg px-2 text-xs font-semibold transition-all duration-150 active:scale-[0.98] cursor-pointer",
                branch === "SHOP_118"
                  ? "bg-[#9B1C1C] text-white shadow-xs"
                  : "text-[#6E5141]",
              )}
            >
              Shop 118 (Veg &amp; NV)
            </button>
          </div>
        ) : (
          <div className="space-y-3 rounded-2xl border border-[#E8D9C3] bg-white p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#DF6A18]">
              <Sparkles className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span>Signature Templates</span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {presetList.map((preset) => {
                const active = preset.id === presetId;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset.id)}
                    className={cn(
                      "min-h-8 rounded-full border px-3 text-xs font-semibold transition-all duration-150 cursor-pointer",
                      active
                        ? "border-[#A61C1C] bg-[#A61C1C] text-white"
                        : "border-[#E8D9C3] bg-[#FBF6EE] text-[#6E5141] hover:text-[#24150E]",
                    )}
                  >
                    {preset.shortLabel}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2 space-y-1">
                <label className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#6E5141]">
                  Poster Title
                </label>
                <Input
                  value={posterTitle}
                  onChange={(e) => setPosterTitle(e.target.value)}
                  className="min-h-9 h-9 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#6E5141]">
                  Price
                </label>
                <Input
                  value={posterPrice}
                  onChange={(e) => setPosterPrice(e.target.value)}
                  className="min-h-9 h-9 text-xs tabular-nums"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#6E5141]">
                Timing / Offer Note
              </label>
              <Input
                value={posterTiming}
                onChange={(e) => setPosterTiming(e.target.value)}
                className="min-h-9 h-9 text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#6E5141]">
                Included Items (1 per line)
              </label>
              <Textarea
                value={posterItemsText}
                onChange={(e) => setPosterItemsText(e.target.value)}
                rows={3}
                className="min-h-16 text-xs"
              />
            </div>
          </div>
        )}

        <div className="flex flex-col items-center gap-3 rounded-2xl border border-[#E8D9C3] bg-white p-3.5">
          {pngDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={pngDataUrl}
              alt={`WhatsApp Status ${mode === "daily" ? branch : presetId} card`}
              className="aspect-[9/16] w-52 rounded-2xl border border-[#E8D9C3] object-contain shadow-sm"
            />
          ) : (
            <div className="aspect-[9/16] w-52 animate-pulse rounded-2xl bg-[#F4EAD9]" />
          )}

          <div className="flex w-full gap-2">
            {pngDataUrl ? (
              <a
                href={pngDataUrl}
                download={pngFileName}
                className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#A61C1C] px-3 text-xs font-semibold text-white transition-all duration-150 hover:bg-[#881515] active:scale-[0.98]"
              >
                <Download className="h-4 w-4" strokeWidth={1.6} />
                <span>Download PNG</span>
              </a>
            ) : null}
            <Button
              type="button"
              variant="secondary"
              className="flex-1"
              onClick={handleNativeShare}
              disabled={!pngBlob}
            >
              <Share2 className="h-4 w-4" strokeWidth={1.6} />
              <span>Share</span>
            </Button>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#6E5141]">
            WhatsApp Broadcast Text
          </p>
          <pre className="whitespace-pre-wrap rounded-2xl border border-[#E8D9C3] bg-white p-3.5 text-xs leading-relaxed text-[#24150E] font-sans">
            {broadcastText}
          </pre>

          <div className="grid grid-cols-2 gap-2">
            <Button type="button" variant="outline" onClick={handleCopyText}>
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-[#1F5E3B]" strokeWidth={1.6} />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" strokeWidth={1.6} />
                  <span>Copy Text</span>
                </>
              )}
            </Button>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-[#C9E4D2] bg-[#EBF5EE] px-3 text-sm font-semibold text-[#1F5E3B] transition-all duration-150 hover:bg-[#DCF0E2] active:scale-[0.98]"
            >
              <Share2 className="h-4 w-4" strokeWidth={1.6} />
              <span>WhatsApp</span>
            </a>
          </div>
        </div>
      </div>
    </MobileDrawer>
  );
}
