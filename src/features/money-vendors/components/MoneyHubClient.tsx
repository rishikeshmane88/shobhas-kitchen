"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Building2,
  CalendarCheck2,
  ChevronDown,
  ChevronUp,
  Image as ImageIcon,
  Landmark,
  MessageCircle,
  Plus,
  Trash2,
  UserCheck,
  Wallet,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { runWithRetry, useToast } from "@/components/ui/toast";
import { QuickVendorDrawer } from "@/features/autopilot-playbook/components/QuickVendorDrawer";
import { formatHumanDate } from "@/features/autopilot-playbook/engine";
import {
  restoreCashTransferAction,
  restoreMoneyTransactionAction,
  softDeleteCashTransferAction,
  softDeleteMoneyTransactionAction,
} from "@/features/money-vendors/actions";
import { useMoneyLogger } from "@/features/money-vendors/components/MoneyLoggerProvider";
import {
  buildPaymentReceiptWaUrl,
  formatPaiseToRupees,
  PAYMENT_MODE_LABELS,
  STAPLE_TAG_LABELS,
  type CashTransferRow,
  type FamilyCashCustodyViewRow,
  type MoneyTxnWithDisplay,
  type PaymentMode,
  type StapleTag,
  type VendorUdhariBalanceViewRow,
} from "@/features/money-vendors/schema";
import { cn } from "@/lib/utils";

interface MoneyHubClientProps {
  custodyBalances: FamilyCashCustodyViewRow[];
  vendorBalances: VendorUdhariBalanceViewRow[];
  recentTransfers: CashTransferRow[];
  recentTransactions: MoneyTxnWithDisplay[];
}

