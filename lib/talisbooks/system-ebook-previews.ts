/**
 * Local previews of the standard system Talisbook™.
 * These slugs are not published rows. They do not replace dw01 or km01.
 * The Auto TEB™ sample (Los Angeles, M29) is also a code book, shown on the marketing page.
 *
 * Listing visuals are Talismaps™ stills (office pin, listing pin, 80 km market).
 * The brokerage listing photos on these two sites carry a board watermark.
 */
import {
  buildSystemEbook,
  type SystemEbookProfile,
} from "@/lib/talisbooks/system-ebook-format";
import { AUTO_TEB_HOMES, type AutoTebHome } from "@/lib/talisbooks/auto-teb-homes";
import type {
  TalisBooksViewerBook,
  TalisBooksViewerListingTile,
  TalisBooksViewerPage,
} from "@/lib/talisbooks/viewer/types";

const DW01: SystemEbookProfile = {
  fastCode: "dw01",
  brokerageName: "The Right Choice Realty",
  brokerName: "Dave Watt",
  officeAddress: "2B-288 Union Street, Fredericton, NB E3A 1E5",
  town: "Fredericton",
  province: "New Brunswick",
  website: "https://therightchoicerealty.ca/",
  phone: "506-455-1980",
  logoUrl: "/system-ebook-preview/dw01/logo-mark.svg",
  logoPlate: "light",
  areas: ["Moncton", "Noonan", "Waasis"],
  areaPhotoUrl: "/system-ebook-preview/dw01/fredericton.jpg",
  areaPhotoFit: "contain",
  marketMapUrl: "/system-ebook-preview/dw01/market.png",
  latitude: 45.974092,
  longitude: -66.642588,
  listings: [
    {
      street: "242 Highland Avenue",
      town: "Fredericton",
      priceCad: 419900,
      facts: ["6 bedrooms", "2 bathrooms", "2,559 sq ft"],
      story:
        "Highland Avenue is a six-bedroom house on Fredericton's north side, with two bathrooms and 2,559 sq ft. The street runs near the river and the older North Devon blocks, close to schools and a short drive from the Union Street office.",
      latitude: 45.975843,
      longitude: -66.632754,
      mapImageUrl: "/system-ebook-preview/dw01/listing-highland.png",
    },
    {
      street: "185 Reynolds Street, Unit 33",
      town: "Fredericton",
      priceCad: 234900,
      facts: ["2 bedrooms", "1 bathroom", "1,200 sq ft"],
      story:
        "A smaller house on Reynolds Street: two bedrooms, one bathroom, and 1,200 sq ft. It sits in Fredericton's north end, on a residential block rather than a commercial strip.",
      latitude: 45.99527,
      longitude: -66.655973,
      mapImageUrl: "/system-ebook-preview/dw01/listing-reynolds.png",
    },
    {
      street: "764 Route 10",
      town: "Noonan",
      priceCad: 749900,
      facts: ["4 bedrooms", "5 bathrooms", "2,733 sq ft"],
      story:
        "In Noonan, east of Fredericton, this four-bedroom house has five bathrooms and 2,733 sq ft. Route 10 is a quieter setting than the city, with open land between the community and town.",
      latitude: 45.967637,
      longitude: -66.483294,
      mapImageUrl: "/system-ebook-preview/dw01/listing-noonan.png",
    },
    {
      street: "37 Luanne Drive",
      town: "Waasis",
      priceCad: 265900,
      facts: ["3 bedrooms", "2 bathrooms", "1,184 sq ft"],
      story:
        "Waasis is a small community south of Fredericton. The house on Luanne Drive has three bedrooms, two bathrooms, and 1,184 sq ft, on a residential street rather than a highway lot.",
      latitude: 45.828974,
      longitude: -66.572634,
      mapImageUrl: "/system-ebook-preview/dw01/listing-waasis.png",
    },
  ],
};

