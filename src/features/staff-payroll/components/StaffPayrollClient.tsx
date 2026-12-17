"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Banknote,
  MessageCircle,
  Pencil,
  Plus,
  Trash2,
  UserPlus,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MobileDrawer } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { SegmentedTabs } from "@/components/ui/tabs";
import { runWithRetry, useToast } from "@/components/ui/toast";
import {
  formatPaisePlainDecimal,
  formatPaiseToRupees,
  parseRupeesToPaise,
} from "@/features/money-vendors/schema";
import {
  addWorkerAdvanceAction,
  setWorkerAttendanceAction,
  softDeleteWorkerAction,
  softDeleteWorkerAdvanceAction,
  upsertWorkerAction,
} from "@/features/staff-payroll/actions";
import { calculateMonthlyWorkerPayroll } from "@/features/staff-payroll/engine";
import {
  ATTENDANCE_STATUSES,
  ATTENDANCE_STATUS_LABELS,
  buildSalarySlipWaUrl,
  WORKER_BRANCHES,
  WORKER_ROLES,
  type AttendanceStatus,
  type WorkerAdvanceRow,
  type WorkerAttendanceRow,
  type WorkerBranch,
  type WorkerRow,
} from "@/features/staff-payroll/schema";
import { cn } from "@/lib/utils";

type StaffSubTab = "attendance" | "payroll";

interface StaffPayrollClientProps {
  todayIst: string;
  yearMonth: string;
  initialWorkers: WorkerRow[];
  initialAttendance: WorkerAttendanceRow[];
  initialAdvances: WorkerAdvanceRow[];
}

