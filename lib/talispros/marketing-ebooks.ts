/**
 * Marketing page (/mapsites): two sample eBooks side by side, shown as covers.
 * Left: the North Shore Nature Centre TEB™ (Bay St. Lawrence, Nova Scotia).
 * Right: the Auto TEB™ sample, a listings eBook in the standard system format
 * built from six upscale Auckland (New Zealand) house listings, outside the
 * Tsplits markets. It names no agency, agent, phone, or street address.
 * Each cover opens its eBook in the existing Talisbooks™ viewer.
 * The cover images are captures of each book's front cover as the viewer shows it.
 */
import { NSNC_BOOK_HREF, NSNC_BOOK_SLUG, NSNC_TITLE } from "@/lib/talispros/nsnc-book";

export const MARKETING_COVER_ROOT = "/talisbooks/marketing";

/**
 * The Auto TEB™ sample book (lib/talisbooks/system-ebook-previews.ts). It is a
 * code book, so the viewer opens it without a database row.
 */
export const LISTINGS_EBOOK_SLUG = "auto-teb-tidestone-residential";
export const LISTINGS_EBOOK_HREF = `/talisbooks/viewer/${LISTINGS_EBOOK_SLUG}`;

export const MARKETING_NORTH_SHORE = {
  href: NSNC_BOOK_HREF,
  cover: `${MARKETING_COVER_ROOT}/north-shore-cover.webp`,
  title: NSNC_TITLE,
} as const;

export const MARKETING_LISTINGS = {
  href: LISTINGS_EBOOK_HREF,
  cover: `${MARKETING_COVER_ROOT}/listings-cover.webp`,
} as const;

/**
 * The two TEB™ sample books opened from the TEB Samples page (/mapsites).
 * Their viewer shows no floating Claim Your Market™ button (Arun, Dec 13).
 */
export const TEB_SAMPLE_BOOK_SLUGS: readonly string[] = [NSNC_BOOK_SLUG, LISTINGS_EBOOK_SLUG];

export function isTebSampleBookSlug(slug: string | null | undefined): boolean {
  return TEB_SAMPLE_BOOK_SLUGS.includes((slug || "").trim());
}
