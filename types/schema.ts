import { z } from "zod";

// ============================================================================
// 1. DOMAIN CONSTANTS & ENUMS
// ============================================================================

export const BRANCH_CODES = [
  "SHOP_69",
  "SHOP_118",
  "BOTH_COMMON",
  "STAFF_ROOM",
] as const;
export const BranchCodeSchema = z.enum(BRANCH_CODES);
export type BranchCode = z.infer<typeof BranchCodeSchema>;

export const OPERATIONAL_BRANCHES = ["SHOP_69", "SHOP_118"] as const;
export const OperationalBranchSchema = z.enum(OPERATIONAL_BRANCHES);
export type OperationalBranch = z.infer<typeof OperationalBranchSchema>;

export const DIETARY_TYPES = ["VEG", "NON_VEG"] as const;
export const DietaryTypeSchema = z.enum(DIETARY_TYPES);
export type DietaryType = z.infer<typeof DietaryTypeSchema>;

export const ROLES = ["FLOOR_STAFF", "CASHIER", "OWNER"] as const;
export const RoleSchema = z.enum(ROLES);
export type Role = z.infer<typeof RoleSchema>;

export const SHIFTS = ["MORNING", "EVENING"] as const;
export const ShiftSchema = z.enum(SHIFTS);
export type Shift = z.infer<typeof ShiftSchema>;

export const PAYMENT_MODES = ["CASH", "UPI", "SPLIT", "UDHAR"] as const;
export const PaymentModeSchema = z.enum(PAYMENT_MODES);
export type PaymentMode = z.infer<typeof PaymentModeSchema>;

export const VENDOR_PAYMENT_STATUSES = [
  "PAID_CASH",
  "PAID_UPI",
  "PENDING_CREDIT",
] as const;
export const VendorPaymentStatusSchema = z.enum(VENDOR_PAYMENT_STATUSES);
export type VendorPaymentStatus = z.infer<typeof VendorPaymentStatusSchema>;

export const WHOLESALE_UNITS = [
  "PATRA",
  "EGG_CRATE",
  "EGG_CENTURY",
  "MILK_CRATE",
  "OIL_TIN",
  "BORLA",
  "PIECE",
  "KG",
  "LITER",
] as const;
export const WholesaleUnitSchema = z.enum(WHOLESALE_UNITS);
export type WholesaleUnit = z.infer<typeof WholesaleUnitSchema>;

export const BASE_UNITS = ["PAV", "EGG", "LITER", "KG", "PIECE"] as const;
export const BaseUnitSchema = z.enum(BASE_UNITS);
export type BaseUnit = z.infer<typeof BaseUnitSchema>;

export const AbsenceUnitsSchema = z.union([
  z.literal(0),
  z.literal(0.5),
  z.literal(1),
]);
export type AbsenceUnits = z.infer<typeof AbsenceUnitsSchema>;

export const PAYOUT_STATUSES = [
  "UNPAID",
  "PARTIALLY_PAID",
  "FULLY_SETTLED",
] as const;
export const PayoutStatusSchema = z.enum(PAYOUT_STATUSES);
export type PayoutStatus = z.infer<typeof PayoutStatusSchema>;

export const OVERHEAD_CATEGORIES = [
  "RENT",
  "ELECTRICITY_MSEDCL",
  "LPG",
  "OTHER",
] as const;
export const OverheadCategorySchema = z.enum(OVERHEAD_CATEGORIES);
export type OverheadCategory = z.infer<typeof OverheadCategorySchema>;

export const UDHAR_BILL_STATUSES = [
  "OPEN",
  "PARTIALLY_SETTLED",
  "SETTLED",
] as const;
export const UdharBillStatusSchema = z.enum(UDHAR_BILL_STATUSES);
export type UdharBillStatus = z.infer<typeof UdharBillStatusSchema>;

export const CYLINDER_STATUSES = ["FULL", "IN_USE", "EMPTY"] as const;
export const CylinderStatusSchema = z.enum(CYLINDER_STATUSES);
export type CylinderStatus = z.infer<typeof CylinderStatusSchema>;

// Threshold & business rule constants from SPEC.md
export const CASH_VARIANCE_FLAG_PAISE = 5000; // ₹50
export const SHRINKAGE_FLAG_UNITS = 2;
export const TRANSFER_VARIANCE_FLAG_PCT = 2.5;
export const PORTION_DRIFT_FLAG_PCT = 4.0;
export const PAID_LEAVE_CAP_DAYS = 2.0;
export const ELECTRICITY_SPIKE_PCT = 20;
export const LPG_BURN_DROP_PCT = 15;

