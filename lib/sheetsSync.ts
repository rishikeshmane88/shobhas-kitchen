import type {
  AttendanceLog,
  Customer,
  HandiTransfer,
  LpgCylinder,
  Overhead,
  PayrollCycle,
  SalaryAdvance,
  Sale,
  ShiftReconciliation,
  UdharBill,
  UdharSettlement,
  VendorExpense,
} from "@/types/schema";

export const SHEET_WORKBOOKS = {
  "01_Daily_Sales_Transfers": {
    id: "01_Daily_Sales_Transfers",
    name: "01_Daily_Sales_Transfers",
    tabs: ["Sales_Shift_Close", "Handi_Transfers"] as const,
  },
  "02_Vendor_Expenses_Daily": {
    id: "02_Vendor_Expenses_Daily",
    name: "02_Vendor_Expenses_Daily",
    tabs: ["Vendor_Expenses"] as const,
  },
  "03_Major_Expenses_Overheads": {
    id: "03_Major_Expenses_Overheads",
    name: "03_Major_Expenses_Overheads",
    tabs: ["Overheads_LPG"] as const,
  },
  "04_Customer_Credit_Udhar": {
    id: "04_Customer_Credit_Udhar",
    name: "04_Customer_Credit_Udhar",
    tabs: ["Customer_Credit_Udhar"] as const,
  },
  "05_Employee_Attendance": {
    id: "05_Employee_Attendance",
    name: "05_Employee_Attendance",
    tabs: ["Employee_Attendance"] as const,
  },
  "06_Employee_Payroll": {
    id: "06_Employee_Payroll",
    name: "06_Employee_Payroll",
    tabs: ["Employee_Payroll"] as const,
  },
} as const;

export type SheetWorkbookId = keyof typeof SHEET_WORKBOOKS;

export type SyncBatch =
  | {
      workbook: "01_Daily_Sales_Transfers";
      tab: "Sales_Shift_Close";
      rows: Array<Sale | ShiftReconciliation>;
    }
  | {
      workbook: "01_Daily_Sales_Transfers";
      tab: "Handi_Transfers";
      rows: HandiTransfer[];
    }
  | {
      workbook: "02_Vendor_Expenses_Daily";
      tab: "Vendor_Expenses";
      rows: VendorExpense[];
    }
  | {
      workbook: "03_Major_Expenses_Overheads";
      tab: "Overheads_LPG";
      rows: Array<Overhead | LpgCylinder>;
    }
  | {
      workbook: "04_Customer_Credit_Udhar";
      tab: "Customer_Credit_Udhar";
      rows: Array<Customer | UdharBill | UdharSettlement>;
    }
  | {
      workbook: "05_Employee_Attendance";
      tab: "Employee_Attendance";
      rows: Array<AttendanceLog | SalaryAdvance>;
    }
  | {
      workbook: "06_Employee_Payroll";
      tab: "Employee_Payroll";
      rows: PayrollCycle[];
    };

export interface SyncResult {
  workbook: SheetWorkbookId;
  rowsSynced: number;
  errors: string[];
  syncedAt: string;
}

export interface SheetsSyncAdapter {
  syncBatch(batch: SyncBatch): Promise<SyncResult>;
  pullChanges?(
    workbook: SheetWorkbookId,
    sinceIso?: string,
  ): Promise<unknown[]>;
}

export function createSheetsSyncStub(): SheetsSyncAdapter {
  return {
    async syncBatch(batch: SyncBatch): Promise<SyncResult> {
      return {
        workbook: batch.workbook,
        rowsSynced: 0,
        errors: [
          `Google Sheets sync for ${batch.workbook} (${batch.tab}) is not implemented in Phase 0.`,
        ],
        syncedAt: new Date().toISOString(),
      };
    },
    async pullChanges(): Promise<unknown[]> {
      return [];
    },
  };
}
