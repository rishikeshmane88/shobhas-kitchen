import { diffDays } from "@/features/calendar-panchang/engine";
import type { PartyOrderRow } from "@/features/party-orders/schema";

export interface PartyOrdersSummary {
  upcomingSoon: PartyOrderRow[];
  confirmedCount: number;
  inquiryCount: number;
  totalPendingBalancePaise: number;
  totalConfirmedValuePaise: number;
}

export function getPartyOrderBalancePaise(
  order: Pick<PartyOrderRow, "total_amount_paise" | "advance_paid_paise">,
): number {
  return Math.max(0, order.total_amount_paise - order.advance_paid_paise);
}

export function summarizePartyOrders(
  orders: PartyOrderRow[],
  todayIst: string,
  upcomingWindowDays = 3,
): PartyOrdersSummary {
  const active = orders.filter((o) => !o.is_deleted && o.status !== "cancelled");

  const upcomingSoon = active
    .filter((o) => {
      if (o.status !== "inquiry" && o.status !== "confirmed") return false;
      const daysUntil = diffDays(o.event_date, todayIst);
      return daysUntil >= 0 && daysUntil <= upcomingWindowDays;
    })
    .sort((a, b) => a.event_date.localeCompare(b.event_date));

  let confirmedCount = 0;
  let inquiryCount = 0;
  let totalPendingBalancePaise = 0;
  let totalConfirmedValuePaise = 0;

  for (const o of active) {
    if (o.status === "confirmed") {
      confirmedCount += 1;
      totalConfirmedValuePaise += o.total_amount_paise;
      totalPendingBalancePaise += getPartyOrderBalancePaise(o);
    } else if (o.status === "inquiry") {
      inquiryCount += 1;
      totalPendingBalancePaise += getPartyOrderBalancePaise(o);
    }
  }

  return {
    upcomingSoon,
    confirmedCount,
    inquiryCount,
    totalPendingBalancePaise,
    totalConfirmedValuePaise,
  };
}
