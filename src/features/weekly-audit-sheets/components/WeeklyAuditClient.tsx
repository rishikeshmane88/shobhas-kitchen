"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  CloudOff,
  FileSpreadsheet,
  Loader2,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { runWithRetry, useToast } from "@/components/ui/toast";
import { formatHumanDate } from "@/features/autopilot-playbook/engine";
import { parseUtcDateMs } from "@/features/calendar-panchang/engine";
import {
  formatPaisePlainDecimal,
  formatPaiseToRupees,
  parseRupeesToPaise,
} from "@/features/money-vendors/schema";
import {
  resyncWeeklyAuditAction,
  restoreWeeklyAuditAction,
  saveWeeklyAuditAction,
  softDeleteWeeklyAuditAction,
} from "@/features/weekly-audit-sheets/actions";
import {
  calculateWeeklyBranchAudit,
  listRecentWeeks,
  type LeakTxn,
} from "@/features/weekly-audit-sheets/engine";
import type { WeeklyAuditRow } from "@/features/weekly-audit-sheets/schema";
import type { SheetsSyncResult } from "@/lib/sheets/sync";
import { cn } from "@/lib/utils";

interface WeeklyAuditClientProps {
  todayIst: string;
  transactions: LeakTxn[];
  savedAudits: WeeklyAuditRow[];
  sheetsConfigured: boolean;
}

