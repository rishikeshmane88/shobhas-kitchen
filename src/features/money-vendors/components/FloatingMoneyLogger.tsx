"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRightLeft,
  Camera,
  Check,
  Loader2,
  MessageCircle,
  ReceiptIndianRupee,
  Trash2,
  UserPlus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { MobileDrawer } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { SegmentedTabs } from "@/components/ui/tabs";
import { runWithRetry, useToast } from "@/components/ui/toast";
import { QuickVendorDrawer } from "@/features/autopilot-playbook/components/QuickVendorDrawer";
import type { VendorRow } from "@/features/autopilot-playbook/schema";
import {
  logCashTransferAction,
  logMoneyTransactionAction,
} from "@/features/money-vendors/actions";
import { uploadVendorChitPhoto } from "@/features/money-vendors/chitUpload";
import { useMoneyLogger } from "@/features/money-vendors/components/MoneyLoggerProvider";
import {
  BRANCH_UI_LABELS,
  BRANCH_UI_VALUES,
  buildPaymentReceiptWaUrl,
  formatPaiseToRupees,
  HOLDER_KEYS,
  isVendorAllowedForBranch,
  parseRupeesToPaise,
  PAYMENT_MODES,
  PAYMENT_MODE_LABELS,
  STAPLE_TAGS,
  STAPLE_TAG_LABELS,
  type AllowedOwnerRow,
  type BranchUi,
  type PaymentMode,
  type StapleTag,
} from "@/features/money-vendors/schema";
import { cn } from "@/lib/utils";

interface FloatingMoneyLoggerProps {
  initialVendors: VendorRow[];
  owners: AllowedOwnerRow[];
  todayIst: string;
}

export function FloatingMoneyLogger(props: FloatingMoneyLoggerProps) {
  const { open, tab, prefill, closeLogger, setTab } = useMoneyLogger();
  if (!open) return null;

  return (
    <FloatingMoneyLoggerContent
      key={`${props.todayIst}-${tab}-${prefill?.vendorId ?? ""}-${prefill?.branchUi ?? ""}-${prefill?.paymentMode ?? ""}`}
      {...props}
      tab={tab}
      prefill={prefill}
      closeLogger={closeLogger}
      setTab={setTab}
    />
  );
}