export function MoneyHubClient({
  custodyBalances,
  vendorBalances,
  recentTransfers,
  recentTransactions,
}: MoneyHubClientProps) {
  const router = useRouter();
  const toast = useToast();
  const { openLogger } = useMoneyLogger();

  const [expandedVendorId, setExpandedVendorId] = React.useState<string | null>(
    null,
  );
  const [quickVendorOpen, setQuickVendorOpen] = React.useState(false);
  const [lightboxUrl, setLightboxUrl] = React.useState<string | null>(null);

  const holderLabels = React.useMemo(() => {
    const map = new Map<string, string>();
    for (const row of custodyBalances) {
      if (row.holder_key && row.holder_label) {
        map.set(row.holder_key, row.holder_label);
      }
    }
    return map;
  }, [custodyBalances]);

  const txnsByVendor = React.useMemo(() => {
    const map = new Map<string, MoneyTxnWithDisplay[]>();
    for (const txn of recentTransactions) {
      if (!txn.vendor_id) continue;
      const list = map.get(txn.vendor_id) ?? [];
      list.push(txn);
      map.set(txn.vendor_id, list);
    }
    return map;
  }, [recentTransactions]);

  const sortedVendors = React.useMemo(() => {
    return [...vendorBalances].sort((a, b) => {
      const outA = a.outstanding_paise ?? 0;
      const outB = b.outstanding_paise ?? 0;
      if (outB !== outA) return outB - outA;
      return (a.name ?? "").localeCompare(b.name ?? "");
    });
  }, [vendorBalances]);

  const totalOutstandingPaise = React.useMemo(
    () =>
      vendorBalances.reduce((acc, v) => acc + (v.outstanding_paise ?? 0), 0),
    [vendorBalances],
  );

  async function handleSoftDeleteTxn(txnId: string) {
    const res = await runWithRetry(
      () => softDeleteMoneyTransactionAction(txnId),
      { toast, label: "Delete bill" },
    );
    if (res?.ok) {
      router.refresh();
      toast.show({
        variant: "info",
        message: "Bill archived (soft-deleted).",
        action: {
          label: "Undo",
          onClick: () => {
            void runWithRetry(() => restoreMoneyTransactionAction(txnId), {
              toast,
              label: "Restore bill",
              successMessage: "Bill restored.",
            }).then((r) => {
              if (r?.ok) router.refresh();
            });
          },
        },
      });
    }
  }

  async function handleSoftDeleteTransfer(transferId: string) {
    const res = await runWithRetry(
      () => softDeleteCashTransferAction(transferId),
      { toast, label: "Delete handoff" },
    );
    if (res?.ok) {
      router.refresh();
      toast.show({
        variant: "info",
        message: "Cash handoff archived (soft-deleted).",
        action: {
          label: "Undo",
          onClick: () => {
            void runWithRetry(() => restoreCashTransferAction(transferId), {
              toast,
              label: "Restore handoff",
              successMessage: "Cash handoff restored.",
            }).then((r) => {
              if (r?.ok) router.refresh();
            });
          },
        },
      });
    }
  }

  return (
    <div className="space-y-5">
      {/* Header + Add Vendor */}
      <div className="flex items-end justify-between gap-2">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#DF6A18]">
            ॥ शोभा च किचन ॥ · Money Rail &amp; Custody
          </p>
          <h1 className="font-serif mt-0.5 text-[24px] font-semibold leading-tight tracking-tight text-[#24150E] lg:text-[28px]">
            Cash &amp; Vendor Udhari
          </h1>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => setQuickVendorOpen(true)}
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={1.6} />
          <span>Add Vendor</span>
        </Button>
      </div>

      {/* Family Cash Custody Strip */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Wallet className="h-4 w-4 text-[#6E5141]" strokeWidth={1.6} />
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#6E5141]">
              Family Cash Custody
            </h2>
          </div>
          <button
            type="button"
            onClick={() => openLogger({ tab: "handoff" })}
            className="text-xs font-semibold text-[#A61C1C] hover:underline cursor-pointer"
          >
            + Log Handoff
          </button>
        </div>

        <div className="flex gap-2.5 overflow-x-auto pb-1 snap-x no-scrollbar md:grid md:grid-cols-2 lg:grid-cols-4 md:gap-3 md:overflow-visible md:pb-0">
          {custodyBalances.map((holder) => {
            const type = holder.holder_type ?? "owner";
            const net = holder.net_cash_paise ?? 0;
            return (
              <Card
                key={holder.holder_key ?? holder.holder_label}
                className="min-w-[154px] shrink-0 snap-start md:min-w-0"
              >
                <CardContent className="p-3.5 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#6E5141]">
                    {type === "owner" ? (
                      <UserCheck
                        className="h-3.5 w-3.5 text-[#1F5E3B]"
                        strokeWidth={1.6}
                      />
                    ) : type === "bank" ? (
                      <Landmark
                        className="h-3.5 w-3.5 text-[#6E5141]"
                        strokeWidth={1.6}
                      />
                    ) : (
                      <Building2
                        className="h-3.5 w-3.5 text-[#DF6A18]"
                        strokeWidth={1.6}
                      />
                    )}
                    <span className="truncate">{holder.holder_label}</span>
                  </div>
                  <p
                    className={cn(
                      "font-serif text-[22px] font-semibold leading-tight tabular-nums",
                      net < 0 ? "text-[#9C4E08]" : "text-[#24150E]",
                    )}
                  >
                    {formatPaiseToRupees(net)}
                  </p>
                  <p className="text-[10px] font-medium uppercase tracking-[0.07em] text-[#9E8271]">
                    {type === "counter"
                      ? "net logged · sales untracked"
                      : type === "bank"
                        ? "deposited total"
                        : "cash held"}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Responsive 2-Column Split: Ledger (left) + Audit & Handoffs (right) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        <aside className="order-1 lg:order-2 lg:col-span-5 space-y-4 lg:sticky lg:top-8">
          <Link
            href="/money/audit"
            className="flex items-center justify-between gap-3 rounded-2xl border border-[#4A291C] bg-[#2D1810] px-4 py-3.5 text-[#FBF6EE] shadow-[0_6px_18px_rgba(45,24,16,0.16)] transition-all duration-150 hover:bg-[#3A2016] active:scale-[0.98]"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#DF6A18] to-[#E5A01D] text-white shadow-xs">
                <CalendarCheck2 className="h-5 w-5" strokeWidth={1.6} />
              </span>
              <div>
                <p className="text-sm font-semibold text-[#FFF9F0]">
                  Sunday 10-Min Weekly Audit
                </p>
                <p className="text-[11px] font-medium text-[#F6C343]">
                  Shop 69 vs Shop 118 Net Profit &amp; Google Sheets sync
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-[#F6C343]" strokeWidth={1.6} />
          </Link>

          {recentTransfers.length > 0 ? (
            <Card>
              <CardContent className="p-4 space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#6E5141]">
                  Recent Cash Handoffs
                </p>
                <div className="divide-y divide-[#F2E7D6]">
                  {recentTransfers.map((tr) => (
                    <div
                      key={tr.id}
                      className="flex items-center justify-between gap-2 py-2.5 first:pt-0.5 last:pb-0"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[#24150E]">
                          {holderLabels.get(tr.from_holder) ?? tr.from_holder} →{" "}
                          {holderLabels.get(tr.to_holder) ?? tr.to_holder}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#9E8271] truncate tabular-nums">
                          {formatHumanDate(tr.transfer_date)}
                          {tr.note ? ` · ${tr.note}` : ""}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs font-semibold text-[#1F5E3B] tabular-nums">
                          {formatPaiseToRupees(tr.amount_paise)}
                        </span>
                        <button
                          type="button"
                          aria-label="Soft delete handoff"
                          onClick={() => handleSoftDeleteTransfer(tr.id)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#9E8271] transition-colors hover:bg-[#FEEBEB] hover:text-[#991B1B] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ) : null}
        </aside>

        {/* Vendor Directory & Udhari Ledger */}
        <section className="order-2 lg:order-1 lg:col-span-7 space-y-3">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#6E5141]">
              Vendor Directory &amp; Udhari
            </p>
            <p className="mt-0.5 text-xs text-[#6E5141]">
              Total payable:{" "}
              <span className="font-serif text-base font-semibold text-[#24150E] tabular-nums">
                {formatPaiseToRupees(totalOutstandingPaise)}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => openLogger({ tab: "bill" })}
            className="text-xs font-semibold text-[#1F5E3B] hover:underline cursor-pointer"
          >
            + Log Bill
          </button>
        </div>

        <div className="space-y-2.5">
          {sortedVendors.map((v) => {
            const vId = v.vendor_id ?? "";
            const outstanding = v.outstanding_paise ?? 0;
            const expanded = expandedVendorId === vId;
            const vendorTxns = txnsByVendor.get(vId) ?? [];
            const latestPayment =
              vendorTxns.find(
                (t) =>
                  t.payment_mode === "UDHARI_SETTLEMENT" ||
                  t.payment_mode === "CASH" ||
                  t.payment_mode === "UPI",
              ) ?? null;

            const waReceiptUrl = latestPayment
              ? buildPaymentReceiptWaUrl({
                  vendor: { name: v.name ?? "Vendor", phone: v.phone ?? null },
                  amountPaise: latestPayment.amount_paise,
                  mode: latestPayment.payment_mode as PaymentMode,
                  settlementVia:
                    latestPayment.settlement_via === "UPI" ? "UPI" : "CASH",
                  date: latestPayment.txn_date,
                  outstandingPaise: outstanding,
                })
              : null;

            return (
              <Card key={vId}>
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h3 className="text-sm font-semibold text-[#24150E]">
                          {v.name}
                        </h3>
                        {v.category === "meat_118" || v.is_non_veg ? (
                          <Badge variant="nonveg">Shop 118 Only</Badge>
                        ) : (
                          <Badge>{v.category}</Badge>
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#9E8271] tabular-nums">
                        {v.txn_count ?? 0} bills logged
                        {v.last_txn_date
                          ? ` · Last ${formatHumanDate(v.last_txn_date)}`
                          : ""}
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#9E8271]">
                        Udhari Due
                      </p>
                      <p
                        className={cn(
                          "font-serif text-[20px] font-semibold leading-tight tabular-nums",
                          outstanding > 0
                            ? "text-[#991B1B]"
                            : "text-[#1F5E3B]",
                        )}
                      >
                        {formatPaiseToRupees(outstanding)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant={outstanding > 0 ? "default" : "secondary"}
                      onClick={() =>
                        openLogger({
                          tab: "bill",
                          vendorId: vId,
                          branchUi:
                            v.branch_scope === "SHOP_118"
                              ? "SHOP_118"
                              : v.branch_scope === "SHOP_69"
                                ? "SHOP_69"
                                : "BOTH_COMMON",
                          paymentMode:
                            outstanding > 0 ? "UDHARI_SETTLEMENT" : "CASH",
                        })
                      }
                    >
                      {outstanding > 0 ? "Settle Udhari" : "Log Bill"}
                    </Button>

                    {waReceiptUrl ? (
                      <a
                        href={waReceiptUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#C9E4D2] bg-[#EBF5EE] px-3 text-xs font-semibold text-[#1F5E3B] transition-all duration-150 hover:bg-[#DCF0E2] active:scale-[0.98]"
                      >
                        <MessageCircle className="h-3.5 w-3.5" strokeWidth={1.6} />
                        <span>WA Receipt</span>
                      </a>
                    ) : null}

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedVendorId((prev) =>
                          prev === vId ? null : vId,
                        )
                      }
                      className="ml-auto inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-[#6E5141] hover:bg-[#F4EAD9] cursor-pointer tabular-nums"
                    >
                      <span>History ({vendorTxns.length})</span>
                      {expanded ? (
                        <ChevronUp className="h-4 w-4" strokeWidth={1.6} />
                      ) : (
                        <ChevronDown className="h-4 w-4" strokeWidth={1.6} />
                      )}
                    </button>
                  </div>

                  {expanded ? (
                    <div className="divide-y divide-[#F2E7D6] border-t border-[#F2E7D6] pt-2">
                      {vendorTxns.length === 0 ? (
                        <p className="py-2 text-center text-xs text-[#9E8271]">
                          No bills in the last 90 days.
                        </p>
                      ) : (
                        vendorTxns.map((txn) => (
                          <div
                            key={txn.id}
                            className="flex items-center justify-between gap-2 py-2.5 first:pt-1 last:pb-0"
                          >
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-xs font-semibold text-[#24150E] tabular-nums">
                                  {formatPaiseToRupees(txn.amount_paise)}
                                </span>
                                <Badge
                                  variant={
                                    txn.payment_mode === "CREDIT_UDHARI"
                                      ? "warning"
                                      : txn.payment_mode === "UDHARI_SETTLEMENT"
                                        ? "veg"
                                        : "default"
                                  }
                                >
                                  {
                                    PAYMENT_MODE_LABELS[
                                      txn.payment_mode as PaymentMode
                                    ]
                                  }
                                </Badge>
                                <Badge>{txn.branch}</Badge>
                                {txn.staple_tag ? (
                                  <Badge variant="upvas">
                                    {
                                      STAPLE_TAG_LABELS[
                                        txn.staple_tag as StapleTag
                                      ]
                                    }
                                  </Badge>
                                ) : null}
                              </div>
                              <p className="text-[11px] text-[#9E8271] truncate tabular-nums">
                                {formatHumanDate(txn.txn_date)}
                                {txn.note ? ` · ${txn.note}` : ""}
                              </p>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              {txn.signed_chit_url ? (
                                <button
                                  type="button"
                                  aria-label="View chit photo"
                                  onClick={() =>
                                    setLightboxUrl(txn.signed_chit_url ?? null)
                                  }
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E8D9C3] bg-[#FBF6EE] text-[#6E5141] transition-colors hover:text-[#24150E] cursor-pointer"
                                >
                                  <ImageIcon className="h-4 w-4" strokeWidth={1.6} />
                                </button>
                              ) : null}
                              <button
                                type="button"
                                aria-label="Soft delete bill"
                                onClick={() => handleSoftDeleteTxn(txn.id)}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#9E8271] transition-colors hover:bg-[#FEEBEB] hover:text-[#991B1B] cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>
      </div>

      <QuickVendorDrawer
        open={quickVendorOpen}
        onClose={() => setQuickVendorOpen(false)}
        onSaved={() => {
          router.refresh();
        }}
      />

      {lightboxUrl ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Vendor chit photo preview"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#24150E]/85 p-4 backdrop-blur-xs"
          onClick={() => setLightboxUrl(null)}
        >
          <button
            type="button"
            aria-label="Close photo preview"
            onClick={() => setLightboxUrl(null)}
            className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 cursor-pointer"
          >
            <X className="h-5 w-5" strokeWidth={1.6} />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={lightboxUrl}
            alt="Vendor chit proof"
            className="max-h-[85dvh] max-w-full rounded-2xl object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      ) : null}
    </div>
  );
}