export function WeeklyAuditClient({
  todayIst,
  transactions,
  savedAudits,
  sheetsConfigured,
}: WeeklyAuditClientProps) {
  const router = useRouter();
  const toast = useToast();

  const weekOptions = React.useMemo(
    () => listRecentWeeks(todayIst, 8),
    [todayIst],
  );
  const [selectedWeek, setSelectedWeek] = React.useState(weekOptions[0]);

  const savedByWeek = React.useMemo(() => {
    const map = new Map<
      string,
      { SHOP_69?: WeeklyAuditRow; SHOP_118?: WeeklyAuditRow }
    >();
    for (const row of savedAudits) {
      const entry = map.get(row.week_start_date) ?? {};
      if (row.branch === "SHOP_69") entry.SHOP_69 = row;
      if (row.branch === "SHOP_118") entry.SHOP_118 = row;
      map.set(row.week_start_date, entry);
    }
    return map;
  }, [savedAudits]);

  const initialWeekPair = savedByWeek.get(weekOptions[0]);
  const [shop69Cash, setShop69Cash] = React.useState(() =>
    initialWeekPair?.SHOP_69
      ? formatPaisePlainDecimal(initialWeekPair.SHOP_69.cash_total_paise)
      : "",
  );
  const [shop69Upi, setShop69Upi] = React.useState(() =>
    initialWeekPair?.SHOP_69
      ? formatPaisePlainDecimal(initialWeekPair.SHOP_69.upi_total_paise)
      : "",
  );
  const [shop118Cash, setShop118Cash] = React.useState(() =>
    initialWeekPair?.SHOP_118
      ? formatPaisePlainDecimal(initialWeekPair.SHOP_118.cash_total_paise)
      : "",
  );
  const [shop118Upi, setShop118Upi] = React.useState(() =>
    initialWeekPair?.SHOP_118
      ? formatPaisePlainDecimal(initialWeekPair.SHOP_118.upi_total_paise)
      : "",
  );

  const [saving, setSaving] = React.useState(false);
  const [resyncingWeek, setResyncingWeek] = React.useState<string | null>(null);
  const [lastSync, setLastSync] = React.useState<SheetsSyncResult | null>(null);

  function handleWeekChange(nextWeek: string) {
    setSelectedWeek(nextWeek);
    const existing = savedByWeek.get(nextWeek);
    setShop69Cash(
      existing?.SHOP_69
        ? formatPaisePlainDecimal(existing.SHOP_69.cash_total_paise)
        : "",
    );
    setShop69Upi(
      existing?.SHOP_69
        ? formatPaisePlainDecimal(existing.SHOP_69.upi_total_paise)
        : "",
    );
    setShop118Cash(
      existing?.SHOP_118
        ? formatPaisePlainDecimal(existing.SHOP_118.cash_total_paise)
        : "",
    );
    setShop118Upi(
      existing?.SHOP_118
        ? formatPaisePlainDecimal(existing.SHOP_118.upi_total_paise)
        : "",
    );
  }

  const parsed69Cash =
    parseRupeesToPaise(shop69Cash || "0", { allowZero: true }) ?? 0;
  const parsed69Upi =
    parseRupeesToPaise(shop69Upi || "0", { allowZero: true }) ?? 0;
  const parsed118Cash =
    parseRupeesToPaise(shop118Cash || "0", { allowZero: true }) ?? 0;
  const parsed118Upi =
    parseRupeesToPaise(shop118Upi || "0", { allowZero: true }) ?? 0;

  const preview = React.useMemo(
    () =>
      calculateWeeklyBranchAudit({
        cashPaise: { SHOP_69: parsed69Cash, SHOP_118: parsed118Cash },
        upiPaise: { SHOP_69: parsed69Upi, SHOP_118: parsed118Upi },
        transactions,
        weekStart: selectedWeek,
      }),
    [
      parsed69Cash,
      parsed69Upi,
      parsed118Cash,
      parsed118Upi,
      transactions,
      selectedWeek,
    ],
  );

  function formatWeekLabel(monday: string): string {
    const sunday = new Date(parseUtcDateMs(monday) + 6 * 86_400_000)
      .toISOString()
      .slice(0, 10);
    return `${formatHumanDate(monday)} – ${formatHumanDate(sunday)}`;
  }

  async function handleSaveAudit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await runWithRetry(
        () =>
          saveWeeklyAuditAction({
            week_start: selectedWeek,
            shop69CashPaise: parsed69Cash,
            shop69UpiPaise: parsed69Upi,
            shop118CashPaise: parsed118Cash,
            shop118UpiPaise: parsed118Upi,
          }),
        {
          toast,
          label: "Save Sunday audit",
          successMessage: "Weekly Branch Audit saved.",
        },
      );

      if (res?.ok) {
        if (res.sync) setLastSync(res.sync);
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleResync(weekStart: string) {
    setResyncingWeek(weekStart);
    try {
      const res = await runWithRetry(
        () => resyncWeeklyAuditAction(weekStart),
        { toast, label: "Google Sheets sync" },
      );
      if (res?.ok && res.sync) {
        setLastSync(res.sync);
        if (res.sync.ok) {
          toast.show({
            variant: "success",
            message: "Synced weekly audit & vendor balances to Google Sheets.",
          });
        }
        router.refresh();
      }
    } finally {
      setResyncingWeek(null);
    }
  }

  async function handleSoftDeleteAudit(weekStart: string) {
    const res = await runWithRetry(
      () => softDeleteWeeklyAuditAction(weekStart),
      { toast, label: "Archive weekly audit" },
    );
    if (res?.ok) {
      router.refresh();
      toast.show({
        variant: "info",
        message: `Archived audit for week ${weekStart}.`,
        action: {
          label: "Undo",
          onClick: () => {
            void runWithRetry(() => restoreWeeklyAuditAction(weekStart), {
              toast,
              label: "Restore weekly audit",
              successMessage: "Weekly audit restored.",
            }).then((r) => {
              if (r?.ok) router.refresh();
            });
          },
        },
      });
    }
  }

  const currentWeekSaved = savedByWeek.get(selectedWeek);
  const currentSyncedAt =
    currentWeekSaved?.SHOP_69?.sheets_synced_at ??
    currentWeekSaved?.SHOP_118?.sheets_synced_at ??
    null;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-2">
        <Link
          href="/money"
          className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[#E8D9C3] bg-white px-3 text-xs font-semibold text-[#24150E] transition-all duration-150 hover:bg-[#FBF6EE] active:scale-[0.98]"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.6} />
          <span>Money</span>
        </Link>

        {!sheetsConfigured ? (
          <Badge variant="warning">
            <CloudOff className="h-3 w-3" strokeWidth={1.6} />
            <span>Configure Google Sheets Env Vars</span>
          </Badge>
        ) : lastSync?.ok || currentSyncedAt ? (
          <Badge variant="veg">
            <CheckCircle2 className="h-3 w-3" strokeWidth={1.6} />
            <span>Sheets Synced</span>
          </Badge>
        ) : lastSync && !lastSync.ok ? (
          <Badge variant="danger">
            <span>Sheets Sync Failed</span>
          </Badge>
        ) : (
          <Badge variant="info">
            <FileSpreadsheet className="h-3 w-3" strokeWidth={1.6} />
            <span>Sheets Ready</span>
          </Badge>
        )}
      </div>

      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#6E5141]">
          Sunday 10-Min Audit
        </p>
        <h1 className="font-serif mt-0.5 text-[24px] font-semibold leading-tight tracking-tight text-[#24150E]">
          Weekly Branch Profit
        </h1>
        <p className="mt-1 text-xs leading-relaxed text-[#6E5141]">
          Enter Cash &amp; UPI collected per shop. Fixed rent (₹1,32,000/mo) and
          50/50 common expenses prorate automatically.
        </p>
      </div>

      <form
        onSubmit={handleSaveAudit}
        className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start"
      >
        <div className="space-y-4 lg:col-span-7">
          <Card>
          <CardContent className="p-4 space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="audit-week-select"
                className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#6E5141]"
              >
                <Calendar className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span>Audit Week (Mon–Sun)</span>
              </label>
              <select
                id="audit-week-select"
                value={selectedWeek}
                onChange={(e) => handleWeekChange(e.target.value)}
                className="w-full min-h-11 rounded-xl border border-[#E8D9C3] bg-[#FBF6EE] px-3 text-xs font-semibold text-[#24150E] tabular-nums"
              >
                {weekOptions.map((wk) => (
                  <option key={wk} value={wk}>
                    {formatWeekLabel(wk)}
                    {savedByWeek.has(wk) ? " (Saved)" : ""}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3 border-t border-[#F2E7D6] pt-3.5">
              <div className="space-y-2.5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#1F5E3B]">
                  Shop 69 · Pure Veg
                </p>
                <div className="space-y-1">
                  <label
                    htmlFor="audit-s69-cash"
                    className="block text-[10px] font-semibold uppercase tracking-wide text-[#6E5141]"
                  >
                    Weekly Cash (₹)
                  </label>
                  <Input
                    id="audit-s69-cash"
                    type="text"
                    inputMode="decimal"
                    placeholder="85000"
                    value={shop69Cash}
                    onChange={(e) => setShop69Cash(e.target.value)}
                    className="min-h-10 bg-[#FBF6EE] text-sm font-semibold tabular-nums"
                  />
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="audit-s69-upi"
                    className="block text-[10px] font-semibold uppercase tracking-wide text-[#6E5141]"
                  >
                    Weekly UPI (₹)
                  </label>
                  <Input
                    id="audit-s69-upi"
                    type="text"
                    inputMode="decimal"
                    placeholder="65000"
                    value={shop69Upi}
                    onChange={(e) => setShop69Upi(e.target.value)}
                    className="min-h-10 bg-[#FBF6EE] text-sm font-semibold tabular-nums"
                  />
                </div>
              </div>

              <div className="space-y-2.5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#9B1C1C]">
                  Shop 118 · Veg + NV
                </p>
                <div className="space-y-1">
                  <label
                    htmlFor="audit-s118-cash"
                    className="block text-[10px] font-semibold uppercase tracking-wide text-[#6E5141]"
                  >
                    Weekly Cash (₹)
                  </label>
                  <Input
                    id="audit-s118-cash"
                    type="text"
                    inputMode="decimal"
                    placeholder="120000"
                    value={shop118Cash}
                    onChange={(e) => setShop118Cash(e.target.value)}
                    className="min-h-10 bg-[#FBF6EE] text-sm font-semibold tabular-nums"
                  />
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="audit-s118-upi"
                    className="block text-[10px] font-semibold uppercase tracking-wide text-[#6E5141]"
                  >
                    Weekly UPI (₹)
                  </label>
                  <Input
                    id="audit-s118-upi"
                    type="text"
                    inputMode="decimal"
                    placeholder="95000"
                    value={shop118Upi}
                    onChange={(e) => setShop118Upi(e.target.value)}
                    className="min-h-10 bg-[#FBF6EE] text-sm font-semibold tabular-nums"
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

          <Button type="submit" size="lg" className="w-full" disabled={saving}>
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.6} />
                <span>Saving &amp; Syncing...</span>
              </>
            ) : (
              <>
                <FileSpreadsheet className="h-4 w-4" strokeWidth={1.6} />
                <span>Save Audit &amp; Sync Sheets</span>
              </>
            )}
          </Button>

          {lastSync && !lastSync.configured ? (
            <div className="rounded-xl border border-[#F5D594] bg-[#FEF4DF] px-3.5 py-2.5 text-[11px] leading-relaxed text-[#9C4E08]">
              Audit saved to Supabase! To enable Google Sheets backup, configure{" "}
              <code>GOOGLE_SHEETS_CLIENT_EMAIL</code>,{" "}
              <code>GOOGLE_SHEETS_PRIVATE_KEY</code>, and{" "}
              <code>GOOGLE_SHEETS_SPREADSHEET_ID</code> in{" "}
              <code>.env.local</code>.
            </div>
          ) : lastSync?.error ? (
            <div className="rounded-xl border border-[#F3BDBD] bg-[#FEEBEB] px-3.5 py-2.5 text-[11px] text-[#991B1B]">
              Audit saved to Supabase, but Google Sheets sync returned:{" "}
              {lastSync.error}
            </div>
          ) : null}
        </div>

        {/* Two-Column Comparison Card + Combined Net Profit */}
        <div className="space-y-4 lg:col-span-5 lg:sticky lg:top-8">
          <Card>
          <div className="grid grid-cols-2 divide-x divide-[#F2E7D6]">
            {(
              [
                { key: "SHOP_69", label: "Shop 69", data: preview.SHOP_69 },
                { key: "SHOP_118", label: "Shop 118", data: preview.SHOP_118 },
              ] as const
            ).map(({ key, label, data }) => (
              <div key={key} className="p-4 space-y-2.5">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6E5141]">
                    {label}
                  </p>
                  <p
                    className={cn(
                      "font-serif mt-0.5 text-[21px] font-semibold leading-tight tabular-nums",
                      data.netProfitPaise >= 0
                        ? "text-[#1F5E3B]"
                        : "text-[#991B1B]",
                    )}
                  >
                    {formatPaiseToRupees(data.netProfitPaise)}
                  </p>
                </div>

                <div className="space-y-1 border-t border-[#F2E7D6] pt-2 text-[11px] text-[#6E5141] tabular-nums">
                  <div className="flex justify-between gap-1">
                    <span>Revenue</span>
                    <span className="font-semibold text-[#24150E]">
                      {formatPaiseToRupees(data.revenuePaise)}
                    </span>
                  </div>
                  <div className="flex justify-between gap-1">
                    <span>Direct Bills</span>
                    <span>−{formatPaiseToRupees(data.directSpendPaise)}</span>
                  </div>
                  <div className="flex justify-between gap-1">
                    <span>50% Common</span>
                    <span>−{formatPaiseToRupees(data.commonSharePaise)}</span>
                  </div>
                  <div className="flex justify-between gap-1">
                    <span>7d Rent</span>
                    <span>−{formatPaiseToRupees(data.fixedRentSharePaise)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="border-[#24150E] bg-[#24150E] text-[#FBF6EE]">
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#DEC9AB]">
                Combined Weekly Net Profit
              </p>
              <p className="mt-0.5 text-xs text-[#9E8271] tabular-nums">
                Rent share:{" "}
                {formatPaiseToRupees(preview.combined.fixedRentSharePaise)} / wk
              </p>
            </div>
            <p
              className={cn(
                "font-serif text-[24px] font-semibold tabular-nums",
                preview.combined.netProfitPaise >= 0
                  ? "text-[#C9E4D2]"
                  : "text-[#F3BDBD]",
              )}
            >
              {formatPaiseToRupees(preview.combined.netProfitPaise)}
            </p>
          </CardContent>
        </Card>
        </div>
      </form>

      {/* Past Saved Audits */}
      {savedByWeek.size > 0 ? (
        <section className="space-y-2.5 pt-1">
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#6E5141]">
            Saved Weekly Audits
          </h2>
          <Card>
            <CardContent className="p-4 divide-y divide-[#F2E7D6]">
              {Array.from(savedByWeek.entries()).map(([wk, pair]) => {
                const netCombined =
                  (pair.SHOP_69?.net_profit_paise ?? 0) +
                  (pair.SHOP_118?.net_profit_paise ?? 0);
                const syncedAt =
                  pair.SHOP_69?.sheets_synced_at ??
                  pair.SHOP_118?.sheets_synced_at;
                return (
                  <div
                    key={wk}
                    className="flex items-center justify-between gap-2 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#24150E] truncate tabular-nums">
                        {formatWeekLabel(wk)}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#6E5141] tabular-nums">
                        69:{" "}
                        {formatPaiseToRupees(
                          pair.SHOP_69?.net_profit_paise ?? 0,
                        )}{" "}
                        · 118:{" "}
                        {formatPaiseToRupees(
                          pair.SHOP_118?.net_profit_paise ?? 0,
                        )}
                      </p>
                      <p className="mt-0.5 text-[10px] text-[#9E8271] tabular-nums">
                        {syncedAt
                          ? `Synced ${syncedAt.slice(0, 10)}`
                          : "Local Supabase only"}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={cn(
                          "font-serif text-sm font-semibold tabular-nums",
                          netCombined >= 0
                            ? "text-[#1F5E3B]"
                            : "text-[#991B1B]",
                        )}
                      >
                        {formatPaiseToRupees(netCombined)}
                      </span>
                      <button
                        type="button"
                        aria-label="Re-sync week to Sheets"
                        disabled={resyncingWeek === wk}
                        onClick={() => handleResync(wk)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E8D9C3] bg-[#FBF6EE] text-[#6E5141] transition-colors hover:text-[#24150E] cursor-pointer"
                      >
                        <RefreshCw
                          className={cn(
                            "h-3.5 w-3.5",
                            resyncingWeek === wk && "animate-spin",
                          )}
                          strokeWidth={1.6}
                        />
                      </button>
                      <button
                        type="button"
                        aria-label="Archive week audit"
                        onClick={() => handleSoftDeleteAudit(wk)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#9E8271] transition-colors hover:bg-[#FEEBEB] hover:text-[#991B1B] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </section>
      ) : null}
    </div>
  );
}