function FloatingMoneyLoggerContent({
  initialVendors,
  owners,
  todayIst,
  tab,
  prefill,
  closeLogger,
  setTab,
}: FloatingMoneyLoggerProps & {
  tab: "bill" | "handoff";
  prefill: ReturnType<typeof useMoneyLogger>["prefill"];
  closeLogger: () => void;
  setTab: (t: "bill" | "handoff") => void;
}) {
  const router = useRouter();
  const toast = useToast();

  const [addedVendors, setAddedVendors] = React.useState<VendorRow[]>([]);
  const vendors = React.useMemo(() => {
    const map = new Map<string, VendorRow>();
    for (const v of addedVendors) map.set(v.id, v);
    for (const v of initialVendors) {
      if (!map.has(v.id)) map.set(v.id, v);
    }
    return Array.from(map.values());
  }, [initialVendors, addedVendors]);
  const [quickVendorOpen, setQuickVendorOpen] = React.useState(false);

  // Tab A: Bill / Payout state
  const [branchUi, setBranchUi] = React.useState<BranchUi>(
    prefill?.branchUi ?? "SHOP_69",
  );
  const [vendorId, setVendorId] = React.useState<string>(
    prefill?.vendorId ?? "",
  );
  const [amountRaw, setAmountRaw] = React.useState(
    prefill?.amountRupees ?? "",
  );
  const [paymentMode, setPaymentMode] = React.useState<PaymentMode>(
    prefill?.paymentMode ?? "CASH",
  );
  const [settlementVia, setSettlementVia] = React.useState<"CASH" | "UPI">(
    "CASH",
  );
  const [stapleTag, setStapleTag] = React.useState<StapleTag | "none">("none");
  const [txnDate, setTxnDate] = React.useState(todayIst);
  const [billNote, setBillNote] = React.useState("");
  const [chitPath, setChitPath] = React.useState<string | null>(null);
  const [chitPreviewUrl, setChitPreviewUrl] = React.useState<string | null>(
    null,
  );
  const [uploadingChit, setUploadingChit] = React.useState(false);
  const [savingBill, setSavingBill] = React.useState(false);
  const [receiptWaUrl, setReceiptWaUrl] = React.useState<string | null>(null);

  // Tab B: Cash Handoff state
  const [fromHolder, setFromHolder] = React.useState<string>(
    HOLDER_KEYS.SHOP_118_COUNTER,
  );
  const [toHolder, setToHolder] = React.useState<string>(
    owners[0]?.email ?? HOLDER_KEYS.BANK_DEPOSIT,
  );
  const [handoffAmountRaw, setHandoffAmountRaw] = React.useState("");
  const [handoffDate, setHandoffDate] = React.useState(todayIst);
  const [handoffNote, setHandoffNote] = React.useState("");
  const [savingHandoff, setSavingHandoff] = React.useState(false);

  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const filteredVendors = React.useMemo(
    () => vendors.filter((v) => isVendorAllowedForBranch(v, branchUi)),
    [vendors, branchUi],
  );

  function handleBranchChange(nextBranch: BranchUi) {
    setBranchUi(nextBranch);
    if (vendorId) {
      const currentVendor = vendors.find((v) => v.id === vendorId);
      if (
        !currentVendor ||
        !isVendorAllowedForBranch(currentVendor, nextBranch)
      ) {
        setVendorId("");
      }
    }
  }

  const parsedBillPaise = React.useMemo(
    () => parseRupeesToPaise(amountRaw),
    [amountRaw],
  );
  const parsedHandoffPaise = React.useMemo(
    () => parseRupeesToPaise(handoffAmountRaw),
    [handoffAmountRaw],
  );

  async function handleChitFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingChit(true);
    try {
      const { storagePath, signedUrl } = await uploadVendorChitPhoto(file);
      setChitPath(storagePath);
      setChitPreviewUrl(signedUrl);
      toast.show({
        variant: "success",
        message: "Chit photo compressed & attached.",
      });
    } catch (err) {
      toast.show({
        variant: "error",
        message:
          err instanceof Error
            ? `Chit upload failed: ${err.message}`
            : "Chit upload failed.",
      });
    } finally {
      setUploadingChit(false);
    }
  }

  async function handleSubmitBill(e: React.FormEvent) {
    e.preventDefault();
    if (!parsedBillPaise) {
      toast.show({
        variant: "error",
        message: "Enter a valid rupee amount (e.g., 1250 or 450.50).",
      });
      return;
    }

    if (
      (paymentMode === "CREDIT_UDHARI" ||
        paymentMode === "UDHARI_SETTLEMENT") &&
      !vendorId
    ) {
      toast.show({
        variant: "error",
        message: "Select a vendor for Credit Udhari or Settlement.",
      });
      return;
    }

    setSavingBill(true);
    try {
      const res = await runWithRetry(
        () =>
          logMoneyTransactionAction({
            branch_ui: branchUi,
            vendor_id: vendorId || null,
            amount_paise: parsedBillPaise,
            payment_mode: paymentMode,
            settlement_via:
              paymentMode === "UDHARI_SETTLEMENT" ? settlementVia : null,
            staple_tag: stapleTag === "none" ? null : stapleTag,
            txn_date: txnDate,
            chit_photo_url: chitPath,
            note: billNote || null,
          }),
        {
          toast,
          label: "Save bill",
          successMessage: `Saved ${formatPaiseToRupees(parsedBillPaise)} (${PAYMENT_MODE_LABELS[paymentMode]}).`,
        },
      );

      if (res?.ok) {
        const selectedVendor = vendors.find((v) => v.id === vendorId);
        if (selectedVendor) {
          setReceiptWaUrl(
            buildPaymentReceiptWaUrl({
              vendor: {
                name: selectedVendor.name,
                phone: selectedVendor.phone,
              },
              amountPaise: parsedBillPaise,
              mode: paymentMode,
              settlementVia:
                paymentMode === "UDHARI_SETTLEMENT" ? settlementVia : null,
              date: txnDate,
              outstandingPaise: res.outstandingPaise ?? 0,
            }),
          );
        } else {
          setReceiptWaUrl(null);
          closeLogger();
        }
        setAmountRaw("");
        setBillNote("");
        setChitPath(null);
        setChitPreviewUrl(null);
        setStapleTag("none");
        if (fileInputRef.current) fileInputRef.current.value = "";
        router.refresh();
      }
    } finally {
      setSavingBill(false);
    }
  }

  const fromOptions = React.useMemo(
    () => [
      { key: HOLDER_KEYS.SHOP_69_COUNTER, label: "Shop 69 Counter" },
      { key: HOLDER_KEYS.SHOP_118_COUNTER, label: "Shop 118 Counter" },
      ...owners.map((o) => ({ key: o.email, label: o.display_name })),
    ],
    [owners],
  );

  const toOptions = React.useMemo(
    () => [
      ...owners.map((o) => ({ key: o.email, label: o.display_name })),
      { key: HOLDER_KEYS.BANK_DEPOSIT, label: "Bank Deposit" },
      { key: HOLDER_KEYS.SHOP_69_COUNTER, label: "Shop 69 Counter" },
      { key: HOLDER_KEYS.SHOP_118_COUNTER, label: "Shop 118 Counter" },
    ],
    [owners],
  );

  async function handleSubmitHandoff(e: React.FormEvent) {
    e.preventDefault();
    if (!parsedHandoffPaise) {
      toast.show({
        variant: "error",
        message: "Enter a valid handoff amount in ₹.",
      });
      return;
    }
    if (fromHolder === toHolder) {
      toast.show({
        variant: "error",
        message: "From and To holders cannot be the same.",
      });
      return;
    }

    setSavingHandoff(true);
    try {
      const res = await runWithRetry(
        () =>
          logCashTransferAction({
            from_holder: fromHolder,
            to_holder: toHolder,
            amount_paise: parsedHandoffPaise,
            transfer_date: handoffDate,
            note: handoffNote || null,
          }),
        {
          toast,
          label: "Cash handoff",
          successMessage: `Logged ${formatPaiseToRupees(parsedHandoffPaise)} cash handoff.`,
        },
      );

      if (res?.ok) {
        setHandoffAmountRaw("");
        setHandoffNote("");
        closeLogger();
        router.refresh();
      }
    } finally {
      setSavingHandoff(false);
    }
  }

  return (
    <>
      <MobileDrawer
        open={true}
        onClose={closeLogger}
        title="2-Tap Money Logger"
        subtitle="Under 8 sec bill, payout, or family cash handoff"
      >
        <div className="space-y-4">
          <SegmentedTabs
            value={tab}
            onChange={(val) => {
              setReceiptWaUrl(null);
              setTab(val);
            }}
            options={[
              { value: "bill", label: "Bill / Payout" },
              { value: "handoff", label: "Cash Handoff" },
            ]}
          />

          {receiptWaUrl ? (
            <div className="rounded-2xl border border-[#D3E4DC] bg-[#EBF3EF] p-3.5 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#1F4D3A]">
                <Check className="h-4 w-4" strokeWidth={1.8} />
                <span>Saved! Send confirmation receipt to vendor?</span>
              </div>
              <div className="flex gap-2">
                <a
                  href={receiptWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex flex-1 min-h-10 items-center justify-center gap-1.5 rounded-xl bg-[#1F4D3A] px-3 text-xs font-semibold text-white transition-all duration-150 hover:bg-[#173B2C] active:scale-[0.98]"
                >
                  <MessageCircle className="h-4 w-4" strokeWidth={1.6} />
                  <span>WhatsApp Receipt</span>
                </a>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setReceiptWaUrl(null);
                    closeLogger();
                  }}
                >
                  Done
                </Button>
              </div>
            </div>
          ) : null}

          {tab === "bill" ? (
            <form onSubmit={handleSubmitBill} className="space-y-3.5">
              {/* Step 1: Branch */}
              <div className="rounded-2xl border border-[#E6E0D4] bg-white p-3.5 space-y-2">
                <span className="block text-[11px] font-semibold uppercase tracking-[0.09em] text-[#6B655D]">
                  1. Branch
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {BRANCH_UI_VALUES.map((b) => (
                    <button
                      key={b}
                      type="button"
                      aria-pressed={branchUi === b}
                      onClick={() => handleBranchChange(b)}
                      className={cn(
                        "min-h-10 rounded-xl border px-2 py-1.5 text-xs font-semibold transition-all duration-150 active:scale-[0.98] cursor-pointer",
                        branchUi === b
                          ? "border-[#1F4D3A] bg-[#1F4D3A] text-white"
                          : "border-[#E6E0D4] bg-[#F7F5F0] text-[#6B655D]",
                      )}
                    >
                      {b === "BOTH_COMMON"
                        ? "Both / Common"
                        : b === "SHOP_69"
                          ? "Shop 69"
                          : "Shop 118"}
                    </button>
                  ))}
                </div>
                {branchUi !== "SHOP_118" ? (
                  <p className="text-[11px] font-medium text-[#1F4D3A]">
                    Pure Veg lock active: Meat / Non-Veg vendors hidden.
                  </p>
                ) : null}
              </div>

              {/* Step 2: Preset Vendor Buttons */}
              <div className="rounded-2xl border border-[#E6E0D4] bg-white p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#6B655D]">
                    2. Vendor ({BRANCH_UI_LABELS[branchUi]})
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuickVendorOpen(true)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1F4D3A] hover:underline cursor-pointer"
                  >
                    <UserPlus className="h-3.5 w-3.5" strokeWidth={1.6} />
                    <span>+ Vendor</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  {filteredVendors.map((v) => {
                    const selected = vendorId === v.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() =>
                          setVendorId((prev) => (prev === v.id ? "" : v.id))
                        }
                        className={cn(
                          "flex min-h-12 flex-col items-start justify-center rounded-xl border px-3 py-2 text-left transition-all duration-150 active:scale-[0.98] cursor-pointer",
                          selected
                            ? "border-[#1C1917] bg-[#1C1917] text-white"
                            : "border-[#E6E0D4] bg-[#F7F5F0]/70 text-[#1C1917] hover:bg-[#EFECE4]",
                        )}
                      >
                        <span className="w-full truncate text-xs font-semibold">
                          {v.name}
                        </span>
                        <span
                          className={cn(
                            "text-[10px] font-medium",
                            selected ? "text-[#D6CFC2]" : "text-[#6B655D]",
                          )}
                        >
                          {v.category === "meat_118"
                            ? "Meat · Shop 118"
                            : v.category}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 3 & 4: Amount + Payment Mode */}
              <div className="rounded-2xl border border-[#E6E0D4] bg-white p-3.5 space-y-3.5">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="logger-bill-amount"
                      className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#6B655D]"
                    >
                      3. Amount (₹) *
                    </label>
                    {parsedBillPaise ? (
                      <span className="font-serif text-base font-semibold text-[#1F4D3A] tabular-nums">
                        {formatPaiseToRupees(parsedBillPaise)}
                      </span>
                    ) : null}
                  </div>
                  <Input
                    id="logger-bill-amount"
                    type="text"
                    inputMode="decimal"
                    placeholder="e.g., 1000 or 450.50"
                    value={amountRaw}
                    onChange={(e) => setAmountRaw(e.target.value)}
                    className="font-serif text-xl font-semibold tabular-nums"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <span className="block text-[11px] font-semibold uppercase tracking-[0.09em] text-[#6B655D]">
                    4. Payment Mode
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {PAYMENT_MODES.map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        aria-pressed={paymentMode === mode}
                        onClick={() => setPaymentMode(mode)}
                        className={cn(
                          "min-h-10 rounded-xl border px-2.5 text-xs font-semibold transition-all duration-150 active:scale-[0.98] cursor-pointer",
                          paymentMode === mode
                            ? "border-[#1F4D3A] bg-[#1F4D3A] text-white"
                            : "border-[#E6E0D4] bg-[#F7F5F0] text-[#6B655D]",
                        )}
                      >
                        {PAYMENT_MODE_LABELS[mode]}
                      </button>
                    ))}
                  </div>

                  {paymentMode === "UDHARI_SETTLEMENT" ? (
                    <div className="flex items-center gap-2 pt-1">
                      <span className="text-[11px] font-medium text-[#6B655D]">
                        Paid via:
                      </span>
                      {(["CASH", "UPI"] as const).map((via) => (
                        <button
                          key={via}
                          type="button"
                          aria-pressed={settlementVia === via}
                          onClick={() => setSettlementVia(via)}
                          className={cn(
                            "min-h-8 rounded-lg border px-3 text-xs font-semibold transition-all duration-150 active:scale-[0.98] cursor-pointer",
                            settlementVia === via
                              ? "border-[#1C1917] bg-[#1C1917] text-white"
                              : "border-[#E6E0D4] bg-[#F7F5F0] text-[#6B655D]",
                          )}
                        >
                          {via}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>

              {/* Step 5: Staple Tag + Date + Chit */}
              <div className="rounded-2xl border border-[#E6E0D4] bg-white p-3.5 space-y-3.5">
                <div className="space-y-1.5">
                  <span className="block text-[11px] font-semibold uppercase tracking-[0.09em] text-[#6B655D]">
                    5. Leak Radar Tag (Optional)
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      aria-pressed={stapleTag === "none"}
                      onClick={() => setStapleTag("none")}
                      className={cn(
                        "min-h-8 rounded-full border px-3 text-xs font-medium transition-all duration-150 active:scale-[0.98] cursor-pointer",
                        stapleTag === "none"
                          ? "border-[#1C1917] bg-[#1C1917] text-white"
                          : "border-[#E6E0D4] bg-[#F7F5F0] text-[#6B655D]",
                      )}
                    >
                      None
                    </button>
                    {STAPLE_TAGS.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        aria-pressed={stapleTag === tag}
                        onClick={() => setStapleTag(tag)}
                        className={cn(
                          "min-h-8 rounded-full border px-3 text-xs font-medium transition-all duration-150 active:scale-[0.98] cursor-pointer",
                          stapleTag === tag
                            ? "border-[#C86D3B] bg-[#C86D3B] text-white"
                            : "border-[#E6E0D4] bg-[#F7F5F0] text-[#6B655D]",
                        )}
                      >
                        {STAPLE_TAG_LABELS[tag]}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label
                      htmlFor="logger-bill-date"
                      className="block text-[11px] font-semibold uppercase tracking-[0.09em] text-[#6B655D]"
                    >
                      Date
                    </label>
                    <Input
                      id="logger-bill-date"
                      type="date"
                      value={txnDate}
                      onChange={(e) => setTxnDate(e.target.value)}
                      className="min-h-10 text-xs tabular-nums"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label
                      htmlFor="logger-bill-note"
                      className="block text-[11px] font-semibold uppercase tracking-[0.09em] text-[#6B655D]"
                    >
                      Note (Optional)
                    </label>
                    <Input
                      id="logger-bill-note"
                      type="text"
                      value={billNote}
                      onChange={(e) => setBillNote(e.target.value)}
                      placeholder="e.g., 2 cylinders"
                      className="min-h-10 text-xs"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <input
                    ref={fileInputRef}
                    id="logger-chit-upload"
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleChitFileChange}
                    className="hidden"
                  />
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={uploadingChit}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      {uploadingChit ? (
                        <>
                          <Loader2
                            className="h-3.5 w-3.5 animate-spin"
                            strokeWidth={1.6}
                          />
                          <span>Compressing...</span>
                        </>
                      ) : (
                        <>
                          <Camera className="h-3.5 w-3.5" strokeWidth={1.6} />
                          <span>
                            {chitPath ? "Replace Chit Photo" : "Attach Chit Photo"}
                          </span>
                        </>
                      )}
                    </Button>
                    {chitPath ? (
                      <button
                        type="button"
                        onClick={() => {
                          setChitPath(null);
                          setChitPreviewUrl(null);
                          if (fileInputRef.current) {
                            fileInputRef.current.value = "";
                          }
                        }}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#A62C2B] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                        <span>Remove</span>
                      </button>
                    ) : null}
                  </div>

                  {chitPreviewUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={chitPreviewUrl}
                      alt="Uploaded vendor chit preview"
                      className="h-24 w-24 rounded-xl border border-[#E6E0D4] object-cover"
                    />
                  ) : null}
                </div>
              </div>

              <Button
                type="submit"
                size="lg"
                className="w-full"
                disabled={savingBill || uploadingChit}
              >
                {savingBill ? (
                  <>
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      strokeWidth={1.6}
                    />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <ReceiptIndianRupee
                      className="h-4 w-4"
                      strokeWidth={1.6}
                    />
                    <span>Save Bill / Payout</span>
                  </>
                )}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleSubmitHandoff} className="space-y-3.5">
              <div className="rounded-2xl border border-[#E6E0D4] bg-white p-3.5 space-y-3.5">
                <div className="space-y-1.5">
                  <span className="block text-[11px] font-semibold uppercase tracking-[0.09em] text-[#6B655D]">
                    From (Counter or Owner)
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {fromOptions.map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        aria-pressed={fromHolder === opt.key}
                        onClick={() => {
                          setFromHolder(opt.key);
                          if (toHolder === opt.key) {
                            const alt = toOptions.find(
                              (t) => t.key !== opt.key,
                            );
                            if (alt) setToHolder(alt.key);
                          }
                        }}
                        className={cn(
                          "min-h-10 rounded-xl border px-3 py-2 text-xs font-semibold text-left transition-all duration-150 active:scale-[0.98] cursor-pointer",
                          fromHolder === opt.key
                            ? "border-[#1C1917] bg-[#1C1917] text-white"
                            : "border-[#E6E0D4] bg-[#F7F5F0] text-[#6B655D]",
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="block text-[11px] font-semibold uppercase tracking-[0.09em] text-[#6B655D]">
                    To (Owner, Bank, or Counter)
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {toOptions
                      .filter((opt) => opt.key !== fromHolder)
                      .map((opt) => (
                        <button
                          key={opt.key}
                          type="button"
                          aria-pressed={toHolder === opt.key}
                          onClick={() => setToHolder(opt.key)}
                          className={cn(
                            "min-h-10 rounded-xl border px-3 py-2 text-xs font-semibold text-left transition-all duration-150 active:scale-[0.98] cursor-pointer",
                            toHolder === opt.key
                              ? "border-[#1F4D3A] bg-[#1F4D3A] text-white"
                              : "border-[#E6E0D4] bg-[#F7F5F0] text-[#6B655D]",
                          )}
                        >
                          {opt.label}
                        </button>
                      ))}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-[#E6E0D4] bg-white p-3.5 space-y-3.5">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="logger-handoff-amount"
                      className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#6B655D]"
                    >
                      Amount (₹) *
                    </label>
                    {parsedHandoffPaise ? (
                      <span className="font-serif text-base font-semibold text-[#1F4D3A] tabular-nums">
                        {formatPaiseToRupees(parsedHandoffPaise)}
                      </span>
                    ) : null}
                  </div>
                  <Input
                    id="logger-handoff-amount"
                    type="text"
                    inputMode="decimal"
                    placeholder="e.g., 2000"
                    value={handoffAmountRaw}
                    onChange={(e) => setHandoffAmountRaw(e.target.value)}
                    className="font-serif text-xl font-semibold tabular-nums"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label
                      htmlFor="logger-handoff-date"
                      className="block text-[11px] font-semibold uppercase tracking-[0.09em] text-[#6B655D]"
                    >
                      Date
                    </label>
                    <Input
                      id="logger-handoff-date"
                      type="date"
                      value={handoffDate}
                      onChange={(e) => setHandoffDate(e.target.value)}
                      className="min-h-10 text-xs tabular-nums"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label
                      htmlFor="logger-handoff-note"
                      className="block text-[11px] font-semibold uppercase tracking-[0.09em] text-[#6B655D]"
                    >
                      Note (Optional)
                    </label>
                    <Input
                      id="logger-handoff-note"
                      type="text"
                      value={handoffNote}
                      onChange={(e) => setHandoffNote(e.target.value)}
                      placeholder="e.g., Night closing"
                      className="min-h-10 text-xs"
                    />
                  </div>
                </div>
              </div>

              <Button
                type="submit"
                size="lg"
                className="w-full"
                disabled={savingHandoff}
              >
                {savingHandoff ? (
                  <>
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      strokeWidth={1.6}
                    />
                    <span>Saving Handoff...</span>
                  </>
                ) : (
                  <>
                    <ArrowRightLeft className="h-4 w-4" strokeWidth={1.6} />
                    <span>Log Cash Handoff</span>
                  </>
                )}
              </Button>
            </form>
          )}
        </div>
      </MobileDrawer>

      <QuickVendorDrawer
        open={quickVendorOpen}
        onClose={() => setQuickVendorOpen(false)}
        onSaved={(saved) => {
          setAddedVendors((prev) => {
            const exists = prev.some((v) => v.id === saved.id);
            return exists
              ? prev.map((v) => (v.id === saved.id ? saved : v))
              : [saved, ...prev];
          });
          if (isVendorAllowedForBranch(saved, branchUi)) {
            setVendorId(saved.id);
          }
          router.refresh();
        }}
      />
    </>
  );
}
