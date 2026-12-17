"use server";

import { revalidatePath } from "next/cache";
import {
  AddWorkerAdvanceSchema,
  SetAttendanceSchema,
  UpsertWorkerSchema,
  type AddWorkerAdvanceInput,
  type SetAttendanceInput,
  type UpsertWorkerInput,
  type WorkerAdvanceRow,
  type WorkerAttendanceRow,
  type WorkerRow,
} from "@/features/staff-payroll/schema";
import { requireOwner } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";

export async function upsertWorkerAction(
  rawInput: UpsertWorkerInput,
): Promise<{ ok: boolean; worker?: WorkerRow; error?: string }> {
  await requireOwner();
  const parsed = UpsertWorkerSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid worker details.",
    };
  }

  const input = parsed.data;
  const supabase = await createClient();
  const payload = {
    name: input.name,
    role: input.role,
    phone: input.phone?.trim() || null,
    branch: input.branch,
    monthly_salary_paise: input.monthly_salary_paise,
    paid_leaves_per_month: input.paid_leaves_per_month,
  };

  if (input.id) {
    const { data, error } = await supabase
      .from("workers")
      .update(payload)
      .eq("id", input.id)
      .select("*")
      .single();

    if (error) return { ok: false, error: error.message };
    revalidatePath("/money/staff");
    revalidatePath("/money");
    return { ok: true, worker: data };
  }

  const { data, error } = await supabase
    .from("workers")
    .insert(payload)
    .select("*")
    .single();

  if (error) return { ok: false, error: error.message };
  revalidatePath("/money/staff");
  revalidatePath("/money");
  return { ok: true, worker: data };
}

export async function setWorkerAttendanceAction(
  rawInput: SetAttendanceInput,
): Promise<{
  ok: boolean;
  attendance?: WorkerAttendanceRow | null;
  error?: string;
}> {
  await requireOwner();
  const parsed = SetAttendanceSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid attendance input.",
    };
  }

  const input = parsed.data;
  const supabase = await createClient();

  if (input.status === "present") {
    const { error } = await supabase
      .from("worker_attendance")
      .delete()
      .eq("worker_id", input.worker_id)
      .eq("attendance_date", input.attendance_date);

    if (error) return { ok: false, error: error.message };
    revalidatePath("/money/staff");
    return { ok: true, attendance: null };
  }

  const { data, error } = await supabase
    .from("worker_attendance")
    .upsert(
      {
        worker_id: input.worker_id,
        attendance_date: input.attendance_date,
        status: input.status,
        note: input.note?.trim() || null,
      },
      { onConflict: "worker_id,attendance_date" },
    )
    .select("*")
    .single();

  if (error) return { ok: false, error: error.message };
  revalidatePath("/money/staff");
  return { ok: true, attendance: data };
}

export async function addWorkerAdvanceAction(
  rawInput: AddWorkerAdvanceInput,
): Promise<{ ok: boolean; advance?: WorkerAdvanceRow; error?: string }> {
  await requireOwner();
  const parsed = AddWorkerAdvanceSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid advance input.",
    };
  }

  const input = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("worker_advances")
    .insert({
      worker_id: input.worker_id,
      advance_date: input.advance_date,
      amount_paise: input.amount_paise,
      payment_mode: input.payment_mode,
      note: input.note?.trim() || null,
    })
    .select("*")
    .single();

  if (error) return { ok: false, error: error.message };
  revalidatePath("/money/staff");
  return { ok: true, advance: data };
}

export async function softDeleteWorkerAdvanceAction(
  advanceId: string,
): Promise<{ ok: boolean; error?: string }> {
  await requireOwner();
  if (!advanceId) return { ok: false, error: "Missing advance ID." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("worker_advances")
    .update({ is_deleted: true, deleted_at: new Date().toISOString() })
    .eq("id", advanceId);

  if (error) return { ok: false, error: error.message };
  revalidatePath("/money/staff");
  return { ok: true };
}

export async function softDeleteWorkerAction(
  workerId: string,
): Promise<{ ok: boolean; error?: string }> {
  await requireOwner();
  if (!workerId) return { ok: false, error: "Missing worker ID." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("workers")
    .update({
      is_active: false,
      is_deleted: true,
      deleted_at: new Date().toISOString(),
    })
    .eq("id", workerId);

  if (error) return { ok: false, error: error.message };
  revalidatePath("/money/staff");
  revalidatePath("/money");
  return { ok: true };
}