// ============================================================================
// 2. PRIMITIVE HELPERS & AUDIT METADATA
// ============================================================================

export const PaiseSchema = z.number().int().nonnegative();
export const SignedPaiseSchema = z.number().int();
export const IsoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD date");
export const PeriodMonthSchema = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Expected YYYY-MM period");
export const IsoDateTimeSchema = z.string().datetime({ offset: true });
export const MobileSchema = z
  .string()
  .regex(/^[6-9]\d{9}$/, "Expected 10-digit Indian mobile number");

export const AuditMetaSchema = z.object({
  id: z.string().uuid(),
  is_deleted: z.boolean(),
  deleted_at: IsoDateTimeSchema.nullable(),
  created_at: IsoDateTimeSchema,
  updated_at: IsoDateTimeSchema,
  created_by: z.string().min(1),
  updated_by: z.string().min(1).nullable(),
});
export type AuditMeta = z.infer<typeof AuditMetaSchema>;

// ============================================================================
// 3. BRANCHES & WHOLESALE CONVERSIONS
// ============================================================================

export const BranchBaseSchema = z.object({
  code: BranchCodeSchema,
  label: z.string().min(1),
  isPureVeg: z.boolean(),
  monthlyRentPaise: PaiseSchema,
});

export const BranchSchema = BranchBaseSchema.superRefine((val, ctx) => {
  if (val.code === "SHOP_69" && !val.isPureVeg) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["isPureVeg"],
      message: "SHOP_69 must enforce isPureVeg = true",
    });
  }
});
export type Branch = z.infer<typeof BranchSchema>;

export const BRANCHES: Record<BranchCode, Branch> = {
  SHOP_69: {
    code: "SHOP_69",
    label: "Shop 69 - Pure Veg",
    isPureVeg: true,
    monthlyRentPaise: 4_200_000,
  },
  SHOP_118: {
    code: "SHOP_118",
    label: "Shop 118 - Veg & Non-Veg",
    isPureVeg: false,
    monthlyRentPaise: 7_500_000,
  },
  BOTH_COMMON: {
    code: "BOTH_COMMON",
    label: "Both (Common)",
    isPureVeg: false,
    monthlyRentPaise: 0,
  },
  STAFF_ROOM: {
    code: "STAFF_ROOM",
    label: "Staff Room",
    isPureVeg: false,
    monthlyRentPaise: 1_500_000,
  },
};

export function isPureVegBranch(code: BranchCode): boolean {
  return BRANCHES[code].isPureVeg;
}

export function assertVegForPureVegBranch(
  ctx: z.RefinementCtx,
  branch: BranchCode,
  dietaryType: DietaryType,
  path: (string | number)[] = ["dietary_type"],
): void {
  if (isPureVegBranch(branch) && dietaryType === "NON_VEG") {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path,
      message: "SHOP_69 is Pure Veg: NON_VEG not allowed",
    });
  }
}

export interface WholesaleUnitConversion {
  unit: WholesaleUnit;
  baseUnit: BaseUnit;
  baseQty: number;
  weightKg: number | null;
  description: string;
}

export const WHOLESALE_UNIT_CONVERSIONS: Record<
  WholesaleUnit,
  WholesaleUnitConversion
> = {
  PATRA: {
    unit: "PATRA",
    baseUnit: "PAV",
    baseQty: 24,
    weightKg: null,
    description: "Ladi Pav: 1 Patra = 24 Pavs",
  },
  EGG_CRATE: {
    unit: "EGG_CRATE",
    baseUnit: "EGG",
    baseQty: 30,
    weightKg: null,
    description: "Eggs: 1 Crate = 30 Eggs",
  },
  EGG_CENTURY: {
    unit: "EGG_CENTURY",
    baseUnit: "EGG",
    baseQty: 100,
    weightKg: null,
    description: "Eggs: 1 Century = 100 Eggs",
  },
  MILK_CRATE: {
    unit: "MILK_CRATE",
    baseUnit: "LITER",
    baseQty: 12,
    weightKg: null,
    description: "Milk: 1 Crate = 12 Liters (24 x 500ml)",
  },
  OIL_TIN: {
    unit: "OIL_TIN",
    baseUnit: "LITER",
    baseQty: 15,
    weightKg: 13.65,
    description: "Cooking Oil: 1 Tin = 15.0 L (13.65 kg)",
  },
  BORLA: {
    unit: "BORLA",
    baseUnit: "KG",
    baseQty: 50,
    weightKg: 50,
    description: "Onions/Potatoes: 1 Borla = 50.0 kg",
  },
  PIECE: {
    unit: "PIECE",
    baseUnit: "PIECE",
    baseQty: 1,
    weightKg: null,
    description: "Single Piece",
  },
  KG: {
    unit: "KG",
    baseUnit: "KG",
    baseQty: 1,
    weightKg: 1,
    description: "Kilogram",
  },
  LITER: {
    unit: "LITER",
    baseUnit: "LITER",
    baseQty: 1,
    weightKg: null,
    description: "Liter",
  },
};

