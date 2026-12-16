"use client";

import * as React from "react";
import type { BranchUi, PaymentMode } from "@/features/money-vendors/schema";

export interface MoneyLoggerPrefill {
  tab?: "bill" | "handoff";
  vendorId?: string;
  branchUi?: BranchUi;
  paymentMode?: PaymentMode;
  amountRupees?: string;
}

interface MoneyLoggerContextValue {
  open: boolean;
  tab: "bill" | "handoff";
  prefill: MoneyLoggerPrefill | null;
  openLogger: (prefill?: MoneyLoggerPrefill) => void;
  closeLogger: () => void;
  setTab: (tab: "bill" | "handoff") => void;
}

const MoneyLoggerContext = React.createContext<MoneyLoggerContextValue | null>(
  null,
);

export function MoneyLoggerProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [open, setOpen] = React.useState(false);
  const [tab, setTab] = React.useState<"bill" | "handoff">("bill");
  const [prefill, setPrefill] = React.useState<MoneyLoggerPrefill | null>(null);

  const openLogger = React.useCallback((nextPrefill?: MoneyLoggerPrefill) => {
    setPrefill(nextPrefill ?? null);
    setTab(nextPrefill?.tab ?? "bill");
    setOpen(true);
  }, []);

  const closeLogger = React.useCallback(() => {
    setOpen(false);
  }, []);

  const value = React.useMemo(
    () => ({ open, tab, prefill, openLogger, closeLogger, setTab }),
    [open, tab, prefill, openLogger, closeLogger],
  );

  return (
    <MoneyLoggerContext.Provider value={value}>
      {children}
    </MoneyLoggerContext.Provider>
  );
}

export function useMoneyLogger(): MoneyLoggerContextValue {
  const ctx = React.useContext(MoneyLoggerContext);
  if (!ctx) {
    throw new Error("useMoneyLogger must be used inside MoneyLoggerProvider.");
  }
  return ctx;
}
