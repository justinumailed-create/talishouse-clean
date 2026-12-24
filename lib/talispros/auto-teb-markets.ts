import { TALISU_MKTS_PINS } from "@/lib/talisu/markets-pins";
import { TALISU_US_MARKETS } from "@/lib/talisu/us-markets-pins";
import type { AutoTebBuildListing } from "@/lib/talispros/auto-teb-collection";

export type AutoTebMarket = {
  code: string;
  name: string;
  country: "US" | "CA";
  currency: "USD" | "CAD";
  latitude: number;
  longitude: number;
  places: readonly string[];
};

const LA_PLACES = [
  "Pasadena",
  "Santa Monica",
  "Glendale",
  "Venice",
  "Los Feliz",
  "Culver City",
  "Malibu",
  "Manhattan Beach",
  "Highland Park",
  "Burbank",
  "Pacific Palisades",
  "Los Angeles",
] as const;

/**
 * Place names used when sample listings are localized to a US market.
 * M29 keeps its Los Angeles neighbourhoods. Markets with no anchor cities
 * (M31 to M45) use the market name so listings never show a blank place.
 */
export function autoTebPlacesForUsMarket(market: {
  code: string;
  name: string;
  anchors: readonly string[];
}): readonly string[] {
  if (market.code === "M29") return LA_PLACES;
  if (market.anchors.length > 0) return market.anchors;
  return [market.name];
}

/** Do More markets: USA M01 to M45 and the Canada market pins. */
export const AUTO_TEB_MARKETS: readonly AutoTebMarket[] = [
  ...TALISU_US_MARKETS.map((market) => ({
    code: market.code,
    name: market.name,
    country: "US" as const,
    currency: "USD" as const,
    latitude: market.latitude,
    longitude: market.longitude,
    places: autoTebPlacesForUsMarket(market),
  })),
  ...TALISU_MKTS_PINS.filter((pin) => pin.kind === "market").map((pin) => ({
    code: pin.id.toUpperCase(),
    name: pin.label,
    country: "CA" as const,
    currency: "CAD" as const,
    latitude: pin.latitude,
    longitude: pin.longitude,
    places: [pin.label],
  })),
];

export function autoTebMarketByCode(code: string | null | undefined): AutoTebMarket | null {
  const key = (code || "").trim().toUpperCase();
  return AUTO_TEB_MARKETS.find((market) => market.code === key) ?? null;
}

function replacePlaces(text: string, from: string, to: string): string {
  if (!from || from === to) return text;
  return text.split(from).join(to);
}

/** Keep the same listings and photos, and set places and currency for the chosen market. */
export function localizeAutoTebListings(
  listings: readonly AutoTebBuildListing[],
  market: AutoTebMarket,
): AutoTebBuildListing[] {
  const sourcePlaces = [...new Set(listings.map((listing) => listing.place))];
  return listings.map((listing) => {
    const sourceIndex = Math.max(0, sourcePlaces.indexOf(listing.place));
    const places = market.places.length > 0 ? market.places : [market.name];
    const nextPlace =
      market.code === "M29"
        ? listing.place
        : places[sourceIndex % places.length]!;
    const swap = (value: string) =>
      market.code === "M29" ? value : replacePlaces(value, listing.place, nextPlace);
    return {
      ...listing,
      name: swap(listing.name),
      place: nextPlace,
      facts: swap(listing.facts),
      price: listing.price.replace(/\bUSD\b/g, market.currency),
    };
  });
}
