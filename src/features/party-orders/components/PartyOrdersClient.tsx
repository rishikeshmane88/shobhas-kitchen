"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  MessageCircle,
  PartyPopper,
  Pencil,
  Plus,
  Trash2,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MobileDrawer } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { SegmentedTabs } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { runWithRetry, useToast } from "@/components/ui/toast";
import { formatHumanDate } from "@/features/autopilot-playbook/engine";
import {
  formatPaisePlainDecimal,
  formatPaiseToRupees,
  parseRupeesToPaise,
} from "@/features/money-vendors/schema";
import {
  markPartyOrderBalancePaidAction,
  restorePartyOrderAction,
  softDeletePartyOrderAction,
  updatePartyOrderStatusAction,
  upsertPartyOrderAction,
} from "@/features/party-orders/actions";
import {
  getPartyOrderBalancePaise,
  summarizePartyOrders,
} from "@/features/party-orders/engine";
import {
  buildPartyOrderWaUrl,
  PARTY_ORDER_BRANCHES,
  PARTY_ORDER_BRANCH_LABELS,
  PARTY_ORDER_STATUSES,
  PARTY_ORDER_STATUS_LABELS,
  type PartyOrderBranch,
  type PartyOrderRow,
  type PartyOrderStatus,
} from "@/features/party-orders/schema";
import { cn } from "@/lib/utils";

type FilterTab = "active" | "completed" | "all";

interface PartyOrdersClientProps {
  todayIst: string;
  initialOrders: PartyOrderRow[];
}

