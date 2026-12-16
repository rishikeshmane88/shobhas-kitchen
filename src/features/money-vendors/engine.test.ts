import { describe, expect, it } from "vitest";
import {
  buildPaymentReceiptWaUrl,
  formatPaisePlainDecimal,
  formatPaiseToRupees,
  isVendorAllowedForBranch,
  parseRupeesToPaise,
} from "@/features/money-vendors/schema";

describe("money-vendors integer paise parsing and formatting", () => {
  it("parses valid rupee strings to exact integer paise without float drift", () => {
    expect(parseRupeesToPaise("1250")).toBe(125000);
    expect(parseRupeesToPaise("1,250.5")).toBe(125050);
    expect(parseRupeesToPaise("₹ 1,250.50")).toBe(125050);
    expect(parseRupeesToPaise("0.07")).toBe(7);
    expect(parseRupeesToPaise("19.99")).toBe(1999);
  });

  it("rejects invalid, zero, or >2 decimal inputs", () => {
    expect(parseRupeesToPaise("12.345")).toBeNull();
    expect(parseRupeesToPaise("abc")).toBeNull();
    expect(parseRupeesToPaise("0")).toBeNull();
    expect(parseRupeesToPaise("-50")).toBeNull();
    expect(parseRupeesToPaise("0", { allowZero: true })).toBe(0);
  });

  it("formats paise in Indian rupee notation accurately", () => {
    expect(formatPaiseToRupees(125000)).toBe("₹1,250");
    expect(formatPaiseToRupees(125050)).toBe("₹1,250.50");
    expect(formatPaiseToRupees(13200000)).toBe("₹1,32,000");
    expect(formatPaiseToRupees(-50025)).toBe("-₹500.25");
    expect(formatPaisePlainDecimal(125050)).toBe("1250.50");
  });

  it("hides meat_118 / non_veg vendors when SHOP_69 or BOTH_COMMON is selected", () => {
    const meatVendor = {
      category: "meat_118",
      is_non_veg: true,
      branch_scope: "SHOP_118" as const,
      is_deleted: false,
    };
    const vegVendor = {
      category: "sabzi",
      is_non_veg: false,
      branch_scope: "BOTH" as const,
      is_deleted: false,
    };

    expect(isVendorAllowedForBranch(meatVendor, "SHOP_69")).toBe(false);
    expect(isVendorAllowedForBranch(meatVendor, "BOTH_COMMON")).toBe(false);
    expect(isVendorAllowedForBranch(meatVendor, "SHOP_118")).toBe(true);
    expect(isVendorAllowedForBranch(vegVendor, "SHOP_69")).toBe(true);
    expect(isVendorAllowedForBranch(vegVendor, "BOTH_COMMON")).toBe(true);
  });

  it("builds WhatsApp receipt URL with Indian 91 prefix", () => {
    const url = buildPaymentReceiptWaUrl({
      vendor: { name: "Bharat Gas Agency", phone: "9820011001" },
      amountPaise: 60000,
      mode: "UDHARI_SETTLEMENT",
      settlementVia: "CASH",
      date: "2026-12-16",
      outstandingPaise: 140000,
    });
    expect(url).toContain("https://wa.me/919820011001?text=");
    expect(decodeURIComponent(url)).toContain("settled ₹600");
    expect(decodeURIComponent(url)).toContain("Remaining udhari balance: ₹1,400");
  });
});
