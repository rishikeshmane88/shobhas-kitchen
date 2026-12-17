import { diffDays } from "@/features/calendar-panchang/engine";
import type { CustomerUdharEntryRow } from "@/features/customer-udhar/schema";

export interface FifoChargeAllocation {
  entry: CustomerUdharEntryRow;
  paidPaise: number;
  remainingPaise: number;
  status: "settled" | "partial" | "unpaid";
}

export interface CustomerFifoLedger {
  allocations: FifoChargeAllocation[];
  totalChargedPaise: number;
  totalPaidPaise: number;
  balanceDuePaise: number;
  advanceCreditPaise: number;
  oldestUnpaidDate: string | null;
  oldestUnpaidDays: number | null;
}

export function computeCustomerFifoLedger(
  entries: CustomerUdharEntryRow[],
  asOf: string,
): CustomerFifoLedger {
  const active = entries
    .filter((e) => !e.is_deleted)
    .sort((a, b) => {
      const dateCmp = a.entry_date.localeCompare(b.entry_date);
      if (dateCmp !== 0) return dateCmp;
      return a.created_at.localeCompare(b.created_at);
    });

  let totalChargedPaise = 0;
  let totalPaidPaise = 0;
  const charges: CustomerUdharEntryRow[] = [];

  for (const e of active) {
    if (e.entry_type === "CHARGE") {
      totalChargedPaise += e.amount_paise;
      charges.push(e);
    } else if (e.entry_type === "PAYMENT") {
      totalPaidPaise += e.amount_paise;
    }
  }

  let remainingPool = totalPaidPaise;
  const allocations: FifoChargeAllocation[] = [];
  let oldestUnpaidDate: string | null = null;

  for (const charge of charges) {
    const paidPaise = Math.min(charge.amount_paise, Math.max(0, remainingPool));
    remainingPool -= paidPaise;
    const remainingPaise = charge.amount_paise - paidPaise;

    let status: FifoChargeAllocation["status"] = "unpaid";
    if (remainingPaise === 0) status = "settled";
    else if (paidPaise > 0) status = "partial";

    if (remainingPaise > 0 && oldestUnpaidDate === null) {
      oldestUnpaidDate = charge.entry_date;
    }

    allocations.push({
      entry: charge,
      paidPaise,
      remainingPaise,
      status,
    });
  }

  const balanceDuePaise = totalChargedPaise - totalPaidPaise;
  const advanceCreditPaise = Math.max(0, remainingPool);
  const oldestUnpaidDays =
    oldestUnpaidDate !== null ? Math.max(0, diffDays(asOf, oldestUnpaidDate)) : null;

  return {
    allocations,
    totalChargedPaise,
    totalPaidPaise,
    balanceDuePaise,
    advanceCreditPaise,
    oldestUnpaidDate,
    oldestUnpaidDays,
  };
}
