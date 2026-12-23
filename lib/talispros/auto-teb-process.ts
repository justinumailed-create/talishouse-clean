import { LISTINGS_EBOOK_HREF } from "@/lib/talispros/marketing-ebooks";

/** Public page that shows how an Auto TEB Listings eBook is made. */
export const AUTO_TEB_PROCESS_PATH = "/mapsites/auto-teb";

/** Finished Sample Brokerage example opened at the end of the demonstration. */
export const AUTO_TEB_EXAMPLE_HREF = LISTINGS_EBOOK_HREF;

export const AUTO_TEB_PROCESS_COVER = "/talisbooks/marketing/listings-cover.webp";

export const AUTO_TEB_PROCESS_STEPS = [
  {
    id: "brokerage",
    image: AUTO_TEB_PROCESS_COVER,
    imageAltKey: "coverAlt",
    width: 990,
    height: 1109,
  },
  {
    id: "listings",
    image: "/talisbooks/auto-teb-process/quarter.webp",
    imageAltKey: "listingsAlt",
    width: 1206,
    height: 679,
  },
  {
    id: "edit",
    image: "/talisbooks/auto-teb-process/area-listing.webp",
    imageAltKey: "listingAlt",
    width: 1206,
    height: 679,
  },
  {
    id: "layout",
    image: "/talisbooks/auto-teb-process/map-about.webp",
    imageAltKey: "mapAlt",
    width: 1206,
    height: 679,
  },
  {
    id: "publish",
    image: "/talisbooks/auto-teb-process/classifieds.webp",
    imageAltKey: "classifiedsAlt",
    width: 1206,
    height: 679,
  },
] as const;

/** Comfortable pause between listings while a step animation plays. */
export const AUTO_TEB_LISTING_MS = 180;
export const AUTO_TEB_FINISH_MS = 1400;

/** How many listings should be placed by the end of this step. */
export function autoTebPlacedTarget(stepIndex: number, stepCount: number, listingCount: number): number {
  if (listingCount <= 0 || stepCount <= 0) return 0;
  if (stepIndex >= stepCount - 1) return listingCount;
  return Math.min(listingCount, Math.ceil(((stepIndex + 1) * listingCount) / stepCount));
}
