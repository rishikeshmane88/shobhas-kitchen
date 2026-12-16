import { z } from "zod";
import {
  formatHumanDate,
  normalizeIndianPhoneForWa,
} from "@/features/autopilot-playbook/engine";
import type { VendorRow } from "@/features/autopilot-playbook/schema";
import type { Database } from "@/lib/supabase/database.types";

export const BRANCH_UI_VALUES = ["SHOP_69", "SHOP_118", "BOTH_COMMON"] as const;
export type BranchUi = (typeof BRANCH_UI_VALUES)[number];

export const PAYMENT_MODES = [
  "CASH",
  "UPI",
  "CREDIT_UDHARI",
  "UDHARI_SETTLEMENT",
] as const;
export type PaymentMode = (typeof PAYMENT_MODES)[number];

export const STAPLE_TAGS = [
  "lpg_cylinder",
  "oil_tin",
  "atta_sack",
  "electricity_msedcl",
] as const;
export type StapleTag = (typeof STAPLE_TAGS)[number];

export const HOLDER_KEYS = {
  SHOP_69_COUNTER: "SHOP_69_COUNTER",
  SHOP_118_COUNTER: "SHOP_118_COUNTER",
  BANK_DEPOSIT: "BANK_DEPOSIT",
} as const;

export const BRANCH_UI_LABELS: Record<BranchUi, string> = {
  SHOP_69: "Shop 69 (Pure Veg)",
  SHOP_118: "Shop 118",
  BOTH_COMMON: "Both / Common",
};

export const PAYMENT_MODE_LABELS: Record<PaymentMode, string> = {
  CASH: "Cash",
  UPI: "UPI",
  CREDIT_UDHARI: "Credit (Udhari)",
  UDHARI_SETTLEMENT: "Settle Udhari",
};

export const STAPLE_TAG_LABELS: Record<StapleTag, string> = {
  lpg_cylinder: "LPG Cylinder",
  oil_tin: "Oil Tin (15L)",
  atta_sack: "Atta Sack",
  electricity_msedcl: "MSEDCL Elec.",
};

export function mapBranchUiToDb(
  branchUi: BranchUi,
): Database["public"]["Enums"]["branch_code"] {
  return branchUi === "BOTH_COMMON" ? "BOTH" : branchUi;
}

export function mapDbBranchToUi(
  branch: Database["public"]["Enums"]["branch_code"],
): BranchUi {
  if (branch === "SHOP_69" || branch === "SHOP_118") return branch;
  return "BOTH_COMMON";
}

/**
 * Strictly parses a rupee string (e.g., "1,250.50", "₹420", "0.07") into
 * integer paise using string splitting — never raw floating-point multiplication.
 * Returns null if invalid or <= 0 (unless allowZero is true).
 */
export function parseRupeesToPaise(
  raw: string,
  options: { allowZero?: boolean } = {},
): number | null {
  const cleaned = raw.replace(/[₹,\s]/g, "").trim();
  if (!cleaned) return null;
  if (!/^\d{1,9}(\.\d{1,2})?$/.test(cleaned)) return null;

  const [wholeStr, fracStr = ""] = cleaned.split(".");
  const whole = Number.parseInt(wholeStr, 10);
  const paisePart = Number.parseInt(fracStr.padEnd(2, "0"), 10);
  const total = whole * 100 + paisePart;

  if (!Number.isSafeInteger(total)) return null;
  if (options.allowZero ? total < 0 : total <= 0) return null;
  return total;
}

/**
 * Formats integer paise into Indian Rupee notation (e.g., ₹1,25,000 or ₹1,250.50)
 * using pure integer division/modulo without floating-point rounding drift.
 */
export function formatPaiseToRupees(
  paise: number,
  options: { withSymbol?: boolean; forceDecimals?: boolean } = {},
): string {
  const { withSymbol = true, forceDecimals = false } = options;
  const safe = Math.trunc(Number.isFinite(paise) ? paise : 0);
  const negative = safe < 0;
  const abs = Math.abs(safe);
  const whole = Math.trunc(abs / 100);
  const rem = abs % 100;

  const formattedWhole = new Intl.NumberFormat("en-IN").format(whole);
  const decimalPart =
    rem > 0 || forceDecimals ? `.${String(rem).padStart(2, "0")}` : "";
  const prefix = `${negative ? "-" : ""}${withSymbol ? "₹" : ""}`;
  return `${prefix}${formattedWhole}${decimalPart}`;
}

export function formatPaisePlainDecimal(paise: number): string {
  const safe = Math.trunc(Number.isFinite(paise) ? paise : 0);
  const negative = safe < 0;
  const abs = Math.abs(safe);
  const whole = Math.trunc(abs / 100);
  const rem = abs % 100;
  return `${negative ? "-" : ""}${whole}.${String(rem).padStart(2, "0")}`;
}

