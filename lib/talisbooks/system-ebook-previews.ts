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
import type { TalisBooksViewerBook } from "@/lib/talisbooks/viewer/types";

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
        "Set back from the road on a private drive, this Remuera home looks straight onto a leafy reserve. Four bedrooms and three bathrooms spread over three levels, with a study, a top-floor lounge, and both formal and casual living rooms. A covered loggia with a gas fire opens to the pool and a north-west garden.",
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
        "A 1950s brick home in Orakei, renovated top to bottom on an elevated, private site. The covered balcony looks across the harbour to the city skyline and catches the evening sun. A new kitchen, renewed bathrooms, and polished timber floors fill the main level, and wide folding doors open it to the outdoors.",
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
        "A few minutes from St Heliers Village, this 304 sq m weatherboard home sits well off the road in 1,420 sq m of tropical garden. Open-plan living flows out to a north-facing patio and a fenced pool. A lower level with its own entrance suits teenagers or extended family.",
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
        "White gables, bay windows, and leadlight glass give this Remuera villa its character, with French oak floors and decorative ceilings inside. A deck under louvres steps down to a new lawn. Remuera Village and well-regarded school zones are within walking distance.",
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
        "A renovated single-level home in a quiet Devonport cul-de-sac, close to the seaside village. Three bedrooms, two bathrooms, and an open fireplace sit between decks at the front and back. A separate garden studio works as an office or a guest retreat.",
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
        "Behind hedges and gates, this five-bedroom residence sits on more than half an acre of mature grounds with a swimming pool. From its ridgeline setting the views reach across the racecourse towards Remuera and the city's volcanic cones, about 20 minutes from the city centre.",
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
 */
function autoTebSampleBook(): TalisBooksViewerBook {
  const base = buildSystemEbook(AUTO_TEB_SAMPLE).book;
  const pages = base.pages
    .filter((page) => page.id !== "system-market-left" && page.id !== "system-market-right")
    .map((page, index) => ({ ...page, pageNumber: index + 1 }));
  return { ...base, pages, id: "sample-auto-teb", slug: AUTO_TEB_SAMPLE_SLUG };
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
