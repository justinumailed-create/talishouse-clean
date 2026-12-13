/**
 * Local previews of the standard system Talisbook™.
 * These slugs are not published rows. They do not replace dw01 or km01.
 * The Auto TEB™ sample (Auckland) is also a code book, shown on the marketing page.
 *
 * Listing visuals are Talismaps™ stills (office pin, listing pin, 80 km market).
 * The brokerage listing photos on these two sites carry a board watermark.
 */
import {
  buildSystemEbook,
  type SystemEbookProfile,
} from "@/lib/talisbooks/system-ebook-format";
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
 * Auto TEB™ sample for the marketing page. The listings come from an
 * upscale office outside the Tsplits markets (Auckland, New Zealand) and the
 * book names no agency, agent, phone, website, or street address: places stay
 * at suburb level and the brand is a neutral book title. Listing copy is our own.
 * Photos are stored in public/system-ebook-preview/auto-teb/ without
 * EXIF data; none carries a watermark.
 */
const AUTO_TEB_SAMPLE: SystemEbookProfile = {
  fastCode: "auto-teb",
  brokerageName: "Tidestone Residential",
  brokerName: "",
  contactName: "Residential Sales",
  contactTitle: "Auckland, New Zealand",
  officeAddress: "",
  town: "Auckland",
  province: "New Zealand",
  website: "",
  phone: null,
  logoUrl: "/system-ebook-preview/auto-teb/logo-mark.svg",
  logoPlate: "light",
  areas: ["Remuera", "Orakei", "St Heliers", "Devonport", "Ellerslie"],
  areaPhotoUrl: "/system-ebook-preview/auto-teb/auckland-area.jpg",
  areaPhotoFit: "cover",
  marketMapUrl: "/system-ebook-preview/auto-teb/market.png",
  latitude: -36.875,
  longitude: 174.8,
  listings: [
    {
      street: "Parkside Family Home",
      town: "Remuera",
      priceCad: null,
      priceText: "NZD 5,400,000",
      facts: ["4 bedrooms", "3 bathrooms", "859 sq m land"],
      story:
        "Set back on a private drive, this Remuera home looks onto a leafy reserve, with a study, a top-floor lounge, and a covered loggia opening to the pool and garden.",
      photoUrl: "/system-ebook-preview/auto-teb/listing-remuera-reserve.jpg",
      photoHost: "own-site",
      latitude: -36.88,
      longitude: 174.8,
    },
    {
      street: "Harbour Outlook Residence",
      town: "Orakei",
      priceCad: null,
      priceText: "NZD 4,800,000",
      facts: ["4 bedrooms", "4 bathrooms", "492 sq m land"],
      story:
        "A fully renovated 1950s brick home in Orakei on an elevated, private site, with a covered balcony looking across the harbour to the city skyline.",
      photoUrl: "/system-ebook-preview/auto-teb/listing-orakei-ridge.jpg",
      photoHost: "own-site",
      latitude: -36.861,
      longitude: 174.811,
    },
    {
      street: "Sunlit Garden Retreat",
      town: "St Heliers",
      priceCad: null,
      priceText: "NZD 3,750,000",
      facts: ["4 bedrooms", "3 bathrooms", "1,420 sq m land"],
      story:
        "Near St Heliers Village, this weatherboard home sits in a tropical garden, with open-plan living opening to a north-facing patio and a fenced pool.",
      photoUrl: "/system-ebook-preview/auto-teb/listing-st-heliers-garden.jpg",
      photoHost: "own-site",
      latitude: -36.857,
      longitude: 174.861,
    },
    {
      street: "Classic Gabled Villa",
      town: "Remuera",
      priceCad: null,
      priceText: "NZD 2,499,000",
      facts: ["4 bedrooms", "2 bathrooms", "632 sq m land"],
      story:
        "White gables, bay windows, and leadlight glass give this Remuera villa its character, with a louvred deck stepping down to the lawn.",
      photoUrl: "/system-ebook-preview/auto-teb/listing-remuera-villa.jpg",
      photoHost: "own-site",
      latitude: -36.884,
      longitude: 174.797,
    },
    {
      street: "Coastal Home and Studio",
      town: "Devonport",
      priceCad: null,
      priceText: "NZD 1,960,000",
      facts: ["3 bedrooms", "2 bathrooms", "556 sq m land"],
      story:
        "A renovated single-level home in a quiet Devonport cul-de-sac, with an open fireplace, decks front and back, and a garden studio.",
      photoUrl: "/system-ebook-preview/auto-teb/listing-devonport-coastal.jpg",
      photoHost: "own-site",
      latitude: -36.83,
      longitude: 174.796,
    },
    {
      street: "Gated Garden Estate",
      town: "Ellerslie",
      priceCad: null,
      priceText: "Price by negotiation",
      facts: ["5 bedrooms", "4 bathrooms", "2,393 sq m land"],
      story:
        "Behind hedges and gates, this five-bedroom residence sits on more than half an acre with a swimming pool and ridgeline views towards Remuera.",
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
 * home per page. Quarter Page shows four homes on one page. Classifieds is a
 * page of small listings. A home that has a page of its own also gets photo
 * pages, built only from that home's own photos. The sample has six real
 * homes, so the Classifieds page lists those six; it holds up to twelve when
 * more homes are added to the data below.
 */
type AutoTebExtra = {
  /** Short line for Quarter Page and Classifieds tiles, in our own words. */
  line: string;
  /** Photo-page images, in order. Files sit next to the listing photos. */
  gallery: number;
  /** Small card photo for Quarter Page and Classifieds tiles. */
  card: string;
};

const AUTO_TEB_EXTRAS: Record<string, AutoTebExtra> = {
  "listing-01": { line: "Private drive, reserve outlook, pool", gallery: 7, card: "remuera-reserve" },
  "listing-02": { line: "Renovated brick home, harbour views", gallery: 7, card: "orakei-ridge" },
  "listing-03": { line: "Tropical garden and a fenced pool", gallery: 7, card: "st-heliers-garden" },
  "listing-04": { line: "Gabled villa with leadlight glass", gallery: 7, card: "remuera-villa" },
  "listing-05": { line: "Quiet cul-de-sac, garden studio", gallery: 7, card: "devonport-coastal" },
  "listing-06": { line: "Gated five-bedroom estate with a pool", gallery: 6, card: "ellerslie-estate" },
};

/** Which homes get a Full Page, and which share the Quarter Page. */
const AUTO_TEB_FULL_PAGE = ["listing-01", "listing-02"];
const AUTO_TEB_QUARTER_PAGE = ["listing-06", "listing-03", "listing-04", "listing-05"];
const AUTO_TEB_ASSET_DIR = "/system-ebook-preview/auto-teb/";

function splitGallery(count: number): number[] {
  // Seven photos become 4 + 3, six become 3 + 3. Never a page with fewer than three.
  if (count >= 7) return [4, count - 4];
  if (count === 6) return [3, 3];
  return [count];
}

function autoTebSampleBook(): TalisBooksViewerBook {
  const base = buildSystemEbook(AUTO_TEB_SAMPLE).book;
  // Tidestone Residential is an anonymous sample with no address, so the
  // shared generator's "office" sentences are replaced for this book only.
  const copyById: Record<string, string> = {
    "system-about":
      "Tidestone Residential is based in Auckland, New Zealand. Its Auckland market also takes in Remuera, Orakei, St Heliers, and Devonport.",
    "system-area":
      "Auckland is home ground for Tidestone Residential. Remuera, Orakei, St Heliers, and Devonport are part of the same market, within about 80 km of central Auckland. The homes in this book are listed across these suburbs.",
  };
  const pages = base.pages
    .filter((page) => page.id !== "system-market-left" && page.id !== "system-market-right")
    .map((page) => ({ ...page, body: copyById[page.id] ?? page.body }));
  const byId = (id: string) => {
    const page = pages.find((item) => item.id === id);
    if (!page) throw new Error("Auto TEB page missing: " + id);
    return page;
  };
  const listing = (key: string) => byId("system-" + key);
  const brokerageName = base.pages[0]!.brokerageName;

  const galleryPages = (key: string): TalisBooksViewerPage[] => {
    const home = listing(key);
    const extra = AUTO_TEB_EXTRAS[key]!;
    const cardKey = extra.card;
    const images = Array.from({ length: extra.gallery }, (_, index) =>
      AUTO_TEB_ASSET_DIR + "gallery-" + cardKey + "-" + (index + 1) + ".jpg",
    );
    let cursor = 0;
    return splitGallery(images.length).map((size, index) => {
      const slice = images.slice(cursor, cursor + size);
      cursor += size;
      return {
        id: "system-gallery-" + key.replace("listing-", "") + "-" + (index + 1),
        pageNumber: 0,
        pageRole: "property_content" as const,
        layout: "photo_gallery" as const,
        title: home.title,
        subtitle: home.subtitle,
        galleryImages: slice,
        brokerageName,
        clientEditable: false,
      };
    });
  };

  const tileFor = (key: string, withFacts: boolean): TalisBooksViewerListingTile => {
    const home = listing(key);
    const extra = AUTO_TEB_EXTRAS[key]!;
    const facts = (home.signoff || "").split("·").map((part) => part.trim()).filter(Boolean);
    return {
      title: home.title,
      place: home.subtitle || "",
      price: home.pricingLine,
      facts: withFacts ? facts.slice(0, 2).join("  ·  ") : undefined,
      line: extra.line,
      photoUrl: AUTO_TEB_ASSET_DIR + "card-" + extra.card + ".jpg",
    };
  };

  const quarter: TalisBooksViewerPage = {
    id: "system-quarter-homes",
    pageNumber: 0,
    pageRole: "property_content",
    layout: "listing_quarter",
    title: "More homes in the market",
    subtitle: "Four more homes",
    tiles: AUTO_TEB_QUARTER_PAGE.map((key) => tileFor(key, true)),
    brokerageName,
    clientEditable: false,
  };
  const allHomes = [...AUTO_TEB_FULL_PAGE, ...AUTO_TEB_QUARTER_PAGE];
  const classifieds: TalisBooksViewerPage = {
    id: "system-classifieds",
    pageNumber: 0,
    pageRole: "property_content",
    layout: "listing_classifieds",
    title: "Classifieds",
    subtitle: "Every home in this book",
    tiles: allHomes.map((key) => tileFor(key, false)),
    brokerageName,
    clientEditable: false,
  };

  const ordered: TalisBooksViewerPage[] = [
    byId("system-front-cover"),
    byId("system-market"),
    byId("system-about"),
    byId("system-area"),
    ...AUTO_TEB_FULL_PAGE.flatMap((key) => [listing(key), ...galleryPages(key)]),
    quarter,
    ...AUTO_TEB_QUARTER_PAGE.flatMap((key) => galleryPages(key)),
    classifieds,
    byId("system-contact"),
    byId("system-back-cover"),
  ].map((page, index) => ({ ...page, pageNumber: index + 1 }));

  // Classifieds point at the page that carries each home's write-up.
  const pageOf = (id: string) => ordered.find((page) => page.id === id)!.pageNumber;
  const classifiedsPage = ordered.find((page) => page.id === "system-classifieds")!;
  classifiedsPage.tiles = classifiedsPage.tiles!.map((tile, index) => {
    const key = allHomes[index]!;
    const target = AUTO_TEB_FULL_PAGE.includes(key) ? "system-" + key : "system-quarter-homes";
    return { ...tile, pageRef: pageOf(target) };
  });
  return { ...base, pages: ordered, id: "sample-auto-teb", slug: AUTO_TEB_SAMPLE_SLUG };
}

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
