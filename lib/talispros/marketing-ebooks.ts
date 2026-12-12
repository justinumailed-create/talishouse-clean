/**
 * Marketing page (/mapsites): two sample eBooks side by side, shown as covers.
 * Left: the North Shore Nature Centre TEB™ (Bay St. Lawrence, Nova Scotia).
 * Right: the listings eBook the system built for The Right Choice Realty
 * (Fredericton, New Brunswick) from the brokerage's own listings, with the
 * listing photos that carry no board watermark.
 * Each cover opens its eBook in the existing Talisbooks™ viewer.
 * The cover images are captures of each book's front cover as the viewer shows it.
 */
import { NSNC_BOOK_HREF, NSNC_TITLE } from "@/lib/talispros/nsnc-book";

export const MARKETING_COVER_ROOT = "/talisbooks/marketing";

/**
 * The published dw01 system eBook for The Right Choice Realty (Fredericton).
 * It holds the six listing pages with the brokerage's listing photos. The
 * preview-dw01-system-ebook slug is the earlier approved review with map
 * stills and no listing pages.
 */
export const LISTINGS_EBOOK_SLUG = "dw01-the-right-choice-realty-89dt";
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
