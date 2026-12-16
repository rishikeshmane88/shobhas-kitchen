"use client";

import * as React from "react";
import { Check, Copy, Download, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MobileDrawer } from "@/components/ui/drawer";
import type { DualBranchMenus } from "@/features/autopilot-playbook/engine";
import type { OperationalBranch } from "@/features/calendar-panchang/engine";
import {
  formatDailyMenuWhatsAppText,
  renderDailyMenuStatusPng,
} from "@/lib/pwa-whatsapp/menu-card";
import { cn } from "@/lib/utils";

interface ShareMenuCardDrawerProps {
  open: boolean;
  onClose: () => void;
  dualMenu: DualBranchMenus;
  initialBranch?: OperationalBranch;
}

export function ShareMenuCardDrawer(props: ShareMenuCardDrawerProps) {
  if (!props.open) return null;

  return (
    <ShareMenuCardContent
      key={`${props.dualMenu.date}-${props.initialBranch ?? "SHOP_69"}`}
      {...props}
    />
  );
}

function ShareMenuCardContent({
  open,
  onClose,
  dualMenu,
  initialBranch = "SHOP_69",
}: ShareMenuCardDrawerProps) {
  const [branch, setBranch] = React.useState<OperationalBranch>(initialBranch);
  const [pngDataUrl, setPngDataUrl] = React.useState<string | null>(null);
  const [pngBlob, setPngBlob] = React.useState<Blob | null>(null);
  const [pngFileName, setPngFileName] = React.useState<string>(
    `shobhas-kitchen-${initialBranch.toLowerCase()}-${dualMenu.date}.png`,
  );
  const [copied, setCopied] = React.useState(false);

  const resolvedMenu =
    branch === "SHOP_69" ? dualMenu.shop69 : dualMenu.shop118;

  const broadcastText = React.useMemo(
    () =>
      formatDailyMenuWhatsAppText({
        date: dualMenu.date,
        branch,
        resolvedMenu,
      }),
    [dualMenu.date, branch, resolvedMenu],
  );

  React.useEffect(() => {
    let cancelled = false;
    renderDailyMenuStatusPng({
      date: dualMenu.date,
      branch,
      resolvedMenu,
    })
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
  }, [dualMenu.date, branch, resolvedMenu]);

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
          title: "Shobha's Kitchen Today's Menu",
          text: broadcastText,
        });
      } else {
        await navigator.share({
          title: "Shobha's Kitchen Today's Menu",
          text: broadcastText,
        });
      }
    } catch {
      // Ignore user cancel
    }
  }

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(broadcastText)}`;

  return (
    <MobileDrawer
      open={open}
      onClose={onClose}
      title="Share Today's Menu"
      subtitle="1080×1920 editorial WhatsApp Status PNG + broadcast text"
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#EFECE4] p-1">
          <button
            type="button"
            aria-pressed={branch === "SHOP_69"}
            onClick={() => setBranch("SHOP_69")}
            className={cn(
              "min-h-10 rounded-lg px-2 text-xs font-semibold transition-all duration-150 active:scale-[0.98] cursor-pointer",
              branch === "SHOP_69"
                ? "bg-[#1F4D3A] text-white shadow-xs"
                : "text-[#6B655D]",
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
                ? "bg-[#8C3B2B] text-white shadow-xs"
                : "text-[#6B655D]",
            )}
          >
            Shop 118 (Veg &amp; NV)
          </button>
        </div>

        <div className="flex flex-col items-center gap-3 rounded-2xl border border-[#E6E0D4] bg-white p-3.5">
          {pngDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={pngDataUrl}
              alt={`WhatsApp Status menu card for ${branch}`}
              className="aspect-[9/16] w-52 rounded-2xl border border-[#E6E0D4] object-contain shadow-sm"
            />
          ) : (
            <div className="aspect-[9/16] w-52 animate-pulse rounded-2xl bg-[#EFECE4]" />
          )}

          <div className="flex w-full gap-2">
            {pngDataUrl ? (
              <a
                href={pngDataUrl}
                download={pngFileName}
                className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#1F4D3A] px-3 text-xs font-semibold text-white transition-all duration-150 hover:bg-[#173B2C] active:scale-[0.98]"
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
          <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#6B655D]">
            WhatsApp Broadcast Text
          </p>
          <pre className="whitespace-pre-wrap rounded-2xl border border-[#E6E0D4] bg-white p-3.5 text-xs leading-relaxed text-[#1C1917] font-sans">
            {broadcastText}
          </pre>

          <div className="grid grid-cols-2 gap-2">
            <Button type="button" variant="outline" onClick={handleCopyText}>
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-[#1F4D3A]" strokeWidth={1.6} />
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
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-[#D3E4DC] bg-[#EBF3EF] px-3 text-sm font-semibold text-[#1F4D3A] transition-all duration-150 hover:bg-[#DFECE5] active:scale-[0.98]"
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
