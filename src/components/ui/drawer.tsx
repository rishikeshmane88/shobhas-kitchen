"use client";

import * as React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface MobileDrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}

export function MobileDrawer({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  className,
}: MobileDrawerProps) {
  React.useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#1C1917]/40 backdrop-blur-[2px] md:items-center md:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={cn(
          "flex max-h-[92dvh] w-full max-w-md flex-col rounded-t-3xl bg-[#F7F5F0] shadow-[0_-12px_36px_rgba(28,25,23,0.14)] animate-in slide-in-from-bottom duration-200 md:max-h-[86dvh] md:max-w-xl md:rounded-3xl md:border md:border-[#E6E0D4] md:shadow-[0_24px_64px_rgba(28,25,23,0.16)] md:overflow-hidden",
          className,
        )}
      >
        <div className="border-b border-[#E6E0D4] px-5 pb-3.5 pt-2.5 md:pt-4">
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#D6CFC2] md:hidden" />
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-serif text-[20px] font-semibold leading-snug tracking-tight text-[#1C1917] truncate">
                {title}
              </h2>
              {subtitle ? (
                <p className="mt-0.5 text-xs text-[#6B655D]">{subtitle}</p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close drawer"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E6E0D4] bg-white text-[#6B655D] transition-all duration-150 hover:text-[#1C1917] active:scale-95 cursor-pointer"
            >
              <X className="h-4 w-4" strokeWidth={1.6} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>

        {footer ? (
          <div className="border-t border-[#E6E0D4] bg-white px-5 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] md:pb-4">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}
