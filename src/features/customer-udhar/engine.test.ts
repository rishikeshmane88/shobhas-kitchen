import { describe, expect, it } from "vitest";
import { computeCustomerFifoLedger } from "@/features/customer-udhar/engine";
import type { CustomerUdharEntryRow } from "@/features/customer-udhar/schema";

function makeEntry(
  id: string,
  entry_date: string,
  entry_type: "CHARGE" | "PAYMENT",
  amount_paise: number,
  is_deleted = false,
): CustomerUdharEntryRow {
  return {
    id,
    customer_id: "c1",
    entry_date,
    entry_type,
    amount_paise,
    payment_mode: entry_type === "PAYMENT" ? "UPI" : null,
    note: null,
    is_deleted,
    deleted_at: is_deleted ? "2026-12-18T00:00:00Z" : null,
    created_at: `${entry_date}T10:00:00Z`,
    updated_at: `${entry_date}T10:00:00Z`,
  };
}

describe("customer-udhar FIFO ledger", () => {
  it("settles oldest charges first and marks partial + unpaid statuses accurately", () => {
    const entries: CustomerUdharEntryRow[] = [
      makeEntry("c-1", "2026-12-01", "CHARGE", 10_000), // ₹100
      makeEntry("c-2", "2026-12-05", "CHARGE", 15_000), // ₹150
      makeEntry("c-3", "2026-12-10", "CHARGE", 20_000), // ₹200
      makeEntry("p-1", "2026-12-08", "PAYMENT", 18_000), // ₹180 -> settles c-1 + ₹80 of c-2
      makeEntry("del", "2026-12-09", "CHARGE", 99_900, true), // ignored
    ];

    const ledger = computeCustomerFifoLedger(entries, "2026-12-18");

    expect(ledger.totalChargedPaise).toBe(45_000);
    expect(ledger.totalPaidPaise).toBe(18_000);
    expect(ledger.balanceDuePaise).toBe(27_000);
    expect(ledger.advanceCreditPaise).toBe(0);

    expect(ledger.allocations[0].status).toBe("settled");
    expect(ledger.allocations[0].remainingPaise).toBe(0);

    expect(ledger.allocations[1].status).toBe("partial");
    expect(ledger.allocations[1].paidPaise).toBe(8_000);
    expect(ledger.allocations[1].remainingPaise).toBe(7_000);

    expect(ledger.allocations[2].status).toBe("unpaid");
    expect(ledger.allocations[2].remainingPaise).toBe(20_000);

    expect(ledger.oldestUnpaidDate).toBe("2026-12-05");
    expect(ledger.oldestUnpaidDays).toBe(13);
  });

  it("tracks advance credit when customer payments exceed charges", () => {
    const entries: CustomerUdharEntryRow[] = [
      makeEntry("c-1", "2026-12-10", "CHARGE", 10_000),
      makeEntry("p-1", "2026-12-12", "PAYMENT", 15_000),
    ];

    const ledger = computeCustomerFifoLedger(entries, "2026-12-18");
    expect(ledger.balanceDuePaise).toBe(-5_000);
    expect(ledger.advanceCreditPaise).toBe(5_000);
    expect(ledger.oldestUnpaidDate).toBeNull();
    expect(ledger.oldestUnpaidDays).toBeNull();
  });
});
