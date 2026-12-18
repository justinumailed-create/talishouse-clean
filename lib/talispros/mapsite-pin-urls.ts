/**
 * Each PIN keeps its own URL button (Ralf, Dec 17: "when you upload one URL it
 * shows up on all PINs in the Mapsite").
 *
 * - Main PIN: the Mapsite listing URL (mapsites.mls_url, then broker_url), as before.
 * - Extra PIN: only mapsite_additional_pins.listing_url. It never falls back to
 *   the Mapsite URL, so a link saved on one PIN never appears on another.
 */

import { resolvePinListingUrl } from "@/lib/talispros/mapsite-url-gate";

export type PinUrlTarget =
  | { kind: "main" }
  | { kind: "extra"; pinId: string }
  | { kind: "other" };

/** Which PIN a popup or save belongs to. */
export function pinUrlTarget(
  selectedPinId: string | null | undefined,
  mapsiteId: string,
  extraPinIds: ReadonlyArray<string>,
): PinUrlTarget {
  const id = selectedPinId?.trim() || "";
  if (!id || id === mapsiteId) return { kind: "main" };
  if (extraPinIds.includes(id)) return { kind: "extra", pinId: id };
  // Partner PINs from another Mapsite: show no URL of this Mapsite.
  return { kind: "other" };
}

/** URL shown on the URL button of the selected PIN. */
export function listingUrlForPin(input: {
  target: PinUrlTarget;
  mainListingUrl: string | null | undefined;
  extraPins: ReadonlyArray<{ id: string; listingUrl?: string | null }>;
}): string | null {
  if (input.target.kind === "main") return input.mainListingUrl?.trim() || null;
  if (input.target.kind === "other") return null;
  const pinId = input.target.pinId;
  const pin = input.extraPins.find((item) => item.id === pinId);
  return resolvePinListingUrl(pin?.listingUrl ?? null, null);
}

/** Store an extra PIN URL as a clean https/http address; empty clears it. */
export function isMissingPinListingUrlColumn(message: string | null | undefined): boolean {
  return /listing_url/i.test(message || "");
}
