import { ROUTES } from "@/lib/routes";
import { bookIsShelfOnly, bookLinkedPinId } from "@/lib/talispros/mapsite-pin-ebooks";

/**
 * Main PIN TEB™ (Arun, Dec 17): opens the eBook connected to the main PIN.
 * Own books are the Mapsite's books that are not linked to an extra PIN
 * (metadata.pinId) and not retired to the shelf (metadata.shelfOnly).
 * 1. Exactly one own book: that book.
 * 2. Several own books: the one mapsites.teb_url points at, when it is one of them.
 * 3. Otherwise exactly one published own book: that book.
 * 4. Otherwise the newest published own book, then the newest own book.
 * Null only when the main PIN has no own eBook (TEB stays empty).
 */
export type MainPinTebBook = {
  slug?: string | null;
  metadata?: unknown;
  publish_status?: string | null;
  created_at?: string | null;
};

function viewerSlug(href: string | null | undefined): string | null {
  const value = href?.trim() || "";
  const match = value.match(/\/talisbooks\/viewer\/([^/?#]+)/);
  if (!match) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

export function resolveMainPinTebSlug(
  books: ReadonlyArray<MainPinTebBook>,
  tebUrl: string | null | undefined,
): string | null {
  const own = books.filter(
    (book) =>
      Boolean(book.slug?.trim()) &&
      !bookLinkedPinId(book.metadata) &&
      !bookIsShelfOnly(book.metadata),
  );
  if (own.length === 0) return null;
  if (own.length === 1) return own[0].slug!.trim();
  const linked = viewerSlug(tebUrl);
  if (linked && own.some((book) => book.slug!.trim() === linked)) return linked;
  const newestFirst = (list: MainPinTebBook[]) =>
    [...list].sort(
      (a, b) => Date.parse(b.created_at || "") - Date.parse(a.created_at || "") || 0,
    );
  const published = own.filter((book) => book.publish_status === "published");
  if (published.length === 1) return published[0].slug!.trim();
  const pick = newestFirst(published.length > 0 ? published : own)[0];
  return pick?.slug?.trim() || null;
}

export function mainPinTebViewerHref(
  books: ReadonlyArray<MainPinTebBook>,
  tebUrl: string | null | undefined,
): string | null {
  const slug = resolveMainPinTebSlug(books, tebUrl);
  return slug ? `${ROUTES.TALISBOOKS_VIEWER}/${encodeURIComponent(slug)}` : null;
}