// ============================================================================
// 4. TRANSACTIONAL & MASTER ENTITY SCHEMAS
// ============================================================================

// --- MenuItems ---
export const MenuItemBaseSchema = z
  .object({
    name: z.string().min(1),
    branch: OperationalBranchSchema,
    dietary_type: DietaryTypeSchema,
    price_paise: PaiseSchema,
    category: z.string().min(1),
    is_active: z.boolean(),
  })
  .extend(AuditMetaSchema.shape);

export const MenuItemSchema = MenuItemBaseSchema.superRefine((val, ctx) => {
  assertVegForPureVegBranch(ctx, val.branch, val.dietary_type);
});
export type MenuItem = z.infer<typeof MenuItemSchema>;

// --- Sales (Bill Header) ---
export const SaleBaseSchema = z
  .object({
    bill_id: z.string().min(1),
    branch: OperationalBranchSchema,
    shift: ShiftSchema,
    business_date: IsoDateSchema,
    payment_mode: PaymentModeSchema,
    upi_ref: z.string().min(1).nullable(),
    cash_paise: PaiseSchema,
    upi_paise: PaiseSchema,
    udhar_paise: PaiseSchema,
    total_paise: PaiseSchema,
    customer_id: z.string().min(1).nullable(),
  })
  .extend(AuditMetaSchema.shape);

export const SaleSchema = SaleBaseSchema.superRefine((val, ctx) => {
  const sum = val.cash_paise + val.upi_paise + val.udhar_paise;
  if (sum !== val.total_paise) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["total_paise"],
      message: "cash_paise + upi_paise + udhar_paise must equal total_paise",
    });
  }
  if (val.payment_mode === "UPI" && (!val.upi_ref || !val.upi_ref.trim())) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["upi_ref"],
      message: "upi_ref is required when payment_mode is UPI",
    });
  }
  if (
    val.payment_mode === "UDHAR" &&
    (!val.customer_id || !val.customer_id.trim())
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["customer_id"],
      message: "customer_id is required when payment_mode is UDHAR",
    });
  }
  if (val.payment_mode === "SPLIT") {
    const nonZeroParts = [
      val.cash_paise,
      val.upi_paise,
      val.udhar_paise,
    ].filter((amt) => amt > 0).length;
    if (nonZeroParts < 2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["payment_mode"],
        message: "SPLIT payment requires at least two non-zero payment modes",
      });
    }
  }
});
export type Sale = z.infer<typeof SaleSchema>;

// --- SaleItems ---
export const SaleItemBaseSchema = z
  .object({
    sale_id: z.string().uuid(),
    branch: OperationalBranchSchema,
    menu_item_id: z.string().uuid(),
    dietary_type: DietaryTypeSchema,
    qty: z.number().int().positive(),
    unit_price_paise: PaiseSchema,
    line_total_paise: PaiseSchema,
  })
  .extend(AuditMetaSchema.shape);

export const SaleItemSchema = SaleItemBaseSchema.superRefine((val, ctx) => {
  assertVegForPureVegBranch(ctx, val.branch, val.dietary_type);
  if (val.line_total_paise !== val.qty * val.unit_price_paise) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["line_total_paise"],
      message: "line_total_paise must equal qty * unit_price_paise",
    });
  }
});
export type SaleItem = z.infer<typeof SaleItemSchema>;

// --- ShiftReconciliation ---
export const ShiftReconciliationBaseSchema = z
  .object({
    branch: OperationalBranchSchema,
    shift: ShiftSchema,
    business_date: IsoDateSchema,
    opening_float_paise: PaiseSchema,
    cash_sales_paise: PaiseSchema,
    udhar_cash_recoveries_paise: PaiseSchema,
    petty_cash_outflows_paise: PaiseSchema,
    theoretical_cash_paise: SignedPaiseSchema,
    physical_cash_paise: PaiseSchema,
    variance_paise: SignedPaiseSchema,
    is_flagged: z.boolean(),
    closed_by: z.string().min(1),
  })
  .extend(AuditMetaSchema.shape);

export const ShiftReconciliationSchema = ShiftReconciliationBaseSchema;
export type ShiftReconciliation = z.infer<typeof ShiftReconciliationSchema>;

