import {
  autoTebBuildCollection,
  isAutoTebBuildLayout,
  type AutoTebBuildLayout,
} from "@/lib/talispros/auto-teb-collection";

export type AutoTebSavedPlacement = {
  id: string;
  name: string;
  place: string;
  layout: AutoTebBuildLayout;
};

const TEXT_MAX = 200;

function clipText(value: unknown): string {
  return String(value ?? "")
    .replace(/[\u0000-\u001f\u007f]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, TEXT_MAX);
}

function layoutLabel(layout: AutoTebBuildLayout): string {
  if (layout === "full") return "Full Page";
  if (layout === "quarter") return "Quarter Page";
  return "Classifieds";
}

/**
 * Build the finished placement list from the visitor's choices.
 * Unknown listing ids or layouts are rejected. Missing listings keep the sample default.
 */
export function buildAutoTebSavedPlacements(input: {
  placements?: unknown;
  listings?: unknown;
}): AutoTebSavedPlacement[] | null {
  const collection = autoTebBuildCollection();
  const known = new Map(collection.map((listing) => [listing.id, listing]));
  const layoutById = new Map<string, AutoTebBuildLayout>();
  const detailById = new Map<string, { name: string; place: string }>();

  if (input.placements != null) {
    if (typeof input.placements !== "object" || Array.isArray(input.placements)) return null;
    for (const [id, layout] of Object.entries(input.placements as Record<string, unknown>)) {
      if (!known.has(id) || typeof layout !== "string" || !isAutoTebBuildLayout(layout)) {
        return null;
      }
      layoutById.set(id, layout);
    }
  }

  if (input.listings != null) {
    if (!Array.isArray(input.listings) || input.listings.length > collection.length) return null;
    for (const item of input.listings) {
      if (!item || typeof item !== "object" || Array.isArray(item)) return null;
      const row = item as Record<string, unknown>;
      const id = clipText(row.id);
      const layout = String(row.layout ?? "");
      if (!known.has(id) || !isAutoTebBuildLayout(layout)) return null;
      layoutById.set(id, layout);
      const name = clipText(row.name);
      const place = clipText(row.place);
      if (name || place) detailById.set(id, { name, place });
    }
  }

  if (layoutById.size === 0) return null;

  return collection.map((listing) => {
    const detail = detailById.get(listing.id);
    return {
      id: listing.id,
      name: detail?.name || listing.name,
      place: detail?.place || listing.place,
      layout: layoutById.get(listing.id) ?? listing.layout,
    };
  });
}

export function readAutoTebSavedPlacements(
  metadata: Record<string, unknown> | null | undefined,
): AutoTebSavedPlacement[] {
  const raw = metadata?.placements;
  if (!Array.isArray(raw)) return [];
  const saved: AutoTebSavedPlacement[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;
    const row = item as Record<string, unknown>;
    const id = clipText(row.id);
    const name = clipText(row.name);
    const place = clipText(row.place);
    const layout = String(row.layout ?? "");
    if (!id || !name || !isAutoTebBuildLayout(layout)) continue;
    saved.push({ id, name, place, layout });
  }
  return saved;
}

export function groupAutoTebSavedPlacements(placements: readonly AutoTebSavedPlacement[]): {
  layout: AutoTebBuildLayout;
  label: string;
  items: AutoTebSavedPlacement[];
}[] {
  return (["full", "quarter", "classified"] as const).map((layout) => ({
    layout,
    label: layoutLabel(layout),
    items: placements.filter((item) => item.layout === layout),
  }));
}