export function isVendorAllowedForBranch(
  vendor: Pick<VendorRow, "category" | "is_non_veg" | "branch_scope" | "is_deleted">,
  branchUi: BranchUi,
): boolean {
  if (vendor.is_deleted) return false;
  if (
    (vendor.category === "meat_118" || vendor.is_non_veg) &&
    branchUi !== "SHOP_118"
  ) {
    return false;
  }
  if (branchUi === "SHOP_69" && vendor.branch_scope === "SHOP_118") {
    return false;
  }
  if (branchUi === "SHOP_118" && vendor.branch_scope === "SHOP_69") {
    return false;
  }
  if (
    branchUi === "BOTH_COMMON" &&
    (vendor.branch_scope === "SHOP_69" || vendor.branch_scope === "SHOP_118")
  ) {
    return true;
  }
  return true;
}

export const CreateMoneyTxnSchema = z
  .object({
    branch_ui: z.enum(BRANCH_UI_VALUES),
    vendor_id: z.string().uuid().nullable().optional(),
    amount_paise: z
      .number()
      .int("Amount must be integer paise")
      .positive("Amount must be greater than ₹0")
      .max(10_000_000_00, "Amount exceeds maximum limit"),
    payment_mode: z.enum(PAYMENT_MODES),
    settlement_via: z.enum(["CASH", "UPI"]).nullable().optional(),
    staple_tag: z.enum(STAPLE_TAGS).nullable().optional(),
    txn_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date"),
    chit_photo_url: z.string().trim().max(500).nullable().optional(),
    note: z.string().trim().max(200).nullable().optional(),
  })
  .superRefine((val, ctx) => {
    if (
      (val.payment_mode === "CREDIT_UDHARI" ||
        val.payment_mode === "UDHARI_SETTLEMENT") &&
      !val.vendor_id
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["vendor_id"],
        message: "Select a vendor for Credit Udhari or Settlement.",
      });
    }
  });
export type CreateMoneyTxnInput = z.infer<typeof CreateMoneyTxnSchema>;

export const CreateCashTransferSchema = z
  .object({
    from_holder: z.string().trim().min(1, "Select source holder").max(120),
    to_holder: z.string().trim().min(1, "Select destination holder").max(120),
    amount_paise: z
      .number()
      .int()
      .positive("Amount must be greater than ₹0")
      .max(10_000_000_00),
    transfer_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date"),
    note: z.string().trim().max(200).nullable().optional(),
  })
  .superRefine((val, ctx) => {
    if (val.from_holder === val.to_holder) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["to_holder"],
        message: "Source and destination must be different.",
      });
    }
  });
export type CreateCashTransferInput = z.infer<typeof CreateCashTransferSchema>;

export const SoftDeleteSchema = z.object({
  id: z.string().uuid(),
});

export type MoneyTxnRow =
  Database["public"]["Tables"]["money_transactions"]["Row"];
export type CashTransferRow =
  Database["public"]["Tables"]["cash_custody_transfers"]["Row"];
export type AllowedOwnerRow =
  Database["public"]["Tables"]["allowed_owners"]["Row"];

export type VendorUdhariBalanceViewRow =
  Database["public"]["Views"]["v_vendor_udhari_balances"]["Row"];
export type FamilyCashCustodyViewRow =
  Database["public"]["Views"]["v_family_cash_custody"]["Row"];

export interface MoneyTxnWithDisplay extends MoneyTxnRow {
  signed_chit_url?: string | null;
}

export function buildPaymentReceiptWaUrl(params: {
  vendor: { name: string; phone: string | null };
  amountPaise: number;
  mode: PaymentMode;
  settlementVia?: "CASH" | "UPI" | null;
  date: string;
  outstandingPaise: number;
}): string {
  const { vendor, amountPaise, mode, settlementVia, date, outstandingPaise } =
    params;
  const actionWord = mode === "UDHARI_SETTLEMENT" ? "settled" : "paid";
  const modeLabel =
    mode === "UDHARI_SETTLEMENT"
      ? `Udhari Settlement (${settlementVia ?? "CASH"})`
      : PAYMENT_MODE_LABELS[mode];

  const lines = [
    `Namaste ${vendor.name},`,
    `Shobha's Kitchen ${actionWord} ${formatPaiseToRupees(amountPaise)} on ${formatHumanDate(date)} via ${modeLabel}.`,
    `Remaining udhari balance: ${formatPaiseToRupees(outstandingPaise)}.`,
    "Thank you!",
  ];

  const encoded = encodeURIComponent(lines.join("\n"));
  const waPhone = normalizeIndianPhoneForWa(vendor.phone);
  return waPhone
    ? `https://wa.me/${waPhone}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
}
