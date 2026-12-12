/**
 * Marketing page (/mapsites): two sample eBooks side by side, shown as covers.
 * Left: the North Shore Nature Centre TEB™ (Bay St. Lawrence, Nova Scotia).
 * Right: a listings eBook, built by the system from a brokerage's own
 * public website in a market Tsplits™ is not in (Fredericton, New Brunswick).
 * Each cover opens its eBook in the existing Talisbooks™ viewer.
 * The cover images are captures of each book's front cover as the viewer shows it.
 */
import { NSNC_BOOK_HREF, NSNC_TITLE } from "@/lib/talispros/nsnc-book";

export const MARKETING_COVER_ROOT = "/talisbooks/marketing";

/** The system eBook preview slug for the Fredericton listings book (see system-ebook-previews). */
export const LISTINGS_EBOOK_SLUG = "preview-dw01-system-ebook";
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
