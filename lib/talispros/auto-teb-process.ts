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

export const AUTO_TEB_STEP_MS = 1500;
export const AUTO_TEB_FINISH_MS = 1400;
