import { describe, expect, it } from "vitest";
import {
  BRANCHES,
  EmployeeSchema,
  HandiTransferSchema,
  MenuItemSchema,
  SaleItemSchema,
  VendorExpenseSchema,
} from "./schema";

function makeAuditMeta() {
  const now = "2026-12-12T00:00:00+05:30";
  return {
    id: crypto.randomUUID(),
    is_deleted: false,
    deleted_at: null,
    created_at: now,
    updated_at: now,
    created_by: "test-user",
    updated_by: null,
  };
}

describe("SPEC.md domain constraints in schema.ts", () => {
  it("enforces SHOP_69 isPureVeg === true", () => {
    expect(BRANCHES.SHOP_69.isPureVeg).toBe(true);
    expect(BRANCHES.SHOP_118.isPureVeg).toBe(false);
  });

  it("rejects NON_VEG MenuItem on SHOP_69 and allows it on SHOP_118", () => {
    const baseItem = {
      ...makeAuditMeta(),
      name: "Chicken Thali",
      dietary_type: "NON_VEG" as const,
      price_paise: 20000,
      category: "Thali",
      is_active: true,
    };

    const shop69Result = MenuItemSchema.safeParse({
      ...baseItem,
      branch: "SHOP_69",
    });
    expect(shop69Result.success).toBe(false);

    const shop118Result = MenuItemSchema.safeParse({
      ...baseItem,
      branch: "SHOP_118",
    });
    expect(shop118Result.success).toBe(true);
  });

  it("rejects NON_VEG SaleItem on SHOP_69", () => {
    const result = SaleItemSchema.safeParse({
      ...makeAuditMeta(),
      sale_id: crypto.randomUUID(),
      branch: "SHOP_69",
      menu_item_id: crypto.randomUUID(),
      dietary_type: "NON_VEG",
      qty: 2,
      unit_price_paise: 15000,
      line_total_paise: 30000,
    });
    expect(result.success).toBe(false);
  });

  it("rejects NON_VEG VendorExpense tagged to SHOP_69", () => {
    const result = VendorExpenseSchema.safeParse({
      ...makeAuditMeta(),
      expense_id: "EXP-001",
      vendor_name: "Fresh Poultry",
      branch_tag: "SHOP_69",
      item_name: "Eggs",
      dietary_type: "NON_VEG",
      wholesale_unit: "EGG_CRATE",
      wholesale_qty: 2,
      base_unit: "EGG",
      base_qty: 60,
      amount_paise: 36000,
      payment_status: "PAID_CASH",
      slip_photo_path: null,
      business_date: "2026-12-12",
    });
    expect(result.success).toBe(false);
  });

  it("rejects HandiTransfer whose to_branch is SHOP_69", () => {
    const result = HandiTransferSchema.safeParse({
      ...makeAuditMeta(),
      transfer_id: "TRF-001",
      from_branch: "SHOP_69",
      to_branch: "SHOP_69",
      dish_name: "Dal Tadka",
      dietary_type: "VEG",
      dispatched_kg: 10,
      received_kg: 9.8,
      variance_pct: 2,
      is_flagged: false,
      dispatched_at: "2026-12-12T10:00:00+05:30",
      received_at: "2026-12-12T10:30:00+05:30",
    });
    expect(result.success).toBe(false);
  });

  it("enforces worker_id range SK-EMP-01 to SK-EMP-18", () => {
    const baseEmp = {
      ...makeAuditMeta(),
      full_name: "Worker 18",
      home_branch: "SHOP_118" as const,
      role: "FLOOR_STAFF" as const,
      base_salary_paise: 1500000,
      mobile: null,
      is_active: true,
      joined_on: "2026-01-01",
    };

    expect(
      EmployeeSchema.safeParse({ ...baseEmp, worker_id: "SK-EMP-18" }).success,
    ).toBe(true);
    expect(
      EmployeeSchema.safeParse({ ...baseEmp, worker_id: "SK-EMP-19" }).success,
    ).toBe(false);
  });
});
