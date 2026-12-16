import "server-only";

import { getSupabaseAdmin, isSupabaseAdminConfigured } from "@/lib/supabaseAdmin";
import { mapsitePublicPinLabel } from "@/lib/mapsite-pin-label";
import { additionalPinCardCopy } from "@/lib/talismaps/map-engine/pin-focus-camera";
import { additionalPinMapLabel } from "@/lib/talispros/mapsite-additional-pins";
import { bookLinkedPinId } from "@/lib/talispros/mapsite-pin-ebooks";
import { parseMapsiteFlagIdentity } from "@/lib/talispros/flag-identity";

/**
 * Viewer link preview title = the label of the PIN the eBook is linked to
 * (Arun, Dec 17: "The pin label").
 * - Book linked to an extra PIN (metadata.pinId): that PIN's label, as in its
 *   PIN popup header (additionalPinCardCopy) and the OTHER PINS chip.
 * - Main PIN book: the main PIN label shown on the map and the OTHER PINS chip
 *   (mapsitePublicPinLabel, which never shows a personal name).
 * Null when the book has no Mapsite, so the caller uses the fallback order.
 */
export async function loadViewerPinLabelTitle(input: {
  bookId?: string | null;
  slug?: string | null;
  fastCode?: string | null;
  isolatedBookshelf?: boolean;
}): Promise<string | null> {
  if (input.isolatedBookshelf || !isSupabaseAdminConfigured()) return null;
  const admin = getSupabaseAdmin();
  const bookQuery = admin.from("talisbooks_books").select("id, fast_code, mapsite_id, metadata");
  const { data: book } = input.bookId
    ? await bookQuery.eq("id", input.bookId).maybeSingle()
    : await bookQuery.eq("slug", input.slug || "").maybeSingle();
  if (!book) return null;
  const code = (book.fast_code || input.fastCode || "").trim().toLowerCase();
  let siteQuery = admin
    .from("mapsites")
    .select(
      "id, fast_code, property_title, property_address, account_type, agent_name, owner_first_name, owner_last_name",
    )
    .limit(1);
  siteQuery = book.mapsite_id ? siteQuery.eq("id", book.mapsite_id) : siteQuery.ilike("fast_code", code);
  if (!book.mapsite_id && !code) return null;
  const { data: site } = await siteQuery.maybeSingle();
  if (!site) return null;

  const metadata = (book.metadata || {}) as Record<string, unknown>;
  const pinId = bookLinkedPinId(metadata);
  if (pinId) {
    const { data: pin } = await admin
      .from("mapsite_additional_pins")
      .select("id, label, latitude, longitude")
      .eq("id", pinId)
      .eq("mapsite_id", site.id)
      .maybeSingle();
    if (pin) {
      const copy = additionalPinCardCopy({
        label: additionalPinMapLabel(pin.label),
        latitude: Number(pin.latitude) || 0,
        longitude: Number(pin.longitude) || 0,
      });
      return copy.untitled ? null : copy.title;
    }
    // Linked PIN no longer exists: treat as not linked to a PIN.
    return null;
  }

  const { data: siblings } = await admin
    .from("talisbooks_books")
    .select("metadata, created_at")
    .ilike("fast_code", (site.fast_code || code).toLowerCase())
    .order("created_at", { ascending: true })
    .limit(200);
  const flagSource = (siblings || [])
    .map((row) => (row.metadata || {}) as Record<string, unknown>)
    .find((m) => !bookLinkedPinId(m) && typeof m.flagIdentity === "string");
  const flagMeta = flagSource || metadata;
  const ownerName = `${site.owner_first_name || ""} ${site.owner_last_name || ""}`.trim();
  const label = mapsitePublicPinLabel({
    propertyTitle: site.property_title,
    address: site.property_address,
    fallback: (site.fast_code || code).trim().toUpperCase() || "Location",
    agentName:
      typeof flagMeta.flagName === "string" && flagMeta.flagName.trim()
        ? flagMeta.flagName.trim()
        : null,
    flagIdentity:
      typeof flagMeta.flagIdentity === "string"
        ? parseMapsiteFlagIdentity(flagMeta.flagIdentity)
        : null,
    accountType: site.account_type,
    ownerName,
  } as Parameters<typeof mapsitePublicPinLabel>[0]);
  return label?.trim() || null;
}

/** Owner / agent names of the book's Mapsite, to keep personal names out of fallback titles. */
export async function loadViewerOwnerNames(fastCode?: string | null): Promise<string[]> {
  const code = fastCode?.trim().toLowerCase() || "";
  if (!code || !isSupabaseAdminConfigured()) return [];
  const { data } = await getSupabaseAdmin()
    .from("mapsites")
    .select("agent_name, owner_first_name, owner_last_name")
    .ilike("fast_code", code)
    .limit(1)
    .maybeSingle();
  if (!data) return [];
  return [
    data.agent_name || "",
    `${data.owner_first_name || ""} ${data.owner_last_name || ""}`.trim(),
  ].filter((v) => v.trim());
}
