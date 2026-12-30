import { parseNanpPhone } from "@/lib/talispros/nanp-phone";
import { streetFromListingAddress } from "@/lib/outreach/nice-listing";
import { brokerageDedupeKey } from "./dedupe";
import { normalizeProvince } from "./market-rules";

export const OUTREACH_CRM_ROLES = ["owner-broker", "founder-owner", "other"] as const;
export type OutreachCrmRole = (typeof OUTREACH_CRM_ROLES)[number];

export const OUTREACH_CRM_STATUSES = [
  "new",
  "emailed",
  "replied",
  "sms_due",
  "call_booked",
  "not_interested",
] as const;
export type OutreachCrmStatus = (typeof OUTREACH_CRM_STATUSES)[number];

export type OutreachCrmListing = {
  id?: string;
  address: string;
  url: string | null;
};

export type OutreachCrmSource = {
  id?: string;
  url: string;
  label: string;
  fetchedOn: string | null;
};

export type OutreachCrmContact = {
  id: string;
  ownerName: string;
  role: OutreachCrmRole;
  cellPhone: string | null;
  officePhone: string | null;
  email: string | null;
  brokerageName: string;
  brokerageKey: string;
  market: string | null;
  province: string | null;
  country: string;
  address: string | null;
  notes: string | null;
  status: OutreachCrmStatus;
  lastContactedAt: string | null;
  researchSample: boolean;
  listings: OutreachCrmListing[];
  sources: OutreachCrmSource[];
  createdAt: string;
  updatedAt: string;
};

export type OutreachCrmContactInput = {
  ownerName: string;
  role: string;
  cellPhone?: string | null;
  officePhone?: string | null;
  email?: string | null;
  brokerageName: string;
  market?: string | null;
  province?: string | null;
  country?: string | null;
  address?: string | null;
  notes?: string | null;
  status?: string | null;
  lastContactedAt?: string | null;
  listings?: Array<{ address: string; url?: string | null }>;
  sources?: Array<{ url: string; label?: string | null; fetchedOn?: string | null }>;
};

export function parseOutreachRole(value: string | null | undefined): OutreachCrmRole {
  const raw = (value || "").trim().toLowerCase().replace(/[_/]+/g, "-").replace(/\s+/g, "-");
  if (raw === "owner-broker" || raw === "ownerbroker" || raw === "broker-owner" || raw === "broker") {
    return "owner-broker";
  }
  if (raw === "founder-owner" || raw === "founderowner" || raw === "founder") {
    return "founder-owner";
  }
  return "other";
}

export function parseOutreachStatus(value: string | null | undefined): OutreachCrmStatus {
  const raw = (value || "").trim().toLowerCase().replace(/[\s-]+/g, "_");
  if (raw === "sms_due" || raw === "smsdue") return "sms_due";
  if (raw === "call_booked" || raw === "callbooked") return "call_booked";
  if (raw === "not_interested" || raw === "notinterested") return "not_interested";
  if ((OUTREACH_CRM_STATUSES as readonly string[]).includes(raw)) return raw as OutreachCrmStatus;
  return "new";
}

export function ownerFirstName(ownerName: string): string {
  const trimmed = ownerName.trim();
  if (!trimmed) return "";
  return trimmed.split(/\s+/)[0] || trimmed;
}

export function digitsOnlyPhone(value: string | null | undefined): string {
  const nanp = parseNanpPhone(value || "");
  if (nanp) return nanp;
  return (value || "").replace(/\D/g, "");
}

export function phonesMatch(a: string | null | undefined, b: string | null | undefined): boolean {
  const left = digitsOnlyPhone(a);
  const right = digitsOnlyPhone(b);
  if (!left || !right) return false;
  if (left === right) return true;
  if (left.length >= 10 && right.length >= 10) return left.slice(-10) === right.slice(-10);
  return false;
}

export function emailsMatch(a: string | null | undefined, b: string | null | undefined): boolean {
  const left = (a || "").trim().toLowerCase();
  const right = (b || "").trim().toLowerCase();
  return Boolean(left) && left === right;
}

export function contactHasCell(contact: { cellPhone: string | null | undefined }): boolean {
  return Boolean((contact.cellPhone || "").trim());
}

export function isOwnerRole(role: OutreachCrmRole): boolean {
  return role === "owner-broker" || role === "founder-owner";
}

export function listingStreet(address: string): string {
  return streetFromListingAddress(address);
}

export function normalizeContactInput(input: OutreachCrmContactInput): {
  ownerName: string;
  role: OutreachCrmRole;
  cellPhone: string | null;
  officePhone: string | null;
  email: string | null;
  brokerageName: string;
  brokerageKey: string;
  market: string | null;
  province: string | null;
  country: string;
  address: string | null;
  notes: string | null;
  status: OutreachCrmStatus;
  listings: OutreachCrmListing[];
  sources: OutreachCrmSource[];
} {
  const ownerName = input.ownerName.trim();
  const brokerageName = input.brokerageName.trim();
  const province = normalizeProvince(input.province) || null;
  const email = (input.email || "").trim().toLowerCase() || null;
  return {
    ownerName,
    role: parseOutreachRole(input.role),
    cellPhone: (input.cellPhone || "").trim() || null,
    officePhone: (input.officePhone || "").trim() || null,
    email,
    brokerageName,
    brokerageKey: brokerageDedupeKey(brokerageName, province),
    market: (input.market || "").trim() || null,
    province,
    country: (input.country || "").trim() || "Canada",
    address: (input.address || "").trim() || null,
    notes: (input.notes || "").trim() || null,
    status: parseOutreachStatus(input.status),
    listings: (input.listings || [])
      .map((listing) => ({
        address: listing.address.trim(),
        url: (listing.url || "").trim() || null,
      }))
      .filter((listing) => listing.address),
    sources: (input.sources || [])
      .map((source) => ({
        url: source.url.trim(),
        label: (source.label || "").trim(),
        fetchedOn: (source.fetchedOn || "").trim() || null,
      }))
      .filter((source) => source.url),
  };
}
