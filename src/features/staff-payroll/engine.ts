import type {
  WorkerAdvanceRow,
  WorkerAttendanceRow,
  WorkerRow,
} from "@/features/staff-payroll/schema";

export interface MonthlyWorkerPayroll {
  worker: WorkerRow;
  yearMonth: string;
  daysInMonth: number;
  absentDays: number;
  halfDays: number;
  paidLeaveDays: number;
  paidLeavesAllowed: number;
  freeHalfUnitsRemaining: number;
  unpaidHalfUnits: number;
  deductionPaise: number;
  totalAdvancesPaise: number;
  netPayablePaise: number;
}

export function getDaysInMonth(yearMonth: string): number {
  const [yStr, mStr] = yearMonth.split("-");
  const year = Number.parseInt(yStr, 10);
  const month = Number.parseInt(mStr, 10);
  if (!Number.isFinite(year) || !Number.isFinite(month) || month < 1 || month > 12) {
    return 30;
  }
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function calculateMonthlyWorkerPayroll(params: {
  worker: WorkerRow;
  yearMonth: string;
  attendanceRows: WorkerAttendanceRow[];
  advanceRows: WorkerAdvanceRow[];
}): MonthlyWorkerPayroll {
  const { worker, yearMonth, attendanceRows, advanceRows } = params;
  const daysInMonth = getDaysInMonth(yearMonth);

  let absentDays = 0;
  let halfDays = 0;
  let paidLeaveDays = 0;

  for (const row of attendanceRows) {
    if (row.worker_id !== worker.id) continue;
    if (!row.attendance_date.startsWith(yearMonth)) continue;
    if (row.status === "absent") absentDays += 1;
    else if (row.status === "half_day") halfDays += 1;
    else if (row.status === "paid_leave") paidLeaveDays += 1;
  }

  let totalAdvancesPaise = 0;
  for (const adv of advanceRows) {
    if (adv.is_deleted || adv.worker_id !== worker.id) continue;
    if (!adv.advance_date.startsWith(yearMonth)) continue;
    totalAdvancesPaise += adv.amount_paise;
  }

  const paidLeavesAllowed = Math.max(0, worker.paid_leaves_per_month);
  const allowedHalfUnits = paidLeavesAllowed * 2;
  const leaveUnitsUsed = absentDays * 2 + paidLeaveDays * 2 + halfDays;
  const unpaidHalfUnits = Math.max(0, leaveUnitsUsed - allowedHalfUnits);
  const freeHalfUnitsRemaining = Math.max(0, allowedHalfUnits - leaveUnitsUsed);

  const deductionPaise =
    unpaidHalfUnits > 0
      ? Math.round(
          (worker.monthly_salary_paise * unpaidHalfUnits) / (daysInMonth * 2),
        )
      : 0;

  const netPayablePaise =
    worker.monthly_salary_paise - deductionPaise - totalAdvancesPaise;

  return {
    worker,
    yearMonth,
    daysInMonth,
    absentDays,
    halfDays,
    paidLeaveDays,
    paidLeavesAllowed,
    freeHalfUnitsRemaining,
    unpaidHalfUnits,
    deductionPaise,
    totalAdvancesPaise,
    netPayablePaise,
  };
}
