import "server-only";

import { google } from "googleapis";
import {
  formatPaisePlainDecimal,
  type VendorUdhariBalanceViewRow,
} from "@/features/money-vendors/schema";
import type { Database } from "@/lib/supabase/database.types";

type WeeklyAuditRow = Database["public"]["Tables"]["weekly_audits"]["Row"];

export interface SheetsSyncResult {
  configured: boolean;
  ok: boolean;
  error?: string;
  updated?: number;
  appended?: number;
}

const WEEKLY_AUDITS_TAB = "Weekly_Audits";
const VENDOR_BALANCES_TAB = "Vendor_Balances";

const WEEKLY_AUDIT_HEADERS = [
  "week_start",
  "branch",
  "cash_rupees",
  "upi_rupees",
  "revenue_rupees",
  "vendor_spend_rupees",
  "fixed_rent_share_rupees",
  "net_profit_rupees",
  "synced_at",
];

const VENDOR_BALANCE_HEADERS = [
  "vendor_id",
  "name",
  "category",
  "branch_scope",
  "outstanding_rupees",
  "credit_bills_rupees",
  "settlements_rupees",
  "last_txn_date",
  "synced_at",
];

export function isSheetsConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_SHEETS_CLIENT_EMAIL?.trim() &&
      process.env.GOOGLE_SHEETS_PRIVATE_KEY?.trim() &&
      process.env.GOOGLE_SHEETS_SPREADSHEET_ID?.trim(),
  );
}

async function ensureTabsAndHeaders(
  sheets: ReturnType<typeof google.sheets>,
  spreadsheetId: string,
) {
  const meta = await sheets.spreadsheets.get({ spreadsheetId });
  const existingTitles = new Set(
    (meta.data.sheets ?? []).map((s) => s.properties?.title).filter(Boolean),
  );

  const requests: Array<{ addSheet: { properties: { title: string } } }> = [];
  if (!existingTitles.has(WEEKLY_AUDITS_TAB)) {
    requests.push({ addSheet: { properties: { title: WEEKLY_AUDITS_TAB } } });
  }
  if (!existingTitles.has(VENDOR_BALANCES_TAB)) {
    requests.push({ addSheet: { properties: { title: VENDOR_BALANCES_TAB } } });
  }

  if (requests.length > 0) {
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: { requests },
    });
  }

  await Promise.all([
    sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `${WEEKLY_AUDITS_TAB}!A1:I1`,
      valueInputOption: "RAW",
      requestBody: { values: [WEEKLY_AUDIT_HEADERS] },
    }),
    sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `${VENDOR_BALANCES_TAB}!A1:I1`,
      valueInputOption: "RAW",
      requestBody: { values: [VENDOR_BALANCE_HEADERS] },
    }),
  ]);
}

async function upsertRowsByKey(params: {
  sheets: ReturnType<typeof google.sheets>;
  spreadsheetId: string;
  tabName: string;
  keyColumnsRange: string;
  keyBuilder: (row: string[]) => string;
  targetRows: Array<{ key: string; values: string[] }>;
}): Promise<{ updated: number; appended: number }> {
  const {
    sheets,
    spreadsheetId,
    tabName,
    keyColumnsRange,
    keyBuilder,
    targetRows,
  } = params;

  const existingRes = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: `${tabName}!${keyColumnsRange}`,
  });

  const existingValues = existingRes.data.values ?? [];
  const rowIndexByKey = new Map<string, number>();

  for (let i = 1; i < existingValues.length; i += 1) {
    const row = existingValues[i] as string[];
    const key = keyBuilder(row);
    if (key) {
      rowIndexByKey.set(key, i + 1); // 1-based sheet row
    }
  }

  const toAppend: string[][] = [];
  let updated = 0;

  for (const target of targetRows) {
    const existingRowNum = rowIndexByKey.get(target.key);
    if (existingRowNum) {
      await sheets.spreadsheets.values.update({
        spreadsheetId,
        range: `${tabName}!A${existingRowNum}:I${existingRowNum}`,
        valueInputOption: "RAW",
        requestBody: { values: [target.values] },
      });
      updated += 1;
    } else {
      toAppend.push(target.values);
    }
  }

  if (toAppend.length > 0) {
    await sheets.spreadsheets.values.append({
      spreadsheetId,
      range: `${tabName}!A:I`,
      valueInputOption: "RAW",
      insertDataOption: "INSERT_ROWS",
      requestBody: { values: toAppend },
    });
  }

  return { updated, appended: toAppend.length };
}

export async function syncToGoogleSheets(params: {
  audits: WeeklyAuditRow[];
  vendorBalances: VendorUdhariBalanceViewRow[];
}): Promise<SheetsSyncResult> {
  if (!isSheetsConfigured()) {
    return { configured: false, ok: false };
  }

  try {
    const clientEmail = process.env.GOOGLE_SHEETS_CLIENT_EMAIL!.trim();
    const privateKey = process.env
      .GOOGLE_SHEETS_PRIVATE_KEY!.trim()
      .replace(/\\n/g, "\n");
    const spreadsheetId = process.env.GOOGLE_SHEETS_SPREADSHEET_ID!.trim();

    const auth = new google.auth.JWT({
      email: clientEmail,
      key: privateKey,
      scopes: ["https://www.googleapis.com/auth/spreadsheets"],
    });

    const sheets = google.sheets({ version: "v4", auth });
    await ensureTabsAndHeaders(sheets, spreadsheetId);

    const syncedAt = new Date().toISOString();

    const auditTargets = params.audits.map((a) => {
      const revenue = a.cash_total_paise + a.upi_total_paise;
      return {
        key: `${a.week_start_date}::${a.branch}`,
        values: [
          a.week_start_date,
          a.branch,
          formatPaisePlainDecimal(a.cash_total_paise),
          formatPaisePlainDecimal(a.upi_total_paise),
          formatPaisePlainDecimal(revenue),
          formatPaisePlainDecimal(a.vendor_spend_paise),
          formatPaisePlainDecimal(a.fixed_rent_share_paise),
          formatPaisePlainDecimal(a.net_profit_paise),
          syncedAt,
        ],
      };
    });

    const vendorTargets = params.vendorBalances
      .filter((v) => Boolean(v.vendor_id))
      .map((v) => ({
        key: v.vendor_id!,
        values: [
          v.vendor_id!,
          v.name ?? "",
          v.category ?? "",
          v.branch_scope ?? "",
          formatPaisePlainDecimal(v.outstanding_paise ?? 0),
          formatPaisePlainDecimal(v.credit_bills_paise ?? 0),
          formatPaisePlainDecimal(v.settlements_paise ?? 0),
          v.last_txn_date ?? "",
          syncedAt,
        ],
      }));

    const auditRes = await upsertRowsByKey({
      sheets,
      spreadsheetId,
      tabName: WEEKLY_AUDITS_TAB,
      keyColumnsRange: "A:B",
      keyBuilder: (row) => (row[0] && row[1] ? `${row[0]}::${row[1]}` : ""),
      targetRows: auditTargets,
    });

    const vendorRes = await upsertRowsByKey({
      sheets,
      spreadsheetId,
      tabName: VENDOR_BALANCES_TAB,
      keyColumnsRange: "A:A",
      keyBuilder: (row) => row[0] ?? "",
      targetRows: vendorTargets,
    });

    return {
      configured: true,
      ok: true,
      updated: auditRes.updated + vendorRes.updated,
      appended: auditRes.appended + vendorRes.appended,
    };
  } catch (err) {
    return {
      configured: true,
      ok: false,
      error:
        err instanceof Error ? err.message : "Google Sheets sync failed.",
    };
  }
}