const KM01: SystemEbookProfile = {
  fastCode: "km01",
  brokerageName: "Dream Realty SK",
  brokerName: "Kevin Menssa",
  officeAddress: "1541 100th Street, North Battleford, SK S9A 0W3",
  town: "North Battleford",
  province: "Saskatchewan",
  website: "https://realestatethebattlefords.ca/",
  phone: "306-445-5555",
  logoUrl: "/system-ebook-preview/km01/logo.png",
  logoPlate: "none",
  areas: ["Battleford", "Hafford", "St. Walburg"],
  coverMapUrl: "/system-ebook-preview/km01/cover.png",
  areaMapUrl: "/system-ebook-preview/km01/office.png",
  marketMapUrl: "/system-ebook-preview/km01/market.png",
  latitude: 52.780347,
  longitude: -108.299228,
  listings: [
    {
      street: "241 W 30th Street",
      town: "Battleford",
      priceCad: 69900,
      facts: ["Residential"],
      story:
        "A residential property on 30th Street in Battleford, on the south bank of the North Saskatchewan. The town shares shops and schools with North Battleford, a few kilometres across the river from the office.",
      latitude: 52.737697,
      longitude: -108.303901,
      mapImageUrl: "/system-ebook-preview/km01/listing-30th.png",
    },
    {
      street: "351 26th Street",
      town: "Battleford",
      priceCad: 179900,
      facts: ["Residential"],
      story:
        "26th Street is part of Battleford's older residential grid. Houses here sit between the river and the highway, a short drive from the 100th Street office in North Battleford.",
      latitude: 52.731955,
      longitude: -108.306818,
      mapImageUrl: "/system-ebook-preview/km01/listing-26th.png",
    },
    {
      street: "117 W Hudek Avenue",
      town: "Hafford",
      priceCad: 209900,
      facts: ["Residential"],
      story:
        "Hafford is a prairie town about 64 km east of North Battleford, and this is a house on Hudek Avenue. Grain fields surround a short main street, with homes set on wide lots.",
      latitude: 52.724359,
      longitude: -107.354523,
      mapImageUrl: "/system-ebook-preview/km01/listing-hafford.png",
    },
    {
      street: "144 E 3 Street",
      town: "St. Walburg",
      priceCad: 12900,
      facts: ["Land"],
      story:
        "Land on 3rd Street in St. Walburg, a small service town northwest of the Battlefords. Farm country surrounds the community, more than 100 km from the North Battleford office.",
      latitude: 53.633807,
      longitude: -109.196861,
      mapImageUrl: "/system-ebook-preview/km01/listing-walburg.png",
    },
  ],
};

/**
 * Auto TEB™ sample for the marketing page. The 80 km market map sits in M29
 * (Los Angeles). Listing suburbs and prices stay as published. The book names
 * no agency, agent, phone, website, or street address: places stay at suburb
 * level and the brand is a neutral book title. Listing copy is our own.
 * Photos are stored in public/system-ebook-preview/auto-teb/ without
 * EXIF data; none carries a watermark.
 */
/** Placeholder agency address for the anonymous sample (Arun, Dec 14). */
const AUTO_TEB_SAMPLE_ADDRESS = "555 Anystreet, Anytown, Anywhere, H0H 0H0";

