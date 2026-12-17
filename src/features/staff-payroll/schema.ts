import { z } from "zod";
import { normalizeIndianPhoneForWa } from "@/features/autopilot-playbook/engine";
import { formatPaiseToRupees } from "@/features/money-vendors/schema";
import type { Database } from "@/lib/supabase/database.types";

export type WorkerRow = Database["public"]["Tables"]["workers"]["Row"];
export type WorkerAttendanceRow =
  Database["public"]["Tables"]["worker_attendance"]["Row"];
export type WorkerAdvanceRow =
  Database["public"]["Tables"]["worker_advances"]["Row"];

export const WORKER_BRANCHES = ["SHOP_69", "SHOP_118", "BOTH"] as const;
export type WorkerBranch = (typeof WORKER_BRANCHES)[number];

export const WORKER_ROLES = [
  "Chapati / Bhakari",
  "Main Cook",
  "Helper / Prep",
  "Counter / Service",
  "Cleaning / Utility",
] as const;

export const ATTENDANCE_STATUSES = [
  "present",
  "absent",
  "half_day",
  "paid_leave",
] as const;
export type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[number];

export const ATTENDANCE_STATUS_LABELS: Record<AttendanceStatus, string> = {
  present: "Present",
  absent: "Absent",
  half_day: "Half Day",
  paid_leave: "Paid Leave",
};

export const UpsertWorkerSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1, "Worker name is required.").max(100),
  role: z.string().trim().min(1, "Role is required.").max(60),
  phone: z.string().trim().max(24).optional().nullable(),
  branch: z.enum(WORKER_BRANCHES).default("SHOP_118"),
  monthly_salary_paise: z.number().int().nonnegative(),
  paid_leaves_per_month: z.number().int().min(0).max(10).default(2),
});

export type UpsertWorkerInput = z.infer<typeof UpsertWorkerSchema>;

export const SetAttendanceSchema = z.object({
  worker_id: z.string().uuid(),
  attendance_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Valid date required."),
  status: z.enum(ATTENDANCE_STATUSES),
  note: z.string().trim().max(200).optional().nullable(),
});

export type SetAttendanceInput = z.infer<typeof SetAttendanceSchema>;

export const AddWorkerAdvanceSchema = z.object({
  worker_id: z.string().uuid(),
  advance_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Valid advance date required."),
  amount_paise: z.number().int().positive("Amount must be greater than zero."),
  payment_mode: z.enum(["CASH", "UPI"]).default("CASH"),
  note: z.string().trim().max(200).optional().nullable(),
});

export type AddWorkerAdvanceInput = z.infer<typeof AddWorkerAdvanceSchema>;

export function buildSalarySlipWaUrl(params: {
  worker: Pick<WorkerRow, "name" | "phone" | "monthly_salary_paise" | "paid_leaves_per_month">;
  monthLabel: string;
  absentDays: number;
  halfDays: number;
  paidLeaveDays: number;
  deductionPaise: number;
  totalAdvancesPaise: number;
  netPayablePaise: number;
}): string | null {
  const waPhone = normalizeIndianPhoneForWa(params.worker.phone);
  if (!waPhone) return null;

  const lines = [
    `*Shobha's Kitchen · Salary Summary (${params.monthLabel})*`,
    `Namaskar ${params.worker.name},`,
    `• Monthly Salary: ${formatPaiseToRupees(params.worker.monthly_salary_paise)}`,
    `• Paid Leaves Allowed: ${params.worker.paid_leaves_per_month} days`,
    `• Leave Log: ${params.absentDays} Absent · ${params.paidLeaveDays} Paid Leave · ${params.halfDays} Half Day`,
    `• Unpaid Leave Deduction: -${formatPaiseToRupees(params.deductionPaise)}`,
    `• Advances Taken: -${formatPaiseToRupees(params.totalAdvancesPaise)}`,
    `💰 *Net Payable:* ${formatPaiseToRupees(params.netPayablePaise)}`,
  ];

  return `https://wa.me/${waPhone}?text=${encodeURIComponent(lines.join("\n"))}`;
}