// --- RetailDrinksAudit ---
export const RetailDrinksAuditBaseSchema = z
  .object({
    branch: OperationalBranchSchema,
    business_date: IsoDateSchema,
    shift: ShiftSchema,
    item_name: z.string().min(1),
    opening_units: z.number().int().nonnegative(),
    received_units: z.number().int().nonnegative(),
    pos_sold_units: z.number().int().nonnegative(),
    kitchen_use_units: z.number().int().nonnegative(),
    physical_count: z.number().int().nonnegative(),
    shrinkage_units: z.number().int(),
    is_flagged: z.boolean(),
  })
  .extend(AuditMetaSchema.shape);

export const RetailDrinksAuditSchema = RetailDrinksAuditBaseSchema;
export type RetailDrinksAudit = z.infer<typeof RetailDrinksAuditSchema>;

// --- HandiTransfers ---
export const HandiTransferBaseSchema = z
  .object({
    transfer_id: z.string().min(1),
    from_branch: z.literal("SHOP_69"),
    to_branch: z.literal("SHOP_118"),
    dish_name: z.string().min(1),
    dietary_type: z.literal("VEG"),
    dispatched_kg: z.number().positive(),
    received_kg: z.number().nonnegative().nullable(),
    variance_pct: z.number().nullable(),
    is_flagged: z.boolean(),
    dispatched_at: IsoDateTimeSchema,
    received_at: IsoDateTimeSchema.nullable(),
  })
  .extend(AuditMetaSchema.shape);

export const HandiTransferSchema = HandiTransferBaseSchema;
export type HandiTransfer = z.infer<typeof HandiTransferSchema>;

// --- VendorExpenses ---
export const VendorBranchTagSchema = z.enum([
  "SHOP_69",
  "SHOP_118",
  "BOTH_COMMON",
]);
export type VendorBranchTag = z.infer<typeof VendorBranchTagSchema>;

export const VendorExpenseBaseSchema = z
  .object({
    expense_id: z.string().min(1),
    vendor_name: z.string().min(1),
    branch_tag: VendorBranchTagSchema,
    item_name: z.string().min(1),
    dietary_type: DietaryTypeSchema,
    wholesale_unit: WholesaleUnitSchema,
    wholesale_qty: z.number().positive(),
    base_unit: BaseUnitSchema,
    base_qty: z.number().positive(),
    amount_paise: PaiseSchema,
    payment_status: VendorPaymentStatusSchema,
    slip_photo_path: z.string().min(1).nullable(),
    business_date: IsoDateSchema,
  })
  .extend(AuditMetaSchema.shape);

export const VendorExpenseSchema = VendorExpenseBaseSchema.superRefine(
  (val, ctx) => {
    assertVegForPureVegBranch(ctx, val.branch_tag, val.dietary_type);
  },
);
export type VendorExpense = z.infer<typeof VendorExpenseSchema>;

// --- Customers ---
export const CustomerBaseSchema = z
  .object({
    customer_id: z.string().min(1),
    name: z.string().min(1),
    mobile: MobileSchema,
    credit_limit_paise: PaiseSchema,
    home_branch: OperationalBranchSchema,
  })
  .extend(AuditMetaSchema.shape);

export const CustomerSchema = CustomerBaseSchema;
export type Customer = z.infer<typeof CustomerSchema>;

// --- UdharBills ---
export const UdharBillBaseSchema = z
  .object({
    bill_id: z.string().min(1),
    customer_id: z.string().min(1),
    branch: OperationalBranchSchema,
    amount_paise: z.number().int().positive(),
    outstanding_paise: PaiseSchema,
    status: UdharBillStatusSchema,
    bill_date: IsoDateSchema,
  })
  .extend(AuditMetaSchema.shape);

export const UdharBillSchema = UdharBillBaseSchema.superRefine((val, ctx) => {
  if (val.outstanding_paise > val.amount_paise) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["outstanding_paise"],
      message: "outstanding_paise cannot exceed amount_paise",
    });
  }
});
export type UdharBill = z.infer<typeof UdharBillSchema>;

// --- UdharSettlements ---
export const UdharAllocationSchema = z.object({
  bill_id: z.string().min(1),
  applied_paise: z.number().int().positive(),
});
export type UdharAllocation = z.infer<typeof UdharAllocationSchema>;

