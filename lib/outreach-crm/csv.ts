import { parseCsv } from "@/lib/crm-leads/model";
import { brokerageDedupeKey } from "./dedupe";
import { marketSendGate, normalizeProvince } from "./market-rules";
import { parseOutreachRole, type OutreachCrmRole } from "./model";

export const OUTREACH_CRM_CSV_HEADERS = [
  "brokerage",
  "contact_name",
  "role",
  "email",
  "phone",
  "city",
  "province",
  "address",
  "date_found",
] as const;

export type OutreachCrmCsvRow = {
  line: number;
  brokerage: string;
  contactName: string;
  role: OutreachCrmRole;
  email: string;
  phone: string;
  city: string;
  province: string;
  address: string;
  dateFound: string;
  brokerageKey: string;
};

export type OutreachCrmCsvPreviewRow = OutreachCrmCsvRow & {
  duplicate: boolean;
  duplicateOf: string | null;
  blocked: boolean;
  held: boolean;
  gateLabel: string | null;
  errors: string[];
  importable: boolean;
};

function headerIndex(headers: string[], name: string): number {
  return headers.findIndex((header) => header.trim().toLowerCase() === name);
}

export function parseOutreachCrmCsv(text: string): { rows: OutreachCrmCsvRow[]; error: string | null } {
  const table = parseCsv(text);
  if (table.length === 0) return { rows: [], error: "empty" };
  const headers = table[0].map((cell) => cell.trim().toLowerCase());
  const missing = OUTREACH_CRM_CSV_HEADERS.filter((name) => headerIndex(headers, name) < 0);
  if (missing.length) return { rows: [], error: "missing_columns" };

  const idx = Object.fromEntries(OUTREACH_CRM_CSV_HEADERS.map((name) => [name, headerIndex(headers, name)])) as Record<
    (typeof OUTREACH_CRM_CSV_HEADERS)[number],
    number
  >;

  const rows: OutreachCrmCsvRow[] = [];
  for (let i = 1; i < table.length; i += 1) {
    const line = table[i];
    if (line.every((cell) => !cell.trim())) continue;
    const brokerage = (line[idx.brokerage] || "").trim();
    const province = normalizeProvince(line[idx.province] || "");
    rows.push({
      line: i + 1,
      brokerage,
      contactName: (line[idx.contact_name] || "").trim(),
      role: parseOutreachRole(line[idx.role] || ""),
      email: (line[idx.email] || "").trim(),
      phone: (line[idx.phone] || "").trim(),
      city: (line[idx.city] || "").trim(),
      province,
      address: (line[idx.address] || "").trim(),
      dateFound: (line[idx.date_found] || "").trim(),
      brokerageKey: brokerageDedupeKey(brokerage, province),
    });
  }
  return { rows, error: null };
}

export function previewOutreachCrmImport(input: {
  rows: OutreachCrmCsvRow[];
  existingKeys: Iterable<string>;
  novaScotiaHoldUntil?: string | null;
  now?: Date;
}): OutreachCrmCsvPreviewRow[] {
  const existing = new Set([...input.existingKeys].filter(Boolean));
  const seen = new Map<string, string>();
  return input.rows.map((row) => {
    const errors: string[] = [];
    if (!row.brokerage) errors.push("brokerage");
    if (!row.contactName) errors.push("contact_name");
    if (!row.brokerageKey) errors.push("brokerage");
    const gate = marketSendGate(row.province, {
      now: input.now,
      novaScotiaHoldUntil: input.novaScotiaHoldUntil,
    });
    const duplicateExisting = existing.has(row.brokerageKey);
    const duplicateInFile = seen.has(row.brokerageKey);
    const duplicate = duplicateExisting || duplicateInFile;
    if (!duplicate && row.brokerageKey) seen.set(row.brokerageKey, row.brokerage);
    const blocked = !gate.allowed && gate.reason === "quebec_blocked";
    const held = !gate.allowed && gate.reason === "nova_scotia_held";
    return {
      ...row,
      duplicate,
      duplicateOf: duplicateExisting ? "existing" : duplicateInFile ? "file" : null,
      blocked,
      held,
      gateLabel: gate.allowed ? null : gate.label,
      errors,
      importable: errors.length === 0 && !duplicate,
    };
  });
}
