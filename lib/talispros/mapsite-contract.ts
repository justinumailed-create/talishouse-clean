/**
 * PMC contract (pure helpers — safe for client + server).
 *
 * Sequence (TalisU dropdown, below the divider):
 *   /talisu/talispros → /talisu/media-directory → /talisu/contract → /talisu/reg
 *
 * The Contract (Service Agreement) is unlocked with the client's agent's
 * permanent agent code (agent_admins.contract_code, migration 108). The
 * signature is captured in-house (typed name or drawn) and attributed to
 * that agent. `provider = 'in-app'`.
 */

export const PMC_PATHS = {
  talispros: "/talisu/talispros",
  mediaDirectory: "/talisu/media-directory",
  contract: "/talisu/contract",
  register: "/register",
  terms: "/talisu/terms",
  privacy: "/talisu/privacy",
} as const;

export const TALISWEBS_US_URL = "https://www.taliswebs.com";

/** Keep the client's FAST Code (and agent code) across the sequence. */
export function pmcHref(
  path: string,
  params: { fastCode?: string | null; agent?: string | null } = {},
): string {
  const q = new URLSearchParams();
  const fc = normalizeFastCodeParam(params.fastCode);
  if (fc) q.set("fastCode", fc);
  const agent = normalizeAgentCode(params.agent ?? "");
  if (agent) q.set("agent", agent);
  const qs = q.toString();
  return qs ? `${path}?${qs}` : path;
}

export function normalizeFastCodeParam(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const v = value.trim().toLowerCase();
  return /^[a-z0-9-]{2,32}$/.test(v) ? v : null;
}

/** Agent codes look like TP-XXXXXX (alphabet without 0/O/1/I/L). */
export const AGENT_CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function normalizeAgentCode(value: unknown): string {
  if (typeof value !== "string") return "";
  const raw = value.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const body = raw.startsWith("TP") ? raw.slice(2) : raw;
  if (body.length !== 6 || ![...body].every((c) => AGENT_CODE_ALPHABET.includes(c))) {
    return "";
  }
  return `TP-${body}`;
}

export type ContractSignatureFields = {
  effectiveDate?: string | null;
  clientName?: string | null;
  clientAddress?: string | null;
  property?: string | null;
  initials?: string | null;
  /** Date under the Client's signature at the end of the agreement. */
  signatureDate?: string | null;
  fee?: string | null;
  optionalServices?: string | null;
  legalRepresentation?: string | null;
  province?: string | null;
  country?: string | null;
};

const MONTH_NAMES_EN = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** English full month name or common abbreviation → 1-12, else null. */
export function monthNumber(value: string): number | null {
  const v = value.trim().toLowerCase().replace(/\.$/, "");
  if (!v) return null;
  const i = MONTH_NAMES_EN.findIndex(
    (m) => m.toLowerCase() === v || (v.length === 3 && m.toLowerCase().startsWith(v)),
  );
  if (i >= 0) return i + 1;
  if (v === "sept") return 9;
  return null;
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/**
 * Effective date written as "the {day} day of {month}, 20{year}" (year is two digits).
 * Returns a normalized "Month D, 20YY" or null when the parts are not a real date.
 */
export function normalizeEffectiveDate(day: string, month: string, year: string): string | null {
  const d = day.trim().replace(/(st|nd|rd|th)$/i, "");
  const y = year.trim();
  if (!/^\d{1,2}$/.test(d) || !/^\d{2}$/.test(y)) return null;
  const m = monthNumber(month);
  if (!m) return null;
  const dn = Number(d);
  const yn = 2000 + Number(y);
  if (dn < 1 || dn > daysInMonth(yn, m)) return null;
  return MONTH_NAMES_EN[m - 1] + " " + dn + ", " + yn;
}

/**
 * Signature date written as "Month D, YYYY". Returns a normalized value or null
 * when it is not a real date.
 */
export function normalizeSignatureDate(value: string): string | null {
  const v = value.trim().replace(/\s+/g, " ");
  const m = /^([A-Za-z]+)\.? (\d{1,2})(?:st|nd|rd|th)?,? (\d{4})$/.exec(v);
  if (!m) return null;
  const month = monthNumber(m[1]);
  if (!month) return null;
  const day = Number(m[2]);
  const year = Number(m[3]);
  if (year < 1900 || year > 2199) return null;
  if (day < 1 || day > daysInMonth(year, month)) return null;
  return MONTH_NAMES_EN[month - 1] + " " + day + ", " + year;
}

/** Plain-text lines for the filled form fields (appended to the stored agreement text). */
export function contractFieldsText(fields: ContractSignatureFields | null | undefined): string {
  if (!fields) return "";
  const clean = (v: string | null | undefined, max: number) =>
    (v ?? "").replace(/\s+/g, " ").trim().slice(0, max);
  const rows: Array<[string, string]> = [
    ["Effective date", clean(fields.effectiveDate, 60)],
    ["Client / Property Owner name", clean(fields.clientName, 200)],
    ["Client / Property Owner address", clean(fields.clientAddress, 400)],
    ["Property identification / location / description", clean(fields.property, 1000)],
    ["Client initials", clean(fields.initials, 12)],
    ["Client signature date", clean(fields.signatureDate, 60)],
    ["Fee", clean(fields.fee, 300)],
    ["Optional services", clean(fields.optionalServices, 300)],
    ["Client legal representation", clean(fields.legalRepresentation, 300)],
    ["Governing law: Province / State", clean(fields.province, 120)],
    ["Governing law: Country", clean(fields.country, 120)],
  ];
  const lines = rows.filter(([, v]) => v).map(([k, v]) => k + ": " + v);
  return lines.length ? ["Completed by the Client:", ...lines].join("\n") : "";
}

export type ContractSignatureInput = {
  signerName: string;
  signerBusiness?: string | null;
  signerEmail?: string | null;
  /**
   * Optional: the visitor's claimed Mapsite FAST Code, derived by the page
   * (never asked for). When present it must be a claimed Mapsite.
   */
  fastCode?: string | null;
  /** Values the signer filled into the agreement's form fields. */
  fields?: ContractSignatureFields | null;
  signatureType: "typed" | "drawn";
  signatureText?: string | null;
  signatureImage?: string | null;
  /** Visitor ticks that Tsplits™ is not a brokerage. */
  notABrokerage: boolean;
  consent: boolean;
};

export function isValidSignatureImage(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.startsWith("data:image/png;base64,") &&
    value.length > 200 &&
    value.length < 400_000
  );
}

export function validateContractSignature(
  input: ContractSignatureInput,
): "needFastCode" | "needName" | "needSignature" | "needBrokerageAck" | "needConsent" | null {
  // FAST Code is optional (derived by the page); a non-empty one must be well formed.
  if (input.fastCode?.trim() && !normalizeFastCodeParam(input.fastCode)) return "needFastCode";
  const name = input.signerName?.trim() || "";
  if (name.length < 2 || name.length > 120) return "needName";
  if (input.signatureType === "typed") {
    if ((input.signatureText?.trim() || "").length < 2) return "needSignature";
  } else if (input.signatureType === "drawn") {
    if (!isValidSignatureImage(input.signatureImage)) return "needSignature";
  } else {
    return "needSignature";
  }
  if (!input.notABrokerage) return "needBrokerageAck";
  if (!input.consent) return "needConsent";
  return null;
}
