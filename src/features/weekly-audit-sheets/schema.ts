import { z } from "zod";
import { getWeekStartMonday } from "@/features/weekly-audit-sheets/engine";
import type { Database } from "@/lib/supabase/database.types";

export const SaveWeeklyAuditSchema = z
  .object({
    week_start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid week date"),
    shop69CashPaise: z.number().int().min(0).max(100_000_000_00),
    shop69UpiPaise: z.number().int().min(0).max(100_000_000_00),
    shop118CashPaise: z.number().int().min(0).max(100_000_000_00),
    shop118UpiPaise: z.number().int().min(0).max(100_000_000_00),
  })
  .superRefine((val, ctx) => {
    if (getWeekStartMonday(val.week_start) !== val.week_start) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["week_start"],
        message: "Week start must be a Monday.",
      });
    }
  });

export type SaveWeeklyAuditInput = z.infer<typeof SaveWeeklyAuditSchema>;

export const WeekKeySchema = z.object({
  week_start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export type WeeklyAuditRow =
  Database["public"]["Tables"]["weekly_audits"]["Row"];
