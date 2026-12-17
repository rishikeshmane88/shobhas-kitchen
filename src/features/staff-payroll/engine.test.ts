import { describe, expect, it } from "vitest";
import { calculateMonthlyWorkerPayroll } from "@/features/staff-payroll/engine";
import type {
  WorkerAdvanceRow,
  WorkerAttendanceRow,
  WorkerRow,
} from "@/features/staff-payroll/schema";

function makeWorker(overrides: Partial<WorkerRow> = {}): WorkerRow {
  const now = "2026-12-01T00:00:00Z";
  return {
    id: overrides.id ?? "w1",
    name: overrides.name ?? "Sunita Tai",
    role: overrides.role ?? "Chapati / Bhakari",
    phone: overrides.phone ?? "9820012345",
    branch: overrides.branch ?? "SHOP_118",
    monthly_salary_paise: overrides.monthly_salary_paise ?? 1_200_000, // ₹12,000
    paid_leaves_per_month: overrides.paid_leaves_per_month ?? 2,
    is_active: true,
    is_deleted: false,
    deleted_at: null,
    created_at: now,
    updated_at: now,
  };
}

describe("staff-payroll engine", () => {
  it("pays full salary with 0 absences or within 2 paid leaves/month", () => {
    const worker = makeWorker({ monthly_salary_paise: 1_200_000 });
    const attendance: WorkerAttendanceRow[] = [
      {
        id: "a1",
        worker_id: "w1",
        attendance_date: "2026-12-05",
        status: "paid_leave",
        note: null,
        created_at: "",
        updated_at: "",
      },
      {
        id: "a2",
        worker_id: "w1",
        attendance_date: "2026-12-12",
        status: "absent",
        note: null,
        created_at: "",
        updated_at: "",
      },
    ];

    const res = calculateMonthlyWorkerPayroll({
      worker,
      yearMonth: "2026-12",
      attendanceRows: attendance,
      advanceRows: [],
    });

    expect(res.unpaidHalfUnits).toBe(0);
    expect(res.deductionPaise).toBe(0);
    expect(res.netPayablePaise).toBe(1_200_000);
  });

  it("deducts unpaid half-day units beyond 2 paid leaves and subtracts advances", () => {
    // November has 30 days -> ₹12,000 / 60 half-units = ₹200 per half-day
    const worker = makeWorker({ monthly_salary_paise: 1_200_000 });
    const attendance: WorkerAttendanceRow[] = [
      {
        id: "a1",
        worker_id: "w1",
        attendance_date: "2026-11-02",
        status: "absent",
        note: null,
        created_at: "",
        updated_at: "",
      },
      {
        id: "a2",
        worker_id: "w1",
        attendance_date: "2026-11-09",
        status: "absent",
        note: null,
        created_at: "",
        updated_at: "",
      },
      {
        id: "a3",
        worker_id: "w1",
        attendance_date: "2026-11-16",
        status: "absent",
        note: null,
        created_at: "",
        updated_at: "",
      },
      {
        id: "a4",
        worker_id: "w1",
        attendance_date: "2026-11-20",
        status: "half_day",
        note: null,
        created_at: "",
        updated_at: "",
      },
    ];
    // 3 absent (6 units) + 1 half_day (1 unit) = 7 units; 4 allowed -> 3 unpaid half units
    // 3 * ₹200 = ₹600 = 60_000 paise
    const advances: WorkerAdvanceRow[] = [
      {
        id: "adv1",
        worker_id: "w1",
        advance_date: "2026-11-15",
        amount_paise: 200_000, // ₹2,000
        payment_mode: "CASH",
        note: null,
        is_deleted: false,
        deleted_at: null,
        created_at: "",
        updated_at: "",
      },
      {
        id: "adv-del",
        worker_id: "w1",
        advance_date: "2026-11-18",
        amount_paise: 500_000,
        payment_mode: "UPI",
        note: null,
        is_deleted: true,
        deleted_at: "2026-11-19T00:00:00Z",
        created_at: "",
        updated_at: "",
      },
    ];

    const res = calculateMonthlyWorkerPayroll({
      worker,
      yearMonth: "2026-11",
      attendanceRows: attendance,
      advanceRows: advances,
    });

    expect(res.daysInMonth).toBe(30);
    expect(res.unpaidHalfUnits).toBe(3);
    expect(res.deductionPaise).toBe(60_000);
    expect(res.totalAdvancesPaise).toBe(200_000);
    expect(res.netPayablePaise).toBe(1_200_000 - 60_000 - 200_000);
  });
});
