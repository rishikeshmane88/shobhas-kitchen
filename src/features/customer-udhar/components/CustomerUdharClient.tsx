"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  MessageCircle,
  Plus,
  Search,
  Trash2,
  UserPlus,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MobileDrawer } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { runWithRetry, useToast } from "@/components/ui/toast";
import { formatHumanDate } from "@/features/autopilot-playbook/engine";
import {
  addCustomerUdharEntryAction,
  restoreCustomerUdharEntryAction,
  softDeleteCustomerUdharEntryAction,
  upsertUdharCustomerAction,
} from "@/features/customer-udhar/actions";
import { computeCustomerFifoLedger } from "@/features/customer-udhar/engine";
import {
  buildCustomerUdharReminderWaUrl,
  CUSTOMER_BRANCHES,
  type CustomerBranch,
  type CustomerUdharBalanceViewRow,
  type CustomerUdharEntryRow,
  type UdharEntryType,
} from "@/features/customer-udhar/schema";
import {
  formatPaiseToRupees,
  parseRupeesToPaise,
} from "@/features/money-vendors/schema";
import { cn } from "@/lib/utils";

interface CustomerUdharClientProps {
  todayIst: string;
  initialBalances: CustomerUdharBalanceViewRow[];
  initialEntries: CustomerUdharEntryRow[];
}

