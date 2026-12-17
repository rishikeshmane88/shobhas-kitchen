import { z } from "zod";
import {
  formatHumanDate,
  normalizeIndianPhoneForWa,
} from "@/features/autopilot-playbook/engine";
import { formatPaiseToRupees } from "@/features/money-vendors/schema";
import type { Database } from "@/lib/supabase/database.types";

export type PartyOrderRow = Database["public"]["Tables"]["party_orders"]["Row"];

export const PARTY_ORDER_STATUSES = [
  "inquiry",
  "confirmed",
  "completed",
  "cancelled",
] as const;
export type PartyOrderStatus = (typeof PARTY_ORDER_STATUSES)[number];

export const PARTY_ORDER_STATUS_LABELS: Record<PartyOrderStatus, string> = {
  inquiry: "Inquiry",
  confirmed: "Confirmed",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const PARTY_ORDER_BRANCHES = ["SHOP_69", "SHOP_118", "BOTH"] as const;
export type PartyOrderBranch = (typeof PARTY_ORDER_BRANCHES)[number];

export const PARTY_ORDER_BRANCH_LABELS: Record<PartyOrderBranch, string> = {
  SHOP_69: "Shop 69 · Pure Veg",
  SHOP_118: "Shop 118 · Veg+NV",
  BOTH: "Both Shops",
};

export const UpsertPartyOrderSchema = z
  .object({
    id: z.string().uuid().optional(),
    customer_name: z.string().trim().min(1, "Customer name is required.").max(120),
    customer_phone: z.string().trim().max(24).optional().nullable(),
    branch: z.enum(PARTY_ORDER_BRANCHES),
    is_non_veg: z.boolean().default(false),
    event_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Valid event date required."),
    event_time: z.string().trim().max(40).optional().nullable(),
    guest_count: z.number().int().positive().max(10000).optional().nullable(),
    items_summary: z.string().trim().min(2, "Order items summary is required.").max(600),
    total_amount_paise: z.number().int().nonnegative(),
    advance_paid_paise: z.number().int().nonnegative().default(0),
    status: z.enum(PARTY_ORDER_STATUSES).default("confirmed"),
    note: z.string().trim().max(400).optional().nullable(),
  })
  .superRefine((val, ctx) => {
    if (val.branch === "SHOP_69" && val.is_non_veg) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["is_non_veg"],
        message: "Pure Veg Lock: Shop 69 party orders cannot include Non-Veg items.",
      });
    }
    if (val.advance_paid_paise > val.total_amount_paise) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["advance_paid_paise"],
        message: "Advance paid cannot exceed the total order amount.",
      });
    }
  });

export type UpsertPartyOrderInput = z.infer<typeof UpsertPartyOrderSchema>;

export function buildPartyOrderWaUrl(order: {
  customer_name: string;
  customer_phone: string | null;
  branch: Database["public"]["Enums"]["branch_code"];
  event_date: string;
  event_time: string | null;
  guest_count: number | null;
  items_summary: string;
  total_amount_paise: number;
  advance_paid_paise: number;
}): string | null {
  const waPhone = normalizeIndianPhoneForWa(order.customer_phone);
  if (!waPhone) return null;

  const balancePaise = Math.max(
    0,
    order.total_amount_paise - order.advance_paid_paise,
  );
  const branchText =
    order.branch === "SHOP_69"
      ? "Shop 69 (100% Pure Veg)"
      : order.branch === "SHOP_118"
        ? "Shop 118 (Veg & Non-Veg)"
        : "Shobha's Kitchen (Shop 69 & 118)";

  const lines = [
    `*Shobha's Kitchen · Party Order Confirmation*`,
    `Namaskar ${order.customer_name} ji,`,
    `📅 *Date:* ${formatHumanDate(order.event_date)}${order.event_time ? ` (${order.event_time})` : ""}`,
    `🏪 *Kitchen:* ${branchText}`,
  ];

  if (order.guest_count) {
    lines.push(`👥 *Guests/Plates:* ${order.guest_count}`);
  }

  lines.push(
    `🍛 *Menu:* ${order.items_summary}`,
    `💰 *Total:* ${formatPaiseToRupees(order.total_amount_paise)}`,
    `✅ *Advance Paid:* ${formatPaiseToRupees(order.advance_paid_paise)}`,
    `📌 *Balance Due:* ${formatPaiseToRupees(balancePaise)}`,
    "",
    "Thank you for choosing Shobha's Kitchen, Ulwe!",
  );

  return `https://wa.me/${waPhone}?text=${encodeURIComponent(lines.join("\n"))}`;
}
