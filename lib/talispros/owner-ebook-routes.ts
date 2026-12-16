import { buildClaimedMapSitePath } from "@/lib/talispros/mapsite-state";

/** Owner Ebook Editor page for one ebook (separate page, Back → Mapsite). */
export function ownerEbookEditorPath(fastCode: string, bookId: string, back?: string | null): string {
  const base = `/talispros/mapsites/${encodeURIComponent(fastCode.trim().toLowerCase())}/ebooks/${encodeURIComponent(bookId)}`;
  return back ? `${base}?back=${encodeURIComponent(back)}` : base;
}

/** Owner "Create new ebook" page (Build Talisbook™ / upload flow). */
export function ownerEbookCreatePath(fastCode: string, back?: string | null): string {
  const base = `/talispros/mapsites/${encodeURIComponent(fastCode.trim().toLowerCase())}/ebooks/new`;
  return back ? `${base}?back=${encodeURIComponent(back)}` : base;
}

/**
 * Owner "Create new ebook" page for one extra PIN: the same upload builder
 * (PDF or images), and the new eBook is linked to that PIN only, so it
 * becomes the PIN's own TEB™ and never replaces the main PIN's eBook.
 * Opens in upload mode (?mode=upload).
 */
export function ownerPinEbookCreatePath(
  fastCode: string,
  pinId: string,
  back?: string | null,
): string {
  const base = ownerEbookCreatePath(fastCode, back);
  const join = base.includes("?") ? "&" : "?";
  const withPin = pinId.trim() ? base + join + "pin=" + encodeURIComponent(pinId.trim()) : base;
  return withUploadMode(withPin);
}

/** Upload mode on the Create eBook page: only the Replace Image templates and the PDF upload. */
export const OWNER_EBOOK_UPLOAD_MODE = "upload";

function withUploadMode(href: string): string {
  return href + (href.includes("?") ? "&" : "?") + "mode=" + OWNER_EBOOK_UPLOAD_MODE;
}

/**
 * Mapsite "Upload a new eBook as PDF" for the main PIN (Arun, Dec 16):
 * the Create eBook page in upload mode, without the Talisbook™ template builder.
 */
export function ownerEbookUploadPath(fastCode: string, back?: string | null): string {
  return withUploadMode(ownerEbookCreatePath(fastCode, back));
}

/** True when the Create eBook page was opened from a Mapsite PDF upload entry point. */
export function isOwnerEbookUploadMode(
  mode: string | string[] | null | undefined,
  pin: string | string[] | null | undefined,
): boolean {
  const modeValue = Array.isArray(mode) ? mode[0] : mode;
  const pinValue = Array.isArray(pin) ? pin[0] : pin;
  return modeValue?.trim().toLowerCase() === OWNER_EBOOK_UPLOAD_MODE || Boolean(pinValue?.trim());
}

/** Only same-site Mapsite paths are accepted as Back targets (no open redirects). */
export function safeMapSiteBackHref(
  back: string | null | undefined,
  fallback: { fastCode: string; accountType?: string | null },
): string {
  const value = back?.trim() || "";
  if (
    value.startsWith("/") &&
    !value.startsWith("//") &&
    !value.includes("\\") &&
    (value.startsWith("/talispros/mapsite") || value.startsWith("/mapsite/") || value.startsWith("/map/"))
  ) {
    return value;
  }
  return buildClaimedMapSitePath(fallback);
}
