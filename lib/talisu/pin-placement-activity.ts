/**
 * Recent activity the Media Directory can show by FAST Code.
 * There is no syndication post log. This reads real PIN placements only.
 */

import { getSupabaseAdmin, isSupabaseAdminConfigured } from "@/lib/supabaseAdmin";
import { getSupabaseReadClient } from "@/lib/supabaseClient";

export type PinPlacementRow = {
  fastCode: string;
  pin: string;
  placedAt: string | null;
};

export type PinPlacementGroup = {
  fastCode: string;
  pins: PinPlacementRow[];
};

function reader() {
  return getSupabaseReadClient() ?? (isSupabaseAdminConfigured() ? getSupabaseAdmin() : null);
}

function pinLabel(value: string | null | undefined, fallback: string): string {
  const text = value?.replace(/\s+/g, " ").replace(/[\u2014\u2013]/g, "-").trim();
  return text || fallback;
}

function placedDate(value: string | null | undefined): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 10);
}

export async function loadPinPlacementsByFastCode(): Promise<PinPlacementGroup[]> {
  const supabase = reader();
  if (!supabase) return [];

  const [{ data: mapsites, error: mapsiteError }, { data: extraPins, error: extraError }] = await Promise.all([
    supabase
      .from("mapsites")
      .select("id, fast_code, property_title, created_at, latitude, longitude")
      .not("fast_code", "is", null)
      .not("latitude", "is", null)
      .not("longitude", "is", null),
    supabase
      .from("mapsite_additional_pins")
      .select("id, mapsite_id, label, created_at, assigned_fast_code"),
  ]);

  if (mapsiteError || extraError) return [];

  const mapsiteById = new Map<string, { fastCode: string }>();
  const rows: PinPlacementRow[] = [];

  for (const site of mapsites ?? []) {
    const fastCode = String(site.fast_code || "").trim().toLowerCase();
    if (!fastCode) continue;
    mapsiteById.set(String(site.id), { fastCode });
    rows.push({
      fastCode,
      pin: pinLabel(site.property_title, "Home PIN"),
      placedAt: placedDate(site.created_at),
    });
  }

  const missingIds = [...new Set((extraPins ?? []).map((pin) => String(pin.mapsite_id)).filter((id) => !mapsiteById.has(id)))];
  if (missingIds.length) {
    const { data: extraSites } = await supabase
      .from("mapsites")
      .select("id, fast_code")
      .in("id", missingIds);
    for (const site of extraSites ?? []) {
      const fastCode = String(site.fast_code || "").trim().toLowerCase();
      if (fastCode) mapsiteById.set(String(site.id), { fastCode });
    }
  }

  for (const pin of extraPins ?? []) {
    const assigned = String(pin.assigned_fast_code || "").trim().toLowerCase();
    const owner = mapsiteById.get(String(pin.mapsite_id));
    const fastCode = assigned || owner?.fastCode || "";
    if (!fastCode) continue;
    rows.push({
      fastCode,
      pin: pinLabel(pin.label, "PIN"),
      placedAt: placedDate(pin.created_at),
    });
  }

  const groups = new Map<string, PinPlacementRow[]>();
  for (const row of rows) {
    const list = groups.get(row.fastCode) ?? [];
    list.push(row);
    groups.set(row.fastCode, list);
  }

  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([fastCode, pins]) => ({
      fastCode,
      pins: pins.sort((a, b) => (b.placedAt || "").localeCompare(a.placedAt || "")),
    }));
}

/** PIN placements for one FAST Code. Empty when the code is blank or unknown. */
export async function loadPinPlacementsForFastCode(
  fastCode: string,
): Promise<PinPlacementGroup | null> {
  const code = fastCode.trim().toLowerCase();
  if (!code) return null;
  const groups = await loadPinPlacementsByFastCode();
  return groups.find((group) => group.fastCode === code) ?? { fastCode: code, pins: [] };
}