const AUTO_TEB_SAMPLE: SystemEbookProfile = {
  fastCode: "auto-teb",
  brokerageName: "Sample Brokerage",
  brokerName: "",
  contactName: "Residential Sales",
  contactTitle: "Los Angeles, California",
  officeAddress: AUTO_TEB_SAMPLE_ADDRESS,
  town: "Los Angeles",
  province: "California",
  website: "",
  phone: null,
  logoUrl: "/system-ebook-preview/auto-teb/logo-mark.svg",
  logoPlate: "light",
  areas: ["Pasadena", "Santa Monica", "Glendale", "Venice", "Los Feliz"],
  areaPhotoUrl: "/system-ebook-preview/auto-teb/auckland-area.jpg",
  areaPhotoFit: "cover",
  marketMapUrl: "/system-ebook-preview/auto-teb/market.png",
  latitude: 34.0522,
  longitude: -118.2437,
  listings: [
    {
      street: "Parkside Family Home",
      town: "Pasadena",
      priceCad: null,
      priceText: "USD 5,400,000",
      facts: ["4 bedrooms", "3 bathrooms", "859 sq m land"],
      story:
        "Set back on a private drive, this Pasadena home looks onto a leafy reserve, with a study, a top-floor lounge, and a covered loggia opening to the pool and garden.",
      photoUrl: "/system-ebook-preview/auto-teb/listing-remuera-reserve.jpg",
      photoHost: "own-site",
      latitude: -36.88,
      longitude: 174.8,
    },
    {
      street: "Harbour Outlook Residence",
      town: "Santa Monica",
      priceCad: null,
      priceText: "USD 4,800,000",
      facts: ["4 bedrooms", "4 bathrooms", "492 sq m land"],
      story:
        "A fully renovated 1950s brick home in Santa Monica on an elevated, private site, with a covered balcony looking across the harbour to the city skyline.",
      photoUrl: "/system-ebook-preview/auto-teb/listing-orakei-ridge.jpg",
      photoHost: "own-site",
      latitude: -36.861,
      longitude: 174.811,
    },
    {
      street: "Sunlit Garden Retreat",
      town: "Malibu",
      priceCad: null,
      priceText: "USD 3,750,000",
      facts: ["4 bedrooms", "3 bathrooms", "1,420 sq m land"],
      story:
        "Near Malibu village, this weatherboard home sits in a tropical garden, with open-plan living opening to a north-facing patio and a fenced pool.",
      photoUrl: "/system-ebook-preview/auto-teb/listing-st-heliers-garden.jpg",
      photoHost: "own-site",
      latitude: -36.857,
      longitude: 174.861,
    },
    {
      street: "Classic Gabled Villa",
      town: "Pasadena",
      priceCad: null,
      priceText: "USD 2,499,000",
      facts: ["4 bedrooms", "2 bathrooms", "632 sq m land"],
      story:
        "White gables, bay windows, and leadlight glass give this Pasadena villa its character, with a louvred deck stepping down to the lawn.",
      photoUrl: "/system-ebook-preview/auto-teb/listing-remuera-villa.jpg",
      photoHost: "own-site",
      latitude: -36.884,
      longitude: 174.797,
    },
    {
      street: "Coastal Home and Studio",
      town: "Manhattan Beach",
      priceCad: null,
      priceText: "USD 1,960,000",
      facts: ["3 bedrooms", "2 bathrooms", "556 sq m land"],
      story:
        "A renovated single-level home in a quiet Manhattan Beach cul-de-sac, with an open fireplace, decks front and back, and a garden studio.",
      photoUrl: "/system-ebook-preview/auto-teb/listing-devonport-coastal.jpg",
      photoHost: "own-site",
      latitude: -36.83,
      longitude: 174.796,
    },
    {
      street: "Gated Garden Estate",
      town: "Culver City",
      priceCad: null,
      priceText: "Price by negotiation",
      facts: ["5 bedrooms", "4 bathrooms", "2,393 sq m land"],
      story:
        "Behind hedges and gates, this five-bedroom residence sits on more than half an acre with a swimming pool and ridgeline views towards Pasadena.",
      photoUrl: "/system-ebook-preview/auto-teb/listing-ellerslie-estate.jpg",
      photoHost: "own-site",
      latitude: -36.898,
      longitude: 174.808,
    },
  ],
};