export function StaffPayrollClient({
  todayIst,
  yearMonth,
  initialWorkers,
  initialAttendance,
  initialAdvances,
}: StaffPayrollClientProps) {
  const router = useRouter();
  const toast = useToast();

  const [tab, setTab] = React.useState<StaffSubTab>("attendance");
  const [selectedDate, setSelectedDate] = React.useState(todayIst);
  const [workers, setWorkers] = React.useState<WorkerRow[]>(initialWorkers);
  const [attendance, setAttendance] =
    React.useState<WorkerAttendanceRow[]>(initialAttendance);
  const [advances, setAdvances] =
    React.useState<WorkerAdvanceRow[]>(initialAdvances);

  // Worker drawer state
  const [workerDrawerOpen, setWorkerDrawerOpen] = React.useState(false);
  const [editingWorker, setEditingWorker] = React.useState<WorkerRow | null>(
    null,
  );
  const [wName, setWName] = React.useState("");
  const [wRole, setWRole] = React.useState<string>(WORKER_ROLES[0]);
  const [wPhone, setWPhone] = React.useState("");
  const [wBranch, setWBranch] = React.useState<WorkerBranch>("SHOP_118");
  const [wSalary, setWSalary] = React.useState("12000");
  const [wPaidLeaves, setWPaidLeaves] = React.useState("2");
  const [savingWorker, setSavingWorker] = React.useState(false);

  // Advance drawer state
  const [advWorker, setAdvWorker] = React.useState<WorkerRow | null>(null);
  const [advAmount, setAdvAmount] = React.useState("");
  const [advDate, setAdvDate] = React.useState(todayIst);
  const [advMode, setAdvMode] = React.useState<"CASH" | "UPI">("CASH");
  const [advNote, setAdvNote] = React.useState("");
  const [savingAdv, setSavingAdv] = React.useState(false);

  React.useEffect(() => {
    setWorkers(initialWorkers);
    setAttendance(initialAttendance);
    setAdvances(initialAdvances);
  }, [initialWorkers, initialAttendance, initialAdvances]);

  const activeMonth = selectedDate.slice(0, 7) || yearMonth;

  const payrolls = React.useMemo(
    () =>
      workers
        .filter((w) => !w.is_deleted && w.is_active)
        .map((worker) =>
          calculateMonthlyWorkerPayroll({
            worker,
            yearMonth: activeMonth,
            attendanceRows: attendance,
            advanceRows: advances,
          }),
        ),
    [workers, activeMonth, attendance, advances],
  );

  const totalNetPayablePaise = React.useMemo(
    () => payrolls.reduce((sum, p) => sum + p.netPayablePaise, 0),
    [payrolls],
  );

  const attendanceForSelectedDate = React.useMemo(() => {
    const map = new Map<string, WorkerAttendanceRow>();
    for (const row of attendance) {
      if (row.attendance_date === selectedDate) {
        map.set(row.worker_id, row);
      }
    }
    return map;
  }, [attendance, selectedDate]);

  const presentCount = Math.max(
    0,
    payrolls.length -
      Array.from(attendanceForSelectedDate.values()).filter(
        (r) => r.status === "absent" || r.status === "paid_leave",
      ).length,
  );

  function openNewWorkerDrawer() {
    setEditingWorker(null);
    setWName("");
    setWRole(WORKER_ROLES[0]);
    setWPhone("");
    setWBranch("SHOP_118");
    setWSalary("12000");
    setWPaidLeaves("2");
    setWorkerDrawerOpen(true);
  }

  function openEditWorkerDrawer(w: WorkerRow) {
    setEditingWorker(w);
    setWName(w.name);
    setWRole(w.role);
    setWPhone(w.phone ?? "");
    const b: WorkerBranch =
      w.branch === "SHOP_69" || w.branch === "SHOP_118" ? w.branch : "BOTH";
    setWBranch(b);
    setWSalary(formatPaisePlainDecimal(w.monthly_salary_paise));
    setWPaidLeaves(String(w.paid_leaves_per_month));
    setWorkerDrawerOpen(true);
  }

  async function handleSaveWorker(e: React.FormEvent) {
    e.preventDefault();
    const salaryPaise = parseRupeesToPaise(wSalary, { allowZero: true });
    if (salaryPaise === null) {
      toast.show({ variant: "error", message: "Enter valid monthly salary." });
      return;
    }
    const paidLeaves = Number.parseInt(wPaidLeaves, 10);

    setSavingWorker(true);
    try {
      const res = await runWithRetry(
        () =>
          upsertWorkerAction({
            id: editingWorker?.id,
            name: wName,
            role: wRole,
            phone: wPhone || null,
            branch: wBranch,
            monthly_salary_paise: salaryPaise,
            paid_leaves_per_month:
              Number.isFinite(paidLeaves) && paidLeaves >= 0 ? paidLeaves : 2,
          }),
        {
          toast,
          label: editingWorker ? "Update worker" : "Add worker",
          successMessage: editingWorker ? "Worker updated." : "Worker added.",
        },
      );
      if (res?.ok && res.worker) {
        const saved = res.worker;
        setWorkers((prev) => {
          const exists = prev.some((x) => x.id === saved.id);
          return exists
            ? prev.map((x) => (x.id === saved.id ? saved : x))
            : [...prev, saved];
        });
        setWorkerDrawerOpen(false);
        router.refresh();
      }
    } finally {
      setSavingWorker(false);
    }
  }

  async function handleAttendanceToggle(
    workerId: string,
    status: AttendanceStatus,
  ) {
    const res = await runWithRetry(
      () =>
        setWorkerAttendanceAction({
          worker_id: workerId,
          attendance_date: selectedDate,
          status,
        }),
      { toast, label: "Mark attendance" },
    );

    if (res?.ok) {
      setAttendance((prev) => {
        const filtered = prev.filter(
          (r) =>
            !(r.worker_id === workerId && r.attendance_date === selectedDate),
        );
        return res.attendance ? [...filtered, res.attendance] : filtered;
      });
      router.refresh();
    }
  }

  async function handleSaveAdvance(e: React.FormEvent) {
    e.preventDefault();
    if (!advWorker) return;
    const amtPaise = parseRupeesToPaise(advAmount);
    if (!amtPaise) {
      toast.show({ variant: "error", message: "Enter valid advance amount." });
      return;
    }

    setSavingAdv(true);
    try {
      const res = await runWithRetry(
        () =>
          addWorkerAdvanceAction({
            worker_id: advWorker.id,
            advance_date: advDate,
            amount_paise: amtPaise,
            payment_mode: advMode,
            note: advNote || null,
          }),
        {
          toast,
          label: "Log advance",
          successMessage: `Advance logged for ${advWorker.name}.`,
        },
      );
      if (res?.ok && res.advance) {
        const saved = res.advance;
        setAdvances((prev) => [saved, ...prev]);
        setAdvWorker(null);
        setAdvAmount("");
        setAdvNote("");
        router.refresh();
      }
    } finally {
      setSavingAdv(false);
    }
  }

  async function handleDeleteAdvance(advId: string) {
    const res = await runWithRetry(
      () => softDeleteWorkerAdvanceAction(advId),
      { toast, label: "Remove advance", successMessage: "Advance removed." },
    );
    if (res?.ok) {
      setAdvances((prev) => prev.filter((a) => a.id !== advId));
      router.refresh();
    }
  }

  async function handleArchiveWorker(workerId: string, name: string) {
    const res = await runWithRetry(() => softDeleteWorkerAction(workerId), {
      toast,
      label: "Archive worker",
      successMessage: `${name} archived.`,
    });
    if (res?.ok) {
      setWorkers((prev) => prev.filter((w) => w.id !== workerId));
      router.refresh();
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
            ॥ शोभा च किचन ॥ · Present-by-Default Roster
          </p>
          <h1 className="font-serif mt-0.5 text-[24px] font-semibold leading-tight tracking-tight text-[#24150E] lg:text-[28px]">
            Staff Attendance &amp; Payroll
          </h1>
        </div>

        <Button type="button" onClick={openNewWorkerDrawer}>
          <UserPlus className="h-4 w-4" strokeWidth={1.6} />
          <span>Add Worker</span>
        </Button>
      </div>

      {/* KPI Card */}
      <Card>
        <div className="grid grid-cols-3 divide-x divide-[#F2E7D6]">
          <div className="p-3.5 text-center">
            <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#6E5141]">
              Present Today
            </p>
            <p className="font-serif mt-1 text-[22px] font-semibold text-[#1F5E3B] tabular-nums">
              {presentCount}/{payrolls.length}
            </p>
          </div>
          <div className="p-3.5 text-center">
            <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#6E5141]">
              Paid Leave Policy
            </p>
            <p className="font-serif mt-1 text-[20px] font-semibold text-[#DF6A18] tabular-nums">
              2d / mo
            </p>
          </div>
          <div className="p-3.5 text-center">
            <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#6E5141]">
              Month Net Due
            </p>
            <p className="font-serif mt-1 text-[20px] font-semibold text-[#24150E] tabular-nums">
              {formatPaiseToRupees(totalNetPayablePaise)}
            </p>
          </div>
        </div>
      </Card>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SegmentedTabs
          value={tab}
          onChange={setTab}
          className="sm:w-72"
          options={[
            { value: "attendance", label: "Daily Tap" },
            { value: "payroll", label: `Payroll (${activeMonth})` },
          ]}
        />

        <Input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          className="sm:w-44 min-h-10 h-10 text-xs tabular-nums"
          aria-label="Attendance date"
        />
      </div>

      {payrolls.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-center space-y-2">
            <p className="text-sm font-semibold text-[#24150E]">
              No staff members added yet
            </p>
            <p className="text-xs text-[#6E5141]">
              Add your Chapati/Bhakari, Main Cook, and Counter team members.
              Everyone defaults to Present every day—only tap absentees.
            </p>
          </CardContent>
        </Card>
      ) : tab === "attendance" ? (
        <Card>
          <CardContent className="p-4 divide-y divide-[#F2E7D6]">
            {payrolls.map(({ worker }) => {
              const record = attendanceForSelectedDate.get(worker.id);
              const currentStatus: AttendanceStatus =
                (record?.status as AttendanceStatus) ?? "present";

              return (
                <div
                  key={worker.id}
                  className="py-3 first:pt-0 last:pb-0 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <p className="text-sm font-semibold text-[#24150E]">
                          {worker.name}
                        </p>
                        <Badge>{worker.role}</Badge>
                        <Badge
                          variant={
                            worker.branch === "SHOP_69" ? "veg" : "nonveg"
                          }
                        >
                          {worker.branch === "SHOP_69"
                            ? "69"
                            : worker.branch === "SHOP_118"
                              ? "118"
                              : "Both"}
                        </Badge>
                      </div>
                    </div>

                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setAdvWorker(worker);
                        setAdvDate(selectedDate);
                        setAdvAmount("");
                        setAdvNote("");
                      }}
                    >
                      <Banknote className="h-3.5 w-3.5 text-[#DF6A18]" strokeWidth={1.6} />
                      <span>Advance</span>
                    </Button>
                  </div>

                  <div className="grid grid-cols-4 gap-1.5">
                    {ATTENDANCE_STATUSES.map((st) => {
                      const active = currentStatus === st;
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => handleAttendanceToggle(worker.id, st)}
                          className={cn(
                            "min-h-9 rounded-lg border px-1.5 text-[11px] font-semibold transition-colors cursor-pointer",
                            active
                              ? st === "present"
                                ? "border-[#1F5E3B] bg-[#1F5E3B] text-white"
                                : st === "absent"
                                  ? "border-[#991B1B] bg-[#991B1B] text-white"
                                  : "border-[#DF6A18] bg-[#DF6A18] text-white"
                              : "border-[#E8D9C3] bg-[#FBF6EE] text-[#6E5141] hover:text-[#24150E]",
                          )}
                        >
                          {ATTENDANCE_STATUS_LABELS[st]}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {payrolls.map((p) => {
            const workerAdvances = advances.filter(
              (a) =>
                !a.is_deleted &&
                a.worker_id === p.worker.id &&
                a.advance_date.startsWith(activeMonth),
            );
            const waSlipUrl = buildSalarySlipWaUrl({
              worker: p.worker,
              monthLabel: activeMonth,
              absentDays: p.absentDays,
              halfDays: p.halfDays,
              paidLeaveDays: p.paidLeaveDays,
              deductionPaise: p.deductionPaise,
              totalAdvancesPaise: p.totalAdvancesPaise,
              netPayablePaise: p.netPayablePaise,
            });

            return (
              <Card key={p.worker.id}>
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h2 className="text-sm font-semibold text-[#24150E]">
                          {p.worker.name}
                        </h2>
                        <Badge>{p.worker.role}</Badge>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#6E5141] tabular-nums">
                        Base {formatPaiseToRupees(p.worker.monthly_salary_paise)} ·{" "}
                        {p.absentDays}A / {p.paidLeaveDays}PL / {p.halfDays}HD
                        {p.unpaidHalfUnits > 0
                          ? ` · -${formatPaiseToRupees(p.deductionPaise)} unpaid leave`
                          : " · 0 leave deduction"}
                      </p>
                    </div>

                    <div className="text-right shrink-0 tabular-nums">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#9E8271]">
                        Net Payable
                      </p>
                      <p className="font-serif text-[20px] font-semibold text-[#1F5E3B]">
                        {formatPaiseToRupees(p.netPayablePaise)}
                      </p>
                    </div>
                  </div>

                  {workerAdvances.length > 0 ? (
                    <div className="rounded-xl bg-[#FBF6EE] px-3 py-2 divide-y divide-[#F2E7D6]">
                      {workerAdvances.map((adv) => (
                        <div
                          key={adv.id}
                          className="flex items-center justify-between py-1.5 first:pt-0 last:pb-0 text-xs tabular-nums"
                        >
                          <span className="text-[#6E5141]">
                            {adv.advance_date} · {adv.payment_mode}
                            {adv.note ? ` · ${adv.note}` : ""}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-[#991B1B]">
                              -{formatPaiseToRupees(adv.amount_paise)}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDeleteAdvance(adv.id)}
                              aria-label="Delete advance"
                              className="text-[#9E8271] hover:text-[#991B1B] cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : null}

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setAdvWorker(p.worker);
                        setAdvDate(selectedDate);
                        setAdvAmount("");
                        setAdvNote("");
                      }}
                    >
                      <Plus className="h-3.5 w-3.5" strokeWidth={1.6} />
                      <span>Log Advance</span>
                    </Button>

                    {waSlipUrl ? (
                      <a
                        href={waSlipUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#C9E4D2] bg-[#EBF5EE] px-3 text-xs font-semibold text-[#1F5E3B] hover:bg-[#DCF0E2]"
                      >
                        <MessageCircle className="h-3.5 w-3.5" strokeWidth={1.6} />
                        <span>WA Salary Slip</span>
                      </a>
                    ) : null}

                    <div className="ml-auto flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditWorkerDrawer(p.worker)}
                        aria-label={`Edit ${p.worker.name}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E8D9C3] bg-white text-[#6E5141] cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" strokeWidth={1.6} />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleArchiveWorker(p.worker.id, p.worker.name)
                        }
                        aria-label={`Archive ${p.worker.name}`}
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

      {/* Add/Edit Worker Drawer */}
      <MobileDrawer
        open={workerDrawerOpen}
        onClose={() => setWorkerDrawerOpen(false)}
        title={editingWorker ? "Edit Worker" : "Add Staff Member"}
        subtitle="Present-by-default attendance with automatic leave allowance"
        footer={
          <Button
            type="submit"
            form="worker-form"
            className="w-full"
            disabled={savingWorker}
          >
            {savingWorker
              ? "Saving..."
              : editingWorker
                ? "Update Worker"
                : "Save Worker"}
          </Button>
        }
      >
        <form id="worker-form" onSubmit={handleSaveWorker} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6E5141]">
                Name
              </label>
              <Input
                required
                value={wName}
                onChange={(e) => setWName(e.target.value)}
                placeholder="Sunita Tai"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6E5141]">
                WhatsApp Phone
              </label>
              <Input
                value={wPhone}
                onChange={(e) => setWPhone(e.target.value)}
                placeholder="9820012345"
                inputMode="tel"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6E5141]">
              Role
            </label>
            <div className="flex flex-wrap gap-1.5">
              {WORKER_ROLES.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setWRole(r)}
                  className={cn(
                    "min-h-8 rounded-full border px-3 text-xs font-semibold cursor-pointer",
                    wRole === r
                      ? "border-[#2D1810] bg-[#2D1810] text-white"
                      : "border-[#E8D9C3] bg-white text-[#6E5141]",
                  )}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6E5141]">
              Branch Assignment
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {WORKER_BRANCHES.map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setWBranch(b)}
                  className={cn(
                    "min-h-9 rounded-xl border px-2 text-xs font-semibold cursor-pointer",
                    wBranch === b
                      ? "border-[#A61C1C] bg-[#A61C1C] text-white"
                      : "border-[#E8D9C3] bg-white text-[#6E5141]",
                  )}
                >
                  {b === "SHOP_69"
                    ? "Shop 69"
                    : b === "SHOP_118"
                      ? "Shop 118"
                      : "Both"}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6E5141]">
                Monthly Salary (₹)
              </label>
              <Input
                required
                value={wSalary}
                onChange={(e) => setWSalary(e.target.value)}
                placeholder="12000"
                inputMode="decimal"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6E5141]">
                Paid Leaves / Month
              </label>
              <Input
                required
                value={wPaidLeaves}
                onChange={(e) => setWPaidLeaves(e.target.value)}
                placeholder="2"
                inputMode="numeric"
              />
            </div>
          </div>
        </form>
      </MobileDrawer>

      {/* Log Advance Drawer */}
      <MobileDrawer
        open={Boolean(advWorker)}
        onClose={() => setAdvWorker(null)}
        title={`Salary Advance · ${advWorker?.name ?? ""}`}
        subtitle="Deducted automatically from month-end net payable"
        footer={
          <Button
            type="submit"
            form="advance-form"
            className="w-full"
            disabled={savingAdv}
          >
            {savingAdv ? "Logging..." : "Save Advance"}
          </Button>
        }
      >
        <form id="advance-form" onSubmit={handleSaveAdvance} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6E5141]">
                Amount (₹)
              </label>
              <Input
                required
                value={advAmount}
                onChange={(e) => setAdvAmount(e.target.value)}
                placeholder="1500"
                inputMode="decimal"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6E5141]">
                Date
              </label>
              <Input
                type="date"
                required
                value={advDate}
                onChange={(e) => setAdvDate(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {(["CASH", "UPI"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setAdvMode(m)}
                className={cn(
                  "min-h-10 rounded-xl border text-xs font-semibold cursor-pointer",
                  advMode === m
                    ? "border-[#2D1810] bg-[#2D1810] text-white"
                    : "border-[#E8D9C3] bg-white text-[#6E5141]",
                )}
              >
                {m}
              </button>
            ))}
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6E5141]">
              Note
            </label>
            <Input
              value={advNote}
              onChange={(e) => setAdvNote(e.target.value)}
              placeholder="Optional note"
            />
          </div>
        </form>
      </MobileDrawer>
    </div>
  );
}
