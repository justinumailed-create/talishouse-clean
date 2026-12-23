import { AUTO_TEB_HOMES } from "@/lib/talisbooks/auto-teb-homes";
import { AUTO_TEB_FULL_PAGE_LISTINGS } from "@/lib/talisbooks/system-ebook-previews";

export type AutoTebBuildLayout = "full" | "quarter" | "classified";

export type AutoTebBuildListing = {
  id: string;
  name: string;
  place: string;
  price: string;
  facts: string;
  photo: string;
  layout: AutoTebBuildLayout;
};

function factCount(facts: string[] | undefined, noun: string): string {
  const match = (facts ?? []).find((fact) => fact.includes(noun));
  return match ?? "";
}

/** Real Sample Brokerage listings already stored for the Auto TEB. */
export function autoTebBuildCollection(): AutoTebBuildListing[] {
  const full = AUTO_TEB_FULL_PAGE_LISTINGS.map((listing, index) => ({
    id: `full-${index + 1}`,
    name: listing.street,
    place: listing.town,
    price: listing.priceText ?? "",
    facts: [factCount(listing.facts, "bedroom"), factCount(listing.facts, "bathroom")]
      .filter(Boolean)
      .join(", "),
    photo: listing.photoUrl ?? "",
    layout: "full" as const,
  }));

  const smaller = AUTO_TEB_HOMES.map((home) => ({
    id: home.key,
    name: home.name,
    place: home.place,
    price: home.price,
    facts: `${home.beds} bedroom${home.beds === 1 ? "" : "s"}, ${home.baths} bathroom${home.baths === 1 ? "" : "s"}`,
    photo: `/system-ebook-preview/auto-teb/${home.key}.jpg`,
    layout: home.tier === "quarter" ? ("quarter" as const) : ("classified" as const),
  }));

  return [...full, ...smaller];
}

export const AUTO_TEB_BUILD_LAYOUTS: readonly AutoTebBuildLayout[] = ["full", "quarter", "classified"];

export function isAutoTebBuildLayout(value: string): value is AutoTebBuildLayout {
  return value === "full" || value === "quarter" || value === "classified";
}

/** Apply walkthrough placement choices without changing the stored sample book. */
export function applyAutoTebPlacements(
  listings: readonly AutoTebBuildListing[],
  placements: Readonly<Record<string, AutoTebBuildLayout>>,
): AutoTebBuildListing[] {
  return listings.map((listing) => {
    const next = placements[listing.id];
    return next && next !== listing.layout ? { ...listing, layout: next } : listing;
  });
}

export function shuffleAutoTebListings<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const next = [...items];
  for (let index = next.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    const current = next[index]!;
    next[index] = next[swap]!;
    next[swap] = current;
  }
  return next;
}