export function CustomerUdharClient({
  todayIst,
  initialBalances,
  initialEntries,
}: CustomerUdharClientProps) {
  const router = useRouter();
  const toast = useToast();

  const [balances, setBalances] =
    React.useState<CustomerUdharBalanceViewRow[]>(initialBalances);
  const [entries, setEntries] =
    React.useState<CustomerUdharEntryRow[]>(initialEntries);
  const [search, setSearch] = React.useState("");
  const [expandedId, setExpandedId] = React.useState<string | null>(null);

  // Add customer drawer
  const [custOpen, setCustOpen] = React.useState(false);
  const [cName, setCName] = React.useState("");
  const [cPhone, setCPhone] = React.useState("");
  const [cBranch, setCBranch] = React.useState<CustomerBranch>("SHOP_69");
  const [cNote, setCNote] = React.useState("");
  const [savingCust, setSavingCust] = React.useState(false);

  // Add entry drawer
  const [entryCustomer, setEntryCustomer] =
    React.useState<CustomerUdharBalanceViewRow | null>(null);
  const [entryType, setEntryType] = React.useState<UdharEntryType>("CHARGE");
  const [entryAmount, setEntryAmount] = React.useState("");
  const [entryDate, setEntryDate] = React.useState(todayIst);
  const [entryMode, setEntryMode] = React.useState<"CASH" | "UPI">("UPI");
  const [entryNote, setEntryNote] = React.useState("");
  const [savingEntry, setSavingEntry] = React.useState(false);

  React.useEffect(() => {
    setBalances(initialBalances);
    setEntries(initialEntries);
  }, [initialBalances, initialEntries]);

  const entriesByCustomer = React.useMemo(() => {
    const map = new Map<string, CustomerUdharEntryRow[]>();
    for (const e of entries) {
      if (e.is_deleted) continue;
      const list = map.get(e.customer_id) ?? [];
      list.push(e);
      map.set(e.customer_id, list);
    }
    return map;
  }, [entries]);

  const filteredCustomers = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...balances]
      .filter((b) => {
        if (!q) return true;
        return (
          (b.name ?? "").toLowerCase().includes(q) ||
          (b.phone ?? "").toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (b.balance_due_paise ?? 0) - (a.balance_due_paise ?? 0));
  }, [balances, search]);

  const totalDuePaise = React.useMemo(
    () =>
      balances.reduce(
        (sum, b) => sum + Math.max(0, b.balance_due_paise ?? 0),
        0,
      ),
    [balances],
  );

  async function handleSaveCustomer(e: React.FormEvent) {
    e.preventDefault();
    setSavingCust(true);
    try {
      const res = await runWithRetry(
        () =>
          upsertUdharCustomerAction({
            name: cName,
            phone: cPhone || null,
            branch: cBranch,
            note: cNote || null,
          }),
        {
          toast,
          label: "Add customer",
          successMessage: "Customer added to Khata.",
        },
      );
      if (res?.ok && res.customer) {
        const cust = res.customer;
        setBalances((prev) => [
          {
            customer_id: cust.id,
            name: cust.name,
            phone: cust.phone,
            branch: cust.branch,
            note: cust.note,
            total_charged_paise: 0,
            total_paid_paise: 0,
            balance_due_paise: 0,
            entry_count: 0,
            last_entry_date: null,
          },
          ...prev,
        ]);
        setCustOpen(false);
        setCName("");
        setCPhone("");
        setCNote("");
        router.refresh();
      }
    } finally {
      setSavingCust(false);
    }
  }

  async function handleSaveEntry(e: React.FormEvent) {
    e.preventDefault();
    if (!entryCustomer?.customer_id) return;
    const amtPaise = parseRupeesToPaise(entryAmount);
    if (!amtPaise) {
      toast.show({ variant: "error", message: "Enter valid rupee amount." });
      return;
    }

    setSavingEntry(true);
    try {
      const res = await runWithRetry(
        () =>
          addCustomerUdharEntryAction({
            customer_id: entryCustomer.customer_id!,
            entry_date: entryDate,
            entry_type: entryType,
            amount_paise: amtPaise,
            payment_mode: entryType === "PAYMENT" ? entryMode : null,
            note: entryNote || null,
          }),
        {
          toast,
          label: entryType === "CHARGE" ? "Log meal charge" : "Log payment",
          successMessage:
            entryType === "CHARGE"
              ? "Meal charge added."
              : "Payment recorded (FIFO updated).",
        },
      );
      if (res?.ok && res.entry) {
        const saved = res.entry;
        setEntries((prev) => [saved, ...prev]);
        setEntryCustomer(null);
        setEntryAmount("");
        setEntryNote("");
        router.refresh();
      }
    } finally {
      setSavingEntry(false);
    }
  }

  async function handleDeleteEntry(entryId: string) {
    const res = await runWithRetry(
      () => softDeleteCustomerUdharEntryAction(entryId),
      { toast, label: "Archive entry" },
    );
    if (res?.ok) {
      setEntries((prev) => prev.filter((e) => e.id !== entryId));
      router.refresh();
      toast.show({
        variant: "info",
        message: "Khata entry archived.",
        action: {
          label: "Undo",
          onClick: () => {
            void runWithRetry(() => restoreCustomerUdharEntryAction(entryId), {
              toast,
              label: "Restore entry",
              successMessage: "Khata entry restored.",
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
      <Link
        href="/money"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6E5141] hover:text-[#24150E]"
      >
        <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.6} />
        <span>Back to Money</span>
      </Link>

      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#DF6A18]">
            ॥ शोभा च किचन ॥ · Tiffin &amp; Regular Customer Khata
          </p>
          <h1 className="font-serif mt-0.5 text-[24px] font-semibold leading-tight tracking-tight text-[#24150E] lg:text-[28px]">
            Customer Udhar (FIFO)
          </h1>
        </div>

        <Button type="button" onClick={() => setCustOpen(true)}>
          <UserPlus className="h-4 w-4" strokeWidth={1.6} />
          <span>Add Customer</span>
        </Button>
      </div>

      <Card>
        <div className="grid grid-cols-2 divide-x divide-[#F2E7D6]">
          <div className="p-3.5 text-center">
            <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#6E5141]">
              Total Receivable
            </p>
            <p className="font-serif mt-1 text-[22px] font-semibold text-[#A61C1C] tabular-nums">
              {formatPaiseToRupees(totalDuePaise)}
            </p>
          </div>
          <div className="p-3.5 text-center">
            <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#6E5141]">
              Active Khata Accounts
            </p>
            <p className="font-serif mt-1 text-[22px] font-semibold text-[#24150E] tabular-nums">
              {balances.length}
            </p>
          </div>
        </div>
      </Card>

      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9E8271]"
          strokeWidth={1.6}
        />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search customer name or phone..."
          className="pl-9"
        />
      </div>

      {filteredCustomers.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-center space-y-2">
            <p className="text-sm font-semibold text-[#24150E]">
              No customer khata accounts yet
            </p>
            <p className="text-xs text-[#6E5141]">
              Add regular tiffin or meal customers to track charges, FIFO
              settlements, and 1-tap WhatsApp reminders.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2.5">
          {filteredCustomers.map((c) => {
            const cId = c.customer_id ?? "";
            const cEntries = entriesByCustomer.get(cId) ?? [];
            const fifo = computeCustomerFifoLedger(cEntries, todayIst);
            const balanceDue = fifo.balanceDuePaise;
            const expanded = expandedId === cId;
            const waReminder = buildCustomerUdharReminderWaUrl({
              name: c.name ?? "Customer",
              phone: c.phone ?? null,
              balanceDuePaise: balanceDue,
              oldestUnpaidDate: fifo.oldestUnpaidDate,
            });

            return (
              <Card key={cId}>
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h2 className="text-sm font-semibold text-[#24150E]">
                          {c.name}
                        </h2>
                        <Badge
                          variant={c.branch === "SHOP_69" ? "veg" : "nonveg"}
                        >
                          {c.branch === "SHOP_69"
                            ? "Shop 69"
                            : c.branch === "SHOP_118"
                              ? "Shop 118"
                              : "Both"}
                        </Badge>
                        {fifo.oldestUnpaidDays !== null && balanceDue > 0 ? (
                          <Badge
                            variant={
                              fifo.oldestUnpaidDays >= 14 ? "danger" : "warning"
                            }
                          >
                            Oldest {fifo.oldestUnpaidDays}d ago
                          </Badge>
                        ) : null}
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#9E8271] tabular-nums">
                        {c.phone || "No phone"} · Charged{" "}
                        {formatPaiseToRupees(fifo.totalChargedPaise)} · Paid{" "}
                        {formatPaiseToRupees(fifo.totalPaidPaise)}
                      </p>
                    </div>

                    <div className="text-right shrink-0 tabular-nums">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#9E8271]">
                        {balanceDue < 0 ? "Advance Credit" : "Due"}
                      </p>
                      <p
                        className={cn(
                          "font-serif text-[20px] font-semibold leading-tight",
                          balanceDue > 0 ? "text-[#A61C1C]" : "text-[#1F5E3B]",
                        )}
                      >
                        {formatPaiseToRupees(Math.abs(balanceDue))}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setEntryCustomer(c);
                        setEntryType("CHARGE");
                        setEntryAmount("");
                        setEntryNote("");
                      }}
                    >
                      <Plus className="h-3.5 w-3.5" strokeWidth={1.6} />
                      <span>Add Charge</span>
                    </Button>

                    <Button
                      type="button"
                      size="sm"
                      variant={balanceDue > 0 ? "default" : "outline"}
                      onClick={() => {
                        setEntryCustomer(c);
                        setEntryType("PAYMENT");
                        setEntryAmount("");
                        setEntryNote("");
                      }}
                    >
                      Receive Payment
                    </Button>

                    {waReminder ? (
                      <a
                        href={waReminder}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#C9E4D2] bg-[#EBF5EE] px-3 text-xs font-semibold text-[#1F5E3B] hover:bg-[#DCF0E2]"
                      >
                        <MessageCircle className="h-3.5 w-3.5" strokeWidth={1.6} />
                        <span>WA Remind</span>
                      </a>
                    ) : null}

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedId((prev) => (prev === cId ? null : cId))
                      }
                      className="ml-auto inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-[#6E5141] hover:bg-[#F4EAD9] cursor-pointer tabular-nums"
                    >
                      <span>FIFO ({fifo.allocations.length})</span>
                      {expanded ? (
                        <ChevronUp className="h-4 w-4" strokeWidth={1.6} />
                      ) : (
                        <ChevronDown className="h-4 w-4" strokeWidth={1.6} />
                      )}
                    </button>
                  </div>

                  {expanded ? (
                    <div className="divide-y divide-[#F2E7D6] border-t border-[#F2E7D6] pt-2">
                      {fifo.allocations.length === 0 ? (
                        <p className="py-2 text-xs text-[#9E8271]">
                          No charges logged yet.
                        </p>
                      ) : (
                        [...fifo.allocations].reverse().map((alloc) => (
                          <div
                            key={alloc.entry.id}
                            className="flex items-center justify-between gap-2 py-2 text-xs tabular-nums"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="font-semibold text-[#24150E]">
                                  {formatHumanDate(alloc.entry.entry_date)}
                                </span>
                                <Badge
                                  variant={
                                    alloc.status === "settled"
                                      ? "veg"
                                      : alloc.status === "partial"
                                        ? "warning"
                                        : "danger"
                                  }
                                >
                                  {alloc.status === "settled"
                                    ? "Settled"
                                    : alloc.status === "partial"
                                      ? `Bal ${formatPaiseToRupees(alloc.remainingPaise)}`
                                      : "Unpaid"}
                                </Badge>
                              </div>
                              {alloc.entry.note ? (
                                <p className="text-[11px] text-[#6E5141] truncate">
                                  {alloc.entry.note}
                                </p>
                              ) : null}
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className="font-semibold text-[#24150E]">
                                {formatPaiseToRupees(alloc.entry.amount_paise)}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleDeleteEntry(alloc.entry.id)}
                                aria-label="Archive entry"
                                className="text-[#9E8271] hover:text-[#991B1B] cursor-pointer"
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
      )}

      {/* Add Customer Drawer */}
      <MobileDrawer
        open={custOpen}
        onClose={() => setCustOpen(false)}
        title="Add Khata Customer"
        subtitle="Track regular meal/tiffin accounts with FIFO settlement"
        footer={
          <Button
            type="submit"
            form="udhar-customer-form"
            className="w-full"
            disabled={savingCust}
          >
            {savingCust ? "Saving..." : "Save Customer"}
          </Button>
        }
      >
        <form
          id="udhar-customer-form"
          onSubmit={handleSaveCustomer}
          className="space-y-3.5"
        >
          <div className="space-y-1">
            <label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6E5141]">
              Customer Name
            </label>
            <Input
              required
              value={cName}
              onChange={(e) => setCName(e.target.value)}
              placeholder="Ramesh Kulkarni"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6E5141]">
              WhatsApp Phone
            </label>
            <Input
              value={cPhone}
              onChange={(e) => setCPhone(e.target.value)}
              placeholder="9820012345"
              inputMode="tel"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6E5141]">
              Preferred Branch
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {CUSTOMER_BRANCHES.map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setCBranch(b)}
                  className={cn(
                    "min-h-9 rounded-xl border px-2 text-xs font-semibold cursor-pointer",
                    cBranch === b
                      ? "border-[#A61C1C] bg-[#A61C1C] text-white"
                      : "border-[#E8D9C3] bg-white text-[#6E5141]",
                  )}
                >
                  {b === "SHOP_69"
                    ? "Shop 69"
                    : b === "SHOP_118"
                      ? "Shop 118"
                      : "Both"}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6E5141]">
              Note
            </label>
            <Input
              value={cNote}
              onChange={(e) => setCNote(e.target.value)}
              placeholder="e.g., Daily Afternoon Tiffin"
            />
          </div>
        </form>
      </MobileDrawer>

      {/* Add Charge / Payment Drawer */}
      <MobileDrawer
        open={Boolean(entryCustomer)}
        onClose={() => setEntryCustomer(null)}
        title={`${entryType === "CHARGE" ? "Log Charge" : "Receive Payment"} · ${entryCustomer?.name ?? ""}`}
        subtitle="Payments settle the oldest unpaid meals first (FIFO)"
        footer={
          <Button
            type="submit"
            form="udhar-entry-form"
            className="w-full"
            disabled={savingEntry}
          >
            {savingEntry
              ? "Saving..."
              : entryType === "CHARGE"
                ? "Save Charge"
                : "Record Payment"}
          </Button>
        }
      >
        <form
          id="udhar-entry-form"
          onSubmit={handleSaveEntry}
          className="space-y-3.5"
        >
          <div className="grid grid-cols-2 gap-2">
            {(["CHARGE", "PAYMENT"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setEntryType(t)}
                className={cn(
                  "min-h-10 rounded-xl border text-xs font-semibold cursor-pointer",
                  entryType === t
                    ? t === "CHARGE"
                      ? "border-[#A61C1C] bg-[#A61C1C] text-white"
                      : "border-[#1F5E3B] bg-[#1F5E3B] text-white"
                    : "border-[#E8D9C3] bg-white text-[#6E5141]",
                )}
              >
                {t === "CHARGE" ? "Meal Charge" : "Payment Received"}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6E5141]">
                Amount (₹)
              </label>
              <Input
                required
                value={entryAmount}
                onChange={(e) => setEntryAmount(e.target.value)}
                placeholder="150"
                inputMode="decimal"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6E5141]">
                Date
              </label>
              <Input
                type="date"
                required
                value={entryDate}
                onChange={(e) => setEntryDate(e.target.value)}
              />
            </div>
          </div>

          {entryType === "PAYMENT" ? (
            <div className="grid grid-cols-2 gap-2">
              {(["CASH", "UPI"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setEntryMode(m)}
                  className={cn(
                    "min-h-10 rounded-xl border text-xs font-semibold cursor-pointer",
                    entryMode === m
                      ? "border-[#2D1810] bg-[#2D1810] text-white"
                      : "border-[#E8D9C3] bg-white text-[#6E5141]",
                  )}
                >
                  {m}
                </button>
              ))}
            </div>
          ) : null}

          <div className="space-y-1">
            <label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6E5141]">
              Note
            </label>
            <Input
              value={entryNote}
              onChange={(e) => setEntryNote(e.target.value)}
              placeholder={
                entryType === "CHARGE"
                  ? "e.g., 2 Veg Thalis"
                  : "e.g., GPay settled"
              }
            />
          </div>
        </form>
      </MobileDrawer>
    </div>
  );
}
