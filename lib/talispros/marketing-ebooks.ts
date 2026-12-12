/**
 * Marketing page (/mapsites): two sample eBooks side by side.
 * Left: the North Shore Nature Centre TEB™ (Bay St. Lawrence, Nova Scotia).
 * Right: a scraped listings eBook, built by the system from a brokerage's own
 * public website in a market Tsplits™ is not in (Fredericton, New Brunswick).
 * Both open in the existing Talisbooks™ viewer.
 */
import { NSNC_BOOK_HREF, NSNC_PIN_IMAGE, NSNC_TITLE } from "@/lib/talispros/nsnc-book";
import { DEMO_DISPLAY_PIN } from "@/lib/talispros/demo-builder";

/** The system eBook preview slug for the scraped Fredericton brokerage (see system-ebook-previews). */
export const SCRAPED_EBOOK_SLUG = "preview-dw01-system-ebook";
export const SCRAPED_EBOOK_HREF = `/talisbooks/viewer/${SCRAPED_EBOOK_SLUG}`;
/** Photo of the scraped book's cover town (the book's own cover image). */
export const SCRAPED_EBOOK_PIN_IMAGE = "/system-ebook-preview/dw01/fredericton.jpg";

export const MARKETING_NORTH_SHORE = {
  pin: { ...DEMO_DISPLAY_PIN, id: "marketing-north-shore-pin" },
  href: NSNC_BOOK_HREF,
  image: NSNC_PIN_IMAGE,
  title: NSNC_TITLE,
} as const;

export const MARKETING_SCRAPED = {
  pin: {
    id: "marketing-scraped-pin",
    latitude: 45.974092,
    longitude: -66.642588,
    zoom: 12,
  },
  href: SCRAPED_EBOOK_HREF,
  image: SCRAPED_EBOOK_PIN_IMAGE,
} as const;
