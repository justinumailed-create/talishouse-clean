/**
 * PIN Presentation Page fields, shared by every FAST Code and Mapsite.
 * Every field is optional. A PIN URL button is filled when an external URL
 * or any presentation field is saved.
 */

import { listingResourceHref, resolvePinListingUrl } from "@/lib/talispros/mapsite-url-gate";
import { normalizePinPhotoUrl } from "@/lib/talispros/mapsite-pin-details";

export const PIN_PRESENTATION_TEXT_MAX = 240;
export const PIN_PRESENTATION_FEATURE_MAX = 160;
export const PIN_PRESENTATION_FEATURE_LIMIT = 5;
export const PIN_PRESENTATION_PHOTO_LIMIT = 6;

export type PinPresentationFields = {
  headline: string;
  location: string;
  askingPrice: string;
  availability: string;
  propertyType: string;
  propertySize: string;
  accommodation: string;
  keyFeatures: string[];
  uniqueSellingPoint: string;
  photographs: string[];
};

export type PinPresentationRecord = PinPresentationFields & {
  externalUrl: string | null;
};

export const EMPTY_PIN_PRESENTATION: PinPresentationFields = {
  headline: "",
  location: "",
  askingPrice: "",
  availability: "",
  propertyType: "",
  propertySize: "",
  accommodation: "",
  keyFeatures: [],
  uniqueSellingPoint: "",
  photographs: [],
};

function cleanText(value: unknown, max = PIN_PRESENTATION_TEXT_MAX): string {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, max);
}

function cleanList(value: unknown, maxItems: number, maxLen: number): string[] {
  const raw = Array.isArray(value)
    ? value
    : typeof value === "string"
      ? value.split(/\n+/)
      : [];
  const out: string[] = [];
  for (const item of raw) {
    const text = cleanText(item, maxLen);
    if (!text) continue;
    out.push(text);
    if (out.length >= maxItems) break;
  }
  return out;
}

function cleanPhotos(value: unknown): string[] {
  const raw = Array.isArray(value) ? value : [];
  const out: string[] = [];
  for (const item of raw) {
    const url = normalizePinPhotoUrl(typeof item === "string" ? item : "");
    if (!url) continue;
    if (!out.includes(url)) out.push(url);
    if (out.length >= PIN_PRESENTATION_PHOTO_LIMIT) break;
  }
  return out;
}

/** Normalize stored or submitted presentation JSON. Unknown keys are dropped. */
export function parsePinPresentation(value: unknown): PinPresentationFields {
  const row = value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
  return {
    headline: cleanText(row.headline),
    location: cleanText(row.location),
    askingPrice: cleanText(row.askingPrice ?? row.asking_price),
    availability: cleanText(row.availability),
    propertyType: cleanText(row.propertyType ?? row.property_type),
    propertySize: cleanText(row.propertySize ?? row.property_size),
    accommodation: cleanText(row.accommodation),
    keyFeatures: cleanList(row.keyFeatures ?? row.key_features, PIN_PRESENTATION_FEATURE_LIMIT, PIN_PRESENTATION_FEATURE_MAX),
    uniqueSellingPoint: cleanText(row.uniqueSellingPoint ?? row.unique_selling_point),
    photographs: cleanPhotos(row.photographs),
  };
}

export function pinPresentationHasFields(fields: PinPresentationFields | null | undefined): boolean {
  if (!fields) return false;
  return Boolean(
    fields.headline ||
      fields.location ||
      fields.askingPrice ||
      fields.availability ||
      fields.propertyType ||
      fields.propertySize ||
      fields.accommodation ||
      fields.uniqueSellingPoint ||
      fields.keyFeatures.length ||
      fields.photographs.length,
  );
}

/** URL button is live when an external URL or any Presentation Page field is filled. */
export function pinUrlButtonIsFilled(input: {
  listingUrl?: string | null;
  presentation?: PinPresentationFields | null;
}): boolean {
  return Boolean(listingResourceHref(input.listingUrl) || pinPresentationHasFields(input.presentation));
}

export function pinPresentationPath(fastCode: string, pinId: string, inquire = false): string {
  const code = fastCode.trim().toLowerCase();
  const id = pinId.trim();
  const path = `/mapsite/${encodeURIComponent(code)}/pin/${encodeURIComponent(id)}`;
  return inquire ? `${path}?inquire=1` : path;
}

export function mapsitePublicPath(fastCode: string): string {
  return `/mapsite/${encodeURIComponent(fastCode.trim().toLowerCase())}`;
}

/** Pins page for a FAST Code Mapsite (`/map/{code}`), including a direct open. */
export function mapsitePinsPath(fastCode: string): string {
  return `/map/${encodeURIComponent(fastCode.trim().toLowerCase())}`;
}

export function isMissingPinPresentationColumn(message: string | null | undefined): boolean {
  return /main_pin_presentation|presentation/i.test(message || "") &&
    /column|schema cache|does not exist/i.test(message || "");
}

export function emptyPinPresentationRecord(externalUrl: string | null = null): PinPresentationRecord {
  return { ...EMPTY_PIN_PRESENTATION, keyFeatures: [], photographs: [], externalUrl };
}

export function pinPresentationRecord(input: {
  listingUrl?: string | null;
  brokerUrl?: string | null;
  presentation?: unknown;
}): PinPresentationRecord {
  return {
    ...parsePinPresentation(input.presentation),
    externalUrl: resolvePinListingUrl(input.listingUrl, input.brokerUrl ?? null),
  };
}

/** Persist only filled optional fields. Empty object means no presentation copy. */
export function serializePinPresentation(fields: PinPresentationFields): Record<string, unknown> | null {
  const parsed = parsePinPresentation(fields);
  if (!pinPresentationHasFields(parsed)) return null;
  return {
    headline: parsed.headline || undefined,
    location: parsed.location || undefined,
    askingPrice: parsed.askingPrice || undefined,
    availability: parsed.availability || undefined,
    propertyType: parsed.propertyType || undefined,
    propertySize: parsed.propertySize || undefined,
    accommodation: parsed.accommodation || undefined,
    keyFeatures: parsed.keyFeatures.length ? parsed.keyFeatures : undefined,
    uniqueSellingPoint: parsed.uniqueSellingPoint || undefined,
    photographs: parsed.photographs.length ? parsed.photographs : undefined,
  };
}