export const UdharSettlementBaseSchema = z
  .object({
    entry_id: z.string().min(1),
    customer_id: z.string().min(1),
    amount_paise: z.number().int().positive(),
    payment_mode: z.enum(["CASH", "UPI"]),
    upi_ref: z.string().min(1).nullable(),
    settled_at: IsoDateTimeSchema,
    allocations: z.array(UdharAllocationSchema),
  })
  .extend(AuditMetaSchema.shape);

export const UdharSettlementSchema = UdharSettlementBaseSchema.superRefine(
  (val, ctx) => {
    if (val.payment_mode === "UPI" && (!val.upi_ref || !val.upi_ref.trim())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["upi_ref"],
        message: "upi_ref is required when settlement payment_mode is UPI",
      });
    }
  },
);
export type UdharSettlement = z.infer<typeof UdharSettlementSchema>;

// --- Employees ---
export const WorkerIdSchema = z
  .string()
  .regex(/^SK-EMP-(0[1-9]|1[0-8])$/, "Expected SK-EMP-01 to SK-EMP-18");
export type WorkerId = z.infer<typeof WorkerIdSchema>;

export const EmployeeBaseSchema = z
  .object({
    worker_id: WorkerIdSchema,
    full_name: z.string().min(1),
    home_branch: OperationalBranchSchema,
    role: RoleSchema,
    base_salary_paise: PaiseSchema,
    mobile: MobileSchema.nullable(),
    is_active: z.boolean(),
    joined_on: IsoDateSchema,
  })
  .extend(AuditMetaSchema.shape);

export const EmployeeSchema = EmployeeBaseSchema;
export type Employee = z.infer<typeof EmployeeSchema>;

// --- AttendanceLogs ---
export const AttendanceLogBaseSchema = z
  .object({
    worker_id: WorkerIdSchema,
    business_date: IsoDateSchema,
    shift: ShiftSchema.nullable(),
    absence_units: AbsenceUnitsSchema,
    branch: OperationalBranchSchema,
    note: z.string().nullable(),
  })
  .extend(AuditMetaSchema.shape);

export const AttendanceLogSchema = AttendanceLogBaseSchema;
export type AttendanceLog = z.infer<typeof AttendanceLogSchema>;

// --- SalaryAdvances ---
export const SalaryAdvanceBaseSchema = z
  .object({
    worker_id: WorkerIdSchema,
    amount_paise: z.number().int().positive(),
    branch: OperationalBranchSchema,
    business_date: IsoDateSchema,
    petty_cash_shift_id: z.string().uuid().nullable(),
  })
  .extend(AuditMetaSchema.shape);

export const SalaryAdvanceSchema = SalaryAdvanceBaseSchema;
export type SalaryAdvance = z.infer<typeof SalaryAdvanceSchema>;

// --- PayrollCycles ---
export const PayrollCycleBaseSchema = z
  .object({
    worker_id: WorkerIdSchema,
    period_month: PeriodMonthSchema,
    days_in_month: z.number().int().min(28).max(31),
    base_salary_paise: PaiseSchema,
    total_absence_units: z.number().nonnegative(),
    unpaid_days: z.number().nonnegative(),
    advances_paise: PaiseSchema,
    net_salary_paise: SignedPaiseSchema,
    paid_paise: PaiseSchema,
    status: PayoutStatusSchema,
    arrears_paise: PaiseSchema,
  })
  .extend(AuditMetaSchema.shape);

export const PayrollCycleSchema = PayrollCycleBaseSchema;
export type PayrollCycle = z.infer<typeof PayrollCycleSchema>;

// --- Overheads ---
export const OverheadBaseSchema = z
  .object({
    expense_id: z.string().min(1),
    category: OverheadCategorySchema,
    branch: BranchCodeSchema,
    period_month: PeriodMonthSchema,
    amount_paise: PaiseSchema,
    units_consumed: z.number().nonnegative().nullable(),
    is_spike_flagged: z.boolean(),
  })
  .extend(AuditMetaSchema.shape);

export const OverheadSchema = OverheadBaseSchema;
export type Overhead = z.infer<typeof OverheadSchema>;

// --- LpgCylinders ---
export const LpgCylinderBaseSchema = z
  .object({
    cylinder_id: z.string().min(1),
    branch: OperationalBranchSchema,
    size_kg: z.literal(19),
    status: CylinderStatusSchema,
    installed_at: IsoDateTimeSchema.nullable(),
    emptied_at: IsoDateTimeSchema.nullable(),
    burn_hours: z.number().nonnegative().nullable(),
    is_flagged: z.boolean(),
  })
  .extend(AuditMetaSchema.shape);

export const LpgCylinderSchema = LpgCylinderBaseSchema;
export type LpgCylinder = z.infer<typeof LpgCylinderSchema>;
