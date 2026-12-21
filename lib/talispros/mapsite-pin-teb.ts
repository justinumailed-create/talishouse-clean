import { ROUTES } from "@/lib/routes";
import { bookIsShelfOnly, bookLinkedPinId } from "@/lib/talispros/mapsite-pin-ebooks";
import { resolveMainPinTebSlug, type MainPinTebBook } from "@/lib/talispros/main-pin-teb";

/**
 * Every PIN has its own TEB™ (Arun, Dec 16): an extra PIN opens only the
 * eBook linked to it (talisbooks_books.metadata.pinId) and never the main
 * PIN's eBook. With no linked eBook its TEB button stays grey.
 */

/** Viewer link per extra PIN id, from the Mapsite's books. */
export function pinTebHrefsFromBooks(
  books: ReadonlyArray<{ slug?: string | null; metadata?: unknown }>,
): Map<string, string> {
  const hrefs = new Map<string, string>();
  for (const book of books) {
    const pinId = bookLinkedPinId(book.metadata);
    const slug = book.slug?.trim() || "";
    if (!pinId || !slug || hrefs.has(pinId) || bookIsShelfOnly(book.metadata)) continue;
    hrefs.set(pinId, `${ROUTES.TALISBOOKS_VIEWER}/${encodeURIComponent(slug)}`);
  }
  return hrefs;
}

/** TEB link on a PIN card: the main PIN keeps its own; an extra PIN never falls back to it. */
export function resolvePinCardTebHref(input: {
  extraPin: boolean;
  pinTebHref?: string | null;
  mainTebHref: string | null;
}): string | null {
  if (input.extraPin) return input.pinTebHref?.trim() || null;
  return input.mainTebHref;
}

/** A PIN-card button explainer shows only while that button is still empty (grey). */
export function showsPinActionExplainer(href: string | null | undefined): boolean {
  return !href?.trim();
}

/**
 * True when this PIN already has a TEB eBook. Extra PINs use metadata.pinId;
 * the main PIN uses its own (non-shelf) books. Shelf-only extras never count.
 */
export function pinHasTebEbook(input: {
  pinId?: string | null;
  books: ReadonlyArray<MainPinTebBook>;
  tebUrl?: string | null;
}): boolean {
  const pinId = input.pinId?.trim() || "";
  if (pinId) return pinTebHrefsFromBooks(input.books).has(pinId);
  return Boolean(resolveMainPinTebSlug(input.books, input.tebUrl));
}
