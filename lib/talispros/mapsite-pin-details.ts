/**
 * Pure helpers for PIN full address/label, standalone PIN photo URL, and short caption.
 * Shared across main PIN (mapsites) and extra PINs (mapsite_additional_pins) on all Mapsites.
 */

export const PIN_ADDRESS_MAX_LENGTH = 160;
export const PIN_CAPTION_MAX_LENGTH = 160;

export function normalizePinAddress(value: string | null | undefined): string {
  return (value || "").replace(/\s+/g, " ").trim().slice(0, PIN_ADDRESS_MAX_LENGTH);
}

export function normalizePinCaption(value: string | null | undefined): string | null {
  const cleaned = (value || "").replace(/\s+/g, " ").trim().slice(0, PIN_CAPTION_MAX_LENGTH);
  return cleaned || null;
}

/**
 * Accepts only http(s) URLs or root-relative paths (e.g. /images/...).
 * Returns null for empty input or unsafe protocols (javascript:, data:, etc.).
 */
export function normalizePinPhotoUrl(value: string | null | undefined): string | null {
  const raw = (value || "").trim();
  if (!raw) return null;
  if (raw.startsWith("/") && !raw.startsWith("//")) return raw;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Builds the default full address/label when an owner selects a place from Google Places.
 * Keeps the complete formatted address (e.g. "33 First St, Howie Centre, NS, Canada")
 * instead of truncating to the short street name ("33 First St").
 */
export function formatPlaceSelectionAddress(place: {
  name?: string | null;
  formattedAddress?: string | null;
}): string {
  const name = normalizePinAddress(place.name);
  const formatted = normalizePinAddress(place.formattedAddress);
  if (!formatted) return name;
  if (!name) return formatted;
  const lowerFormatted = formatted.toLowerCase();
  const lowerName = name.toLowerCase();
  if (lowerFormatted.startsWith(lowerName) || lowerFormatted.includes(lowerName)) {
    return formatted;
  }
  return normalizePinAddress(`${name}, ${formatted}`);
}

export function isMissingPinPhotoCaptionColumn(message: string | null | undefined): boolean {
  if (!message) return false;
  return (
    /photo_url|pin_photo_url|pin_caption|\bcaption\b/i.test(message) &&
    /column|schema cache|does not exist/i.test(message)
  );
}
