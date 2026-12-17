import { describe, expect, it } from "vitest";
import {
  getPartyOrderBalancePaise,
  summarizePartyOrders,
} from "@/features/party-orders/engine";
import {
  UpsertPartyOrderSchema,
  type PartyOrderRow,
} from "@/features/party-orders/schema";

function makeOrder(overrides: Partial<PartyOrderRow>): PartyOrderRow {
  const now = "2026-12-18T00:00:00Z";
  return {
    id: overrides.id ?? "o1",
    customer_name: overrides.customer_name ?? "Patil Family",
    customer_phone: overrides.customer_phone ?? "9820012345",
    branch: overrides.branch ?? "SHOP_69",
    is_non_veg: overrides.is_non_veg ?? false,
    event_date: overrides.event_date ?? "2026-12-19",
    event_time: overrides.event_time ?? "7:30 PM",
    guest_count: overrides.guest_count ?? 40,
    items_summary: overrides.items_summary ?? "Puran Poli Thali x 40",
    total_amount_paise: overrides.total_amount_paise ?? 600_000,
    advance_paid_paise: overrides.advance_paid_paise ?? 200_000,
    status: overrides.status ?? "confirmed",
    note: overrides.note ?? null,
    is_deleted: overrides.is_deleted ?? false,
    deleted_at: overrides.deleted_at ?? null,
    created_at: now,
    updated_at: now,
  };
}

describe("party-orders engine & schema", () => {
  it("computes remaining balance and upcoming 3-day orders accurately", () => {
    const orders: PartyOrderRow[] = [
      makeOrder({
        id: "soon-1",
        event_date: "2026-12-19",
        total_amount_paise: 600_000,
        advance_paid_paise: 200_000,
        status: "confirmed",
      }),
      makeOrder({
        id: "later-1",
        event_date: "2026-12-25",
        total_amount_paise: 1_000_000,
        advance_paid_paise: 300_000,
        status: "confirmed",
      }),
      makeOrder({
        id: "past-1",
        event_date: "2026-12-15",
        status: "completed",
      }),
      makeOrder({
        id: "cancelled-1",
        event_date: "2026-12-19",
        total_amount_paise: 500_000,
        advance_paid_paise: 0,
        status: "cancelled",
      }),
    ];

    expect(getPartyOrderBalancePaise(orders[0])).toBe(400_000);

    const summary = summarizePartyOrders(orders, "2026-12-18");
    expect(summary.upcomingSoon).toHaveLength(1);
    expect(summary.upcomingSoon[0].id).toBe("soon-1");
    expect(summary.confirmedCount).toBe(2);
    expect(summary.totalPendingBalancePaise).toBe(1_100_000);
    expect(summary.totalConfirmedValuePaise).toBe(1_600_000);
  });

  it("enforces Shop 69 pure-veg lock and advance <= total in Zod schema", () => {
    const badVeg = UpsertPartyOrderSchema.safeParse({
      customer_name: "Deshmukh",
      branch: "SHOP_69",
      is_non_veg: true,
      event_date: "2026-12-20",
      items_summary: "Chicken Biryani",
      total_amount_paise: 500_000,
      advance_paid_paise: 100_000,
    });
    expect(badVeg.success).toBe(false);

    const badAdvance = UpsertPartyOrderSchema.safeParse({
      customer_name: "Deshmukh",
      branch: "SHOP_118",
      is_non_veg: true,
      event_date: "2026-12-20",
      items_summary: "Chicken Biryani",
      total_amount_paise: 500_000,
      advance_paid_paise: 600_000,
    });
    expect(badAdvance.success).toBe(false);
  });
});