/**
 * The Auto TEB sample drops the two opening map leaves (market-left and
 * market-right) that the standard format puts after the cover, because they
 * repeat the 80 km map of the next spread (Arun, Dec 13). The cover is then
 * followed by the market map and the about page. Only this book changes; the
 * shared generator is untouched. Pages are renumbered from 1.
 *
 * Ralf, Dec 13: a longer book (20 inner pages, 12 spreads with the covers) and
 * three property classifications. Full Page is the existing listing layout, one
 * home per page (six homes, four of them with a page of photos). Quarter Page
 * shows four homes on one page (four pages, sixteen homes). Classifieds is a
 * page of twelve small listings (two pages, twenty-four homes). The smaller
 * homes live in auto-teb-homes.ts.
 */
const AUTO_TEB_ASSET_DIR = "/system-ebook-preview/auto-teb/";

/** Full Page homes in book order, with the photo-file slug of each. */
const AUTO_TEB_FULL_PAGES: { id: string; slug: string; photoPage: boolean }[] = [
  { id: "listing-01", slug: "remuera-reserve", photoPage: true },
  { id: "listing-02", slug: "orakei-ridge", photoPage: true },
  { id: "listing-03", slug: "st-heliers-garden", photoPage: true },
  { id: "listing-06", slug: "ellerslie-estate", photoPage: true },
  { id: "listing-04", slug: "remuera-villa", photoPage: false },
  { id: "listing-05", slug: "devonport-coastal", photoPage: false },
];

function plural(count: number, noun: string): string {
  return count + " " + noun + (count === 1 ? "" : "s");
}

function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let index = 0; index < items.length; index += size) out.push(items.slice(index, index + size));
  return out;
}

