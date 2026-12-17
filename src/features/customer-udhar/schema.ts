import { z } from "zod";
import { normalizeIndianPhoneForWa } from "@/features/autopilot-playbook/engine";
import { formatPaiseToRupees } from "@/features/money-vendors/schema";
import type { Database } from "@/lib/supabase/database.types";

export type UdharCustomerRow =
  Database["public"]["Tables"]["udhar_customers"]["Row"];
export type CustomerUdharEntryRow =
  Database["public"]["Tables"]["customer_udhar_entries"]["Row"];
export type CustomerUdharBalanceViewRow =
  Database["public"]["Views"]["v_customer_udhar_balances"]["Row"];

export const CUSTOMER_BRANCHES = ["SHOP_69", "SHOP_118", "BOTH"] as const;
export type CustomerBranch = (typeof CUSTOMER_BRANCHES)[number];

export const UDHAR_ENTRY_TYPES = ["CHARGE", "PAYMENT"] as const;
export type UdharEntryType = (typeof UDHAR_ENTRY_TYPES)[number];

export const UpsertUdharCustomerSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1, "Customer name is required.").max(120),
  phone: z.string().trim().max(24).optional().nullable(),
  branch: z.enum(CUSTOMER_BRANCHES).default("SHOP_69"),
  note: z.string().trim().max(200).optional().nullable(),
});

export type UpsertUdharCustomerInput = z.infer<typeof UpsertUdharCustomerSchema>;

export const AddCustomerUdharEntrySchema = z
  .object({
    customer_id: z.string().uuid(),
    entry_date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Valid entry date required."),
    entry_type: z.enum(UDHAR_ENTRY_TYPES),
    amount_paise: z.number().int().positive("Amount must be greater than zero."),
    payment_mode: z.enum(["CASH", "UPI"]).optional().nullable(),
    note: z.string().trim().max(200).optional().nullable(),
  })
  .superRefine((val, ctx) => {
    if (val.entry_type === "PAYMENT" && !val.payment_mode) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["payment_mode"],
        message: "Select Cash or UPI for customer payment.",
      });
    }
  });

export type AddCustomerUdharEntryInput = z.infer<
  typeof AddCustomerUdharEntrySchema
>;

export function buildCustomerUdharReminderWaUrl(params: {
  name: string;
  phone: string | null;
  balanceDuePaise: number;
  oldestUnpaidDate: string | null;
}): string | null {
  const waPhone = normalizeIndianPhoneForWa(params.phone);
  if (!waPhone || params.balanceDuePaise <= 0) return null;

  const lines = [
    `*Shobha's Kitchen · Khata Balance Reminder*`,
    `Namaskar ${params.name} ji,`,
    `Your current pending tiffin/meal balance is *${formatPaiseToRupees(params.balanceDuePaise)}*${params.oldestUnpaidDate ? ` (oldest unpaid entry: ${params.oldestUnpaidDate})` : ""}.`,
    "",
    "Kindly settle via Cash or UPI at the counter when convenient. Thank you! 🙏",
  ];

  return `https://wa.me/${waPhone}?text=${encodeURIComponent(lines.join("\n"))}`;
}