export function PartyOrdersClient({
  todayIst,
  initialOrders,
}: PartyOrdersClientProps) {
  const router = useRouter();
  const toast = useToast();

  const [orders, setOrders] = React.useState<PartyOrderRow[]>(initialOrders);
  const [filterTab, setFilterTab] = React.useState<FilterTab>("active");
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<PartyOrderRow | null>(null);
  const [saving, setSaving] = React.useState(false);

  // Drawer form state
  const [customerName, setCustomerName] = React.useState("");
  const [customerPhone, setCustomerPhone] = React.useState("");
  const [branch, setBranch] = React.useState<PartyOrderBranch>("SHOP_69");
  const [isNonVeg, setIsNonVeg] = React.useState(false);
  const [eventDate, setEventDate] = React.useState(todayIst);
  const [eventTime, setEventTime] = React.useState("");
  const [guestCount, setGuestCount] = React.useState("");
  const [itemsSummary, setItemsSummary] = React.useState("");
  const [totalRupees, setTotalRupees] = React.useState("");
  const [advanceRupees, setAdvanceRupees] = React.useState("0");
  const [status, setStatus] = React.useState<PartyOrderStatus>("confirmed");
  const [note, setNote] = React.useState("");

  React.useEffect(() => {
    setOrders(initialOrders);
  }, [initialOrders]);

  const summary = React.useMemo(
    () => summarizePartyOrders(orders, todayIst),
    [orders, todayIst],
  );

  const visibleOrders = React.useMemo(() => {
    return orders
      .filter((o) => {
        if (o.is_deleted) return false;
        if (filterTab === "active") {
          return o.status === "inquiry" || o.status === "confirmed";
        }
        if (filterTab === "completed") {
          return o.status === "completed" || o.status === "cancelled";
        }
        return true;
      })
      .sort((a, b) => a.event_date.localeCompare(b.event_date));
  }, [orders, filterTab]);

  function openNewDrawer() {
    setEditing(null);
    setCustomerName("");
    setCustomerPhone("");
    setBranch("SHOP_69");
    setIsNonVeg(false);
    setEventDate(todayIst);
    setEventTime("7:30 PM");
    setGuestCount("");
    setItemsSummary("");
    setTotalRupees("");
    setAdvanceRupees("0");
    setStatus("confirmed");
    setNote("");
    setDrawerOpen(true);
  }

  function openEditDrawer(order: PartyOrderRow) {
    setEditing(order);
    setCustomerName(order.customer_name);
    setCustomerPhone(order.customer_phone ?? "");
    const b: PartyOrderBranch =
      order.branch === "SHOP_69" || order.branch === "SHOP_118"
        ? order.branch
        : "BOTH";
    setBranch(b);
    setIsNonVeg(b === "SHOP_69" ? false : order.is_non_veg);
    setEventDate(order.event_date);
    setEventTime(order.event_time ?? "");
    setGuestCount(order.guest_count ? String(order.guest_count) : "");
    setItemsSummary(order.items_summary);
    setTotalRupees(formatPaisePlainDecimal(order.total_amount_paise));
    setAdvanceRupees(formatPaisePlainDecimal(order.advance_paid_paise));
    setStatus(
      PARTY_ORDER_STATUSES.includes(order.status as PartyOrderStatus)
        ? (order.status as PartyOrderStatus)
        : "confirmed",
    );
    setNote(order.note ?? "");
    setDrawerOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const totalPaise = parseRupeesToPaise(totalRupees, { allowZero: true });
    const advPaise = parseRupeesToPaise(advanceRupees || "0", {
      allowZero: true,
    });
    if (totalPaise === null || advPaise === null) {
      toast.show({
        variant: "error",
        message: "Enter valid total and advance rupee amounts.",
      });
      return;
    }

    const parsedGuests = guestCount.trim()
      ? Number.parseInt(guestCount.trim(), 10)
      : null;

    setSaving(true);
    try {
      const res = await runWithRetry(
        () =>
          upsertPartyOrderAction({
            id: editing?.id,
            customer_name: customerName,
            customer_phone: customerPhone || null,
            branch,
            is_non_veg: branch === "SHOP_69" ? false : isNonVeg,
            event_date: eventDate,
            event_time: eventTime || null,
            guest_count:
              parsedGuests && Number.isFinite(parsedGuests) && parsedGuests > 0
                ? parsedGuests
                : null,
            items_summary: itemsSummary,
            total_amount_paise: totalPaise,
            advance_paid_paise: advPaise,
            status,
            note: note || null,
          }),
        {
          toast,
          label: editing ? "Update party order" : "Save party order",
          successMessage: editing
            ? "Party order updated."
            : "Party order booked.",
        },
      );
      if (res?.ok && res.order) {
        const saved = res.order;
        setOrders((prev) => {
          const exists = prev.some((o) => o.id === saved.id);
          return exists
            ? prev.map((o) => (o.id === saved.id ? saved : o))
            : [saved, ...prev];
        });
        setDrawerOpen(false);
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleMarkBalancePaid(orderId: string) {
    const res = await runWithRetry(
      () => markPartyOrderBalancePaidAction(orderId),
      {
        toast,
        label: "Settle order balance",
        successMessage: "Balance marked paid & order completed.",
      },
    );
    if (res?.ok && res.order) {
      const saved = res.order;
      setOrders((prev) => prev.map((o) => (o.id === saved.id ? saved : o)));
      router.refresh();
    }
  }

  async function handleStatusChange(
    orderId: string,
    nextStatus: PartyOrderStatus,
  ) {
    const res = await runWithRetry(
      () => updatePartyOrderStatusAction(orderId, nextStatus),
      { toast, label: "Update status", successMessage: `Marked ${nextStatus}.` },
    );
    if (res?.ok && res.order) {
      const saved = res.order;
      setOrders((prev) => prev.map((o) => (o.id === saved.id ? saved : o)));
      router.refresh();
    }
  }

  async function handleSoftDelete(orderId: string) {
    const res = await runWithRetry(() => softDeletePartyOrderAction(orderId), {
      toast,
      label: "Archive order",
    });
    if (res?.ok) {
      setOrders((prev) => prev.filter((o) => o.id !== orderId));
      router.refresh();
      toast.show({
        variant: "info",
        message: "Party order archived.",
        action: {
          label: "Undo",
          onClick: () => {
            void runWithRetry(() => restorePartyOrderAction(orderId), {
              toast,
              label: "Restore order",
              successMessage: "Party order restored.",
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
            ॥ शोभा च किचन ॥ · Catering &amp; Festival Pre-Orders
          </p>
          <h1 className="font-serif mt-0.5 text-[24px] font-semibold leading-tight tracking-tight text-[#24150E] lg:text-[28px]">
            Party &amp; Bulk Orders
          </h1>
        </div>

        <Button type="button" onClick={openNewDrawer}>
          <Plus className="h-4 w-4" strokeWidth={1.6} />
          <span>New Party Order</span>
        </Button>
      </div>

      {/* KPI Strip */}
      <Card>
        <div className="grid grid-cols-3 divide-x divide-[#F2E7D6]">
          <div className="p-3.5 text-center">
            <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#6E5141]">
              Confirmed
            </p>
            <p className="font-serif mt-1 text-[22px] font-semibold text-[#1F5E3B] tabular-nums">
              {summary.confirmedCount}
            </p>
          </div>
          <div className="p-3.5 text-center">
            <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#6E5141]">
              Next 3 Days
            </p>
            <p className="font-serif mt-1 text-[22px] font-semibold text-[#DF6A18] tabular-nums">
              {summary.upcomingSoon.length}
            </p>
          </div>
          <div className="p-3.5 text-center">
            <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#6E5141]">
              Balance Due
            </p>
            <p className="font-serif mt-1 text-[20px] font-semibold text-[#A61C1C] tabular-nums">
              {formatPaiseToRupees(summary.totalPendingBalancePaise)}
            </p>
          </div>
        </div>
      </Card>

      <SegmentedTabs
        value={filterTab}
        onChange={setFilterTab}
        className="md:w-80"
        options={[
          { value: "active", label: "Active" },
          { value: "completed", label: "Completed" },
          { value: "all", label: "All" },
        ]}
      />

      {visibleOrders.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-center space-y-2">
            <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl border border-[#F5D594] bg-[#FEF4DF] text-[#9C4E08]">
              <PartyPopper className="h-5 w-5" strokeWidth={1.6} />
            </span>
            <p className="text-sm font-semibold text-[#24150E]">
              No party orders in this view
            </p>
            <p className="text-xs text-[#6E5141]">
              Tap &ldquo;New Party Order&rdquo; to log catering, Diwali faral, or
              bulk thali bookings.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {visibleOrders.map((order) => {
            const balancePaise = getPartyOrderBalancePaise(order);
            const waUrl = buildPartyOrderWaUrl(order);
            const isVegOnly = order.branch === "SHOP_69" || !order.is_non_veg;

            return (
              <Card key={order.id}>
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h2 className="text-sm font-semibold text-[#24150E]">
                          {order.customer_name}
                        </h2>
                        <Badge variant={isVegOnly ? "veg" : "nonveg"}>
                          {order.branch === "SHOP_69"
                            ? "Shop 69 · Pure Veg"
                            : order.branch === "SHOP_118"
                              ? order.is_non_veg
                                ? "Shop 118 · Veg+NV"
                                : "Shop 118 · Veg"
                              : "Both Shops"}
                        </Badge>
                        <Badge
                          variant={
                            order.status === "confirmed"
                              ? "veg"
                              : order.status === "inquiry"
                                ? "warning"
                                : order.status === "cancelled"
                                  ? "danger"
                                  : "info"
                          }
                        >
                          {
                            PARTY_ORDER_STATUS_LABELS[
                              order.status as PartyOrderStatus
                            ]
                          }
                        </Badge>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-[#6E5141] tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3 w-3 text-[#DF6A18]" strokeWidth={1.6} />
                          {formatHumanDate(order.event_date)}
                          {order.event_time ? ` · ${order.event_time}` : ""}
                        </span>
                        {order.guest_count ? (
                          <span className="inline-flex items-center gap-1">
                            <Users className="h-3 w-3" strokeWidth={1.6} />
                            {order.guest_count} plates
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div className="text-right shrink-0 tabular-nums">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#9E8271]">
                        Balance Due
                      </p>
                      <p
                        className={cn(
                          "font-serif text-[20px] font-semibold leading-tight",
                          balancePaise > 0 ? "text-[#A61C1C]" : "text-[#1F5E3B]",
                        )}
                      >
                        {formatPaiseToRupees(balancePaise)}
                      </p>
                      <p className="text-[10px] text-[#9E8271]">
                        Total {formatPaiseToRupees(order.total_amount_paise)} ·
                        Adv {formatPaiseToRupees(order.advance_paid_paise)}
                      </p>
                    </div>
                  </div>

                  <p className="rounded-xl bg-[#FBF6EE] px-3 py-2 text-xs text-[#24150E]">
                    {order.items_summary}
                  </p>

                  {order.note ? (
                    <p className="text-[11px] text-[#6E5141]">{order.note}</p>
                  ) : null}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {waUrl ? (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#C9E4D2] bg-[#EBF5EE] px-3 text-xs font-semibold text-[#1F5E3B] transition-all duration-150 hover:bg-[#DCF0E2] active:scale-[0.98]"
                      >
                        <MessageCircle className="h-3.5 w-3.5" strokeWidth={1.6} />
                        <span>WA Confirm</span>
                      </a>
                    ) : null}

                    {order.status === "inquiry" ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="amber"
                        onClick={() => handleStatusChange(order.id, "confirmed")}
                      >
                        Confirm Booking
                      </Button>
                    ) : null}

                    {balancePaise > 0 && order.status !== "cancelled" ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => handleMarkBalancePaid(order.id)}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#1F5E3B]" strokeWidth={1.6} />
                        <span>Mark Paid</span>
                      </Button>
                    ) : null}

                    <div className="ml-auto flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditDrawer(order)}
                        aria-label={`Edit ${order.customer_name}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E8D9C3] bg-white text-[#6E5141] hover:text-[#24150E] cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" strokeWidth={1.6} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSoftDelete(order.id)}
                        aria-label={`Archive ${order.customer_name}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#9E8271] hover:bg-[#FEEBEB] hover:text-[#991B1B] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                      </button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <MobileDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editing ? "Edit Party Order" : "New Party Order"}
        subtitle="Shop 69 enforces 100% Pure Veg; integer paise stored safely"
        footer={
          <Button
            type="submit"
            form="party-order-form"
            className="w-full"
            disabled={saving}
          >
            {saving ? "Saving..." : editing ? "Update Order" : "Save Party Order"}
          </Button>
        }
      >
        <form id="party-order-form" onSubmit={handleSubmit} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6E5141]">
                Customer Name
              </label>
              <Input
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Patil Family"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6E5141]">
                WhatsApp Phone
              </label>
              <Input
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="9820012345"
                inputMode="tel"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6E5141]">
              Kitchen Branch
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {PARTY_ORDER_BRANCHES.map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => {
                    setBranch(b);
                    if (b === "SHOP_69") setIsNonVeg(false);
                  }}
                  className={cn(
                    "min-h-10 rounded-xl border px-2 text-xs font-semibold transition-colors cursor-pointer",
                    branch === b
                      ? b === "SHOP_69"
                        ? "border-[#1F5E3B] bg-[#1F5E3B] text-white"
                        : "border-[#A61C1C] bg-[#A61C1C] text-white"
                      : "border-[#E8D9C3] bg-white text-[#6E5141]",
                  )}
                >
                  {PARTY_ORDER_BRANCH_LABELS[b]}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-[#E8D9C3] bg-white px-3.5 py-2.5">
            <div>
              <p className="text-xs font-semibold text-[#24150E]">
                Includes Non-Veg Items
              </p>
              <p className="text-[11px] text-[#9E8271]">
                {branch === "SHOP_69"
                  ? "Locked off for Shop 69 (Pure Veg)"
                  : "Available for Shop 118 / Both"}
              </p>
            </div>
            <Switch
              checked={branch === "SHOP_69" ? false : isNonVeg}
              disabled={branch === "SHOP_69"}
              onCheckedChange={setIsNonVeg}
              aria-label="Includes Non-Veg items"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6E5141]">
                Event Date
              </label>
              <Input
                type="date"
                required
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6E5141]">
                Time
              </label>
              <Input
                value={eventTime}
                onChange={(e) => setEventTime(e.target.value)}
                placeholder="7:30 PM"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6E5141]">
                Plates
              </label>
              <Input
                value={guestCount}
                onChange={(e) => setGuestCount(e.target.value)}
                placeholder="40"
                inputMode="numeric"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6E5141]">
              Menu / Items Summary
            </label>
            <Textarea
              required
              value={itemsSummary}
              onChange={(e) => setItemsSummary(e.target.value)}
              placeholder="e.g., 40 Puran Poli Thali + 5 kg Maswadi"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6E5141]">
                Total (₹)
              </label>
              <Input
                required
                value={totalRupees}
                onChange={(e) => setTotalRupees(e.target.value)}
                placeholder="6000"
                inputMode="decimal"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6E5141]">
                Advance Paid (₹)
              </label>
              <Input
                value={advanceRupees}
                onChange={(e) => setAdvanceRupees(e.target.value)}
                placeholder="2000"
                inputMode="decimal"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6E5141]">
              Status
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {PARTY_ORDER_STATUSES.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatus(st)}
                  className={cn(
                    "min-h-9 rounded-lg border px-1.5 text-[11px] font-semibold cursor-pointer",
                    status === st
                      ? "border-[#2D1810] bg-[#2D1810] text-white"
                      : "border-[#E8D9C3] bg-white text-[#6E5141]",
                  )}
                >
                  {PARTY_ORDER_STATUS_LABELS[st]}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6E5141]">
              Delivery / Special Note
            </label>
            <Input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Optional delivery or spice note"
            />
          </div>
        </form>
      </MobileDrawer>
    </div>
  );
}
