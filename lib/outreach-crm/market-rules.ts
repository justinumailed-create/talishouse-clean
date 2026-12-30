/**
 * Outreach CRM market rules. Keep every province gate in this file.
 *
 * Priority: Newfoundland and Labrador, Prince Edward Island, New Brunswick, then Ontario.
 * Quebec is blocked (French only). Nova Scotia is held until an admin-set date.
 */

export const OUTREACH_PROVINCE_PRIORITY = ["NL", "PE", "NB", "ON"] as const;

export const QUEBEC_BLOCK_REASON = "blocked: French only";

export const DEFAULT_NOVA_SCOTIA_HOLD_UNTIL = "2027-02-15";

export const RESEARCH_SAMPLE_SIZE = 20;

export const TARGET_MARKET_COUNT = 60;

export type OutreachProvinceCode =
  | "NL"
  | "PE"
  | "NS"
  | "NB"
  | "QC"
  | "ON"
  | "MB"
  | "SK"
  | "AB"
  | "BC"
  | "YT"
  | "NT"
  | "NU"
  | string;

const PROVINCE_ALIASES: Record<string, string> = {
  nl: "NL",
  newfoundland: "NL",
  "newfoundland and labrador": "NL",
  "newfoundland & labrador": "NL",
  nfld: "NL",
  pe: "PE",
  pei: "PE",
  "prince edward island": "PE",
  ns: "NS",
  "nova scotia": "NS",
  nb: "NB",
  "new brunswick": "NB",
  qc: "QC",
  pq: "QC",
  quebec: "QC",
  québec: "QC",
  on: "ON",
  ontario: "ON",
  mb: "MB",
  manitoba: "MB",
  sk: "SK",
  saskatchewan: "SK",
  ab: "AB",
  alberta: "AB",
  bc: "BC",
  "british columbia": "BC",
  yt: "YT",
  yukon: "YT",
  nt: "NT",
  "northwest territories": "NT",
  nu: "NU",
  nunavut: "NU",
};

export function normalizeProvince(value: string | null | undefined): string {
  const raw = (value || "").trim();
  if (!raw) return "";
  const key = raw.toLowerCase().replace(/\./g, "").replace(/\s+/g, " ");
  return PROVINCE_ALIASES[key] || raw.toUpperCase();
}

export function provincePriorityRank(province: string | null | undefined): number {
  const code = normalizeProvince(province);
  const index = (OUTREACH_PROVINCE_PRIORITY as readonly string[]).indexOf(code);
  if (index >= 0) return index;
  if (code === "NS") return OUTREACH_PROVINCE_PRIORITY.length;
  if (code === "QC") return OUTREACH_PROVINCE_PRIORITY.length + 2;
  return OUTREACH_PROVINCE_PRIORITY.length + 1;
}

export type MarketSendGate =
  | { allowed: true; province: string }
  | { allowed: false; province: string; reason: "quebec_blocked" | "nova_scotia_held" | "missing_province"; label: string };

export function novaScotiaHoldUntil(value: string | null | undefined): string {
  const raw = (value || "").trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : DEFAULT_NOVA_SCOTIA_HOLD_UNTIL;
}

export function marketSendGate(
  province: string | null | undefined,
  options: { now?: Date; novaScotiaHoldUntil?: string | null } = {},
): MarketSendGate {
  const code = normalizeProvince(province);
  if (!code) {
    return { allowed: false, province: "", reason: "missing_province", label: "Province is required before sending." };
  }
  if (code === "QC") {
    return { allowed: false, province: code, reason: "quebec_blocked", label: QUEBEC_BLOCK_REASON };
  }
  if (code === "NS") {
    const until = novaScotiaHoldUntil(options.novaScotiaHoldUntil);
    const now = options.now ?? new Date();
    const today = now.toISOString().slice(0, 10);
    if (today < until) {
      return {
        allowed: false,
        province: code,
        reason: "nova_scotia_held",
        label: `held until ${until}`,
      };
    }
  }
  return { allowed: true, province: code };
}

export function isQuebecBlocked(province: string | null | undefined): boolean {
  return normalizeProvince(province) === "QC";
}

export function isNovaScotiaHeld(
  province: string | null | undefined,
  options: { now?: Date; novaScotiaHoldUntil?: string | null } = {},
): boolean {
  const gate = marketSendGate(province, options);
  return !gate.allowed && gate.reason === "nova_scotia_held";
}
