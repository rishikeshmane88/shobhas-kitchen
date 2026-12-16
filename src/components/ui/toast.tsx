"use client";

import * as React from "react";
import { AlertCircle, CheckCircle2, Info, RotateCcw, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type ToastVariant = "success" | "error" | "info";

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastOptions {
  message: string;
  variant?: ToastVariant;
  action?: ToastAction;
  durationMs?: number;
}

interface ToastItem extends Required<Pick<ToastOptions, "message" | "variant">> {
  id: string;
  action?: ToastAction;
}

interface ToastContextValue {
  show: (options: ToastOptions) => string;
  dismiss: (id: string) => void;
}

const ToastContext = React.createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<ToastItem[]>([]);
  const timersRef = React.useRef<Map<string, ReturnType<typeof setTimeout>>>(
    new Map(),
  );

  const dismiss = React.useCallback((id: string) => {
    const existing = timersRef.current.get(id);
    if (existing) {
      clearTimeout(existing);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const show = React.useCallback(
    (options: ToastOptions): string => {
      const id =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random()}`;
      const variant = options.variant ?? "info";
      const durationMs =
        options.durationMs ?? (variant === "error" ? 6500 : 4000);

      setToasts((prev) => {
        const next = [
          ...prev,
          { id, message: options.message, variant, action: options.action },
        ];
        if (next.length > 3) {
          const dropped = next.shift();
          if (dropped) {
            const droppedTimer = timersRef.current.get(dropped.id);
            if (droppedTimer) {
              clearTimeout(droppedTimer);
              timersRef.current.delete(dropped.id);
            }
          }
        }
        return next;
      });

      if (durationMs > 0) {
        const timer = setTimeout(() => {
          dismiss(id);
        }, durationMs);
        timersRef.current.set(id, timer);
      }

      return id;
    },
    [dismiss],
  );

  React.useEffect(() => {
    const map = timersRef.current;
    return () => {
      for (const timer of map.values()) {
        clearTimeout(timer);
      }
      map.clear();
    };
  }, []);

  const value = React.useMemo(() => ({ show, dismiss }), [show, dismiss]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-[26rem] -translate-x-1/2 flex-col gap-2 lg:bottom-6 lg:left-auto lg:right-6 lg:translate-x-0"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={cn(
              "pointer-events-auto flex items-center justify-between gap-2.5 rounded-2xl border px-3.5 py-2.5 text-xs font-medium shadow-[0_8px_24px_rgba(28,25,23,0.14)] backdrop-blur-md",
              t.variant === "success" &&
                "border-[#2B664E] bg-[#1F4D3A] text-white",
              t.variant === "error" &&
                "border-[#C24B4A] bg-[#A62C2B] text-white",
              t.variant === "info" &&
                "border-[#38332E] bg-[#1C1917] text-[#F7F5F0]",
            )}
          >
            <div className="flex min-w-0 items-center gap-2">
              {t.variant === "success" ? (
                <CheckCircle2
                  className="h-4 w-4 shrink-0 text-[#D3E4DC]"
                  strokeWidth={1.6}
                />
              ) : t.variant === "error" ? (
                <AlertCircle
                  className="h-4 w-4 shrink-0 text-[#F4D0D0]"
                  strokeWidth={1.6}
                />
              ) : (
                <Info
                  className="h-4 w-4 shrink-0 text-[#D6CFC2]"
                  strokeWidth={1.6}
                />
              )}
              <span className="break-words leading-snug">{t.message}</span>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {t.action ? (
                <button
                  type="button"
                  onClick={() => {
                    dismiss(t.id);
                    t.action?.onClick();
                  }}
                  className="inline-flex min-h-7 items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-white/25 cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" strokeWidth={1.6} />
                  <span>{t.action.label}</span>
                </button>
              ) : null}
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => dismiss(t.id)}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-white/75 hover:bg-white/15 hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" strokeWidth={1.6} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = React.useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within a ToastProvider.");
  }
  return ctx;
}

export async function runWithRetry<T extends { ok: boolean; error?: string }>(
  fn: () => Promise<T>,
  options: {
    toast: ToastContextValue;
    label: string;
    successMessage?: string;
  },
): Promise<T | null> {
  const { toast, label, successMessage } = options;
  try {
    const result = await fn();
    if (!result.ok) {
      toast.show({
        variant: "error",
        message: result.error ?? `${label} failed. Check network and retry.`,
        action: {
          label: "Retry",
          onClick: () => {
            void runWithRetry(fn, options);
          },
        },
      });
      return result;
    }
    if (successMessage) {
      toast.show({ variant: "success", message: successMessage });
    }
    return result;
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Network error — please retry.";
    toast.show({
      variant: "error",
      message: `${label}: ${msg}`,
      action: {
        label: "Retry",
        onClick: () => {
          void runWithRetry(fn, options);
        },
      },
    });
    return null;
  }
}
