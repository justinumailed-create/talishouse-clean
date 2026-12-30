import { normalizeProvince } from "./market-rules";

/** Collapse a brokerage name for the unique CRM key. */
export function normalizeBrokerageName(name: string | null | undefined): string {
  return (name || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\b(inc|ltd|limited|llc|corp|corporation|realty|real estate|brokerage)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Unique brokerage key: normalized name plus province.
 * Dedupe is by brokerage, not by email.
 */
export function brokerageDedupeKey(
  brokerageName: string | null | undefined,
  province: string | null | undefined,
): string {
  const name = normalizeBrokerageName(brokerageName);
  const region = normalizeProvince(province).toLowerCase();
  if (!name) return "";
  return region ? `${name}|${region}` : name;
}

export function sameBrokerage(
  a: { brokerageName: string; province: string | null | undefined },
  b: { brokerageName: string; province: string | null | undefined },
): boolean {
  const left = brokerageDedupeKey(a.brokerageName, a.province);
  const right = brokerageDedupeKey(b.brokerageName, b.province);
  return Boolean(left) && left === right;
}