function autoTebSampleBook(): TalisBooksViewerBook {
  const base = buildSystemEbook(AUTO_TEB_SAMPLE).book;
  // Sample Brokerage is an anonymous sample, so the shared generator's
  // "office" sentences are replaced for this book only.
  const copyById: Record<string, string> = {
    "system-market":
      "Los Angeles is the home market for Sample Brokerage. The map takes in about 80 km around Los Angeles.",
    "system-about":
      "Sample Brokerage is based in Los Angeles, California. Its Los Angeles market also takes in Pasadena, Santa Monica, Glendale, Venice, Los Feliz, Culver City, Malibu, and Manhattan Beach.",
    "system-area":
      "Los Angeles is home ground for Sample Brokerage. Pasadena, Santa Monica, Glendale, Venice, Los Feliz, Culver City, Malibu, and Manhattan Beach are part of the same market, within about 80 km of central Los Angeles. The homes in this book are listed across these suburbs.",
  };
  const pages = base.pages
    .filter((page) => page.id !== "system-market-left" && page.id !== "system-market-right")
    .map((page) => ({ ...page, body: copyById[page.id] ?? page.body }));
  const byId = (id: string) => {
    const page = pages.find((item) => item.id === id);
    if (!page) throw new Error("Auto TEB page missing: " + id);
    return page;
  };
  const brokerageName = base.pages[0]!.brokerageName;

  const photoPage = (key: string, slug: string): TalisBooksViewerPage => {
    const home = byId("system-" + key);
    return {
      id: "system-photos-" + key.replace("listing-", ""),
      pageNumber: 0,
      pageRole: "property_content",
      layout: "photo_gallery",
      title: home.title,
      subtitle: home.subtitle,
      galleryImages: [1, 2, 3, 4].map((n) => AUTO_TEB_ASSET_DIR + "gallery-" + slug + "-" + n + ".jpg"),
      brokerageName,
      clientEditable: false,
    };
  };

  const tileFor = (home: AutoTebHome, withFacts: boolean): TalisBooksViewerListingTile => ({
    title: home.name,
    place: home.place,
    price: withFacts ? home.price : home.price.replace("Asking price USD", "Asking USD").replace("Enquiries over USD", "Over USD"),
    facts: withFacts ? plural(home.beds, "bedroom") + "  ·  " + plural(home.baths, "bathroom") : home.beds + " bed  ·  " + home.baths + " bath",
    line: home.line,
    photoUrl: AUTO_TEB_ASSET_DIR + home.key + ".jpg",
  });

  const quarterHomes = AUTO_TEB_HOMES.filter((home) => home.tier === "quarter");
  const classifiedHomes = AUTO_TEB_HOMES.filter((home) => home.tier === "classified");
  const quarterPages: TalisBooksViewerPage[] = chunk(quarterHomes, 4).map((group, index) => ({
    id: "system-quarter-" + (index + 1),
    pageNumber: 0,
    pageRole: "property_content",
    layout: "listing_quarter",
    title: "More homes in the market",
    subtitle: [...new Set(group.map((home) => home.place))].slice(0, 3).join("  ·  "),
    tiles: group.map((home) => tileFor(home, true)),
    brokerageName,
    clientEditable: false,
  }));
  const classifiedPages: TalisBooksViewerPage[] = chunk(classifiedHomes, 12).map((group, index) => ({
    id: "system-classifieds-" + (index + 1),
    pageNumber: 0,
    pageRole: "property_content",
    layout: "listing_classifieds",
    title: "Classifieds",
    subtitle: "Los Angeles homes at a glance",
    tiles: group.map((home) => tileFor(home, false)),
    brokerageName,
    clientEditable: false,
  }));

  const ordered: TalisBooksViewerPage[] = [
    byId("system-front-cover"),
    byId("system-market"),
    byId("system-about"),
    byId("system-area"),
    ...AUTO_TEB_FULL_PAGES.flatMap((home) => [
      byId("system-" + home.id),
      ...(home.photoPage ? [photoPage(home.id, home.slug)] : []),
    ]),
    ...quarterPages,
    ...classifiedPages,
    byId("system-contact"),
    byId("system-back-cover"),
  ].map((page, index) => ({ ...page, pageNumber: index + 1 }));

  // The agency location line next to Sample Brokerage uses the placeholder
  // address (Arun, Dec 14). Listing suburbs and the market stay as they are.
  const placed = ordered.map((page) => {
    if (page.id === "system-front-cover" || page.id === "system-back-cover") {
      return { ...page, subtitle: AUTO_TEB_SAMPLE_ADDRESS };
    }
    if (page.id === "system-contact") {
      return { ...page, agentTitle: AUTO_TEB_SAMPLE_ADDRESS, address: undefined };
    }
    return page;
  });

  return { ...base, pages: placed, id: "sample-auto-teb", slug: AUTO_TEB_SAMPLE_SLUG };
}

/** Full Page homes already published in the Sample Brokerage Auto TEB. */
export const AUTO_TEB_FULL_PAGE_LISTINGS = AUTO_TEB_SAMPLE.listings ?? [];

/** Slug of the Auto TEB™ sample on the marketing page. A code book, not a published row. */
export const AUTO_TEB_SAMPLE_SLUG = "auto-teb-tidestone-residential";

const BOOKS: Record<string, TalisBooksViewerBook> = {
  "preview-dw01-system-ebook": {
    ...buildSystemEbook(DW01).book,
    slug: "preview-dw01-system-ebook",
  },
  "preview-km01-system-ebook": {
    ...buildSystemEbook(KM01).book,
    slug: "preview-km01-system-ebook",
  },
  [AUTO_TEB_SAMPLE_SLUG]: autoTebSampleBook(),
};

export function createSystemEbookPreview(slug: string): TalisBooksViewerBook | null {
  return BOOKS[slug.trim()] ?? null;
}

/**
 * dw01 and km01 were approved as these pages. The live sites watermark their
 * listing photos, so the book keeps the Talismaps™ stills and the write-ups
 * from that review instead of swapping in a later crawl.
 */
export function approvedSystemEbookProfile(fastCode: string): SystemEbookProfile | null {
  const code = fastCode.trim().toLowerCase();
  if (code === "dw01") return DW01;
  if (code === "km01") return KM01;
  return null;
}
