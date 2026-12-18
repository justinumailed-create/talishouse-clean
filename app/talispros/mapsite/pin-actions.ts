"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { canManageMapSitePins, isMapSiteAdmin, isOwnMapSite } from "@/lib/mapsite-edit-auth";
import { getAdminSessionAccount } from "@/lib/admin-auth";
import { getStripeClient, getStripeSecretKey } from "@/lib/stripe";
import {
  ADDITIONAL_PINS_CHECKOUT_PURPOSE,
  MAPSITE_ADDITIONAL_PIN_CURRENCY,
  MAPSITE_ADDITIONAL_PIN_PRICE_CENTS,
  PIN_CHECKOUT_QUERY,
  PIN_CHECKOUT_SESSION_QUERY,
  additionalPinCheckoutQuantityError,
  parsePinCheckoutSessionId,
  splitFreeAndPaidPins,
  type MapSitePinDashboardState,
} from "@/lib/talispros/mapsite-additional-pins";
import {
  deleteAdditionalPinRecord,
  fixAdditionalPinRecord,
  fulfillAdditionalPinsFromStripeCheckoutSession,
  loadMapSitePinDashboard,
  mapsiteCannotSellAdditionalPins,
  placeAdditionalPinRecord,
  readMapSiteByFastCodeForAssignment,
  readMapSiteForPinPurchase,
  recordPendingPinPurchase,
  redeemFreePinCredits,
} from "@/lib/talispros/mapsite-additional-pins-service";
import { parsePinCategory } from "@/lib/talispros/mapsite-pin-categories";
import {
  moveMapSiteMainPinLocation,
  updateMapSiteMainPinDetails,
} from "@/lib/talispros/mapsite-platform";
import {
  listMapSitePinEbookOptions,
  setMapSitePinEbookLink,
} from "@/lib/talispros/mapsite-pin-ebooks-service";
import type { MapSitePinEbookOption } from "@/lib/talispros/mapsite-pin-ebooks";
import { normalizePinCoordinate } from "@/lib/talispros/mapsite-additional-pins";
import {
  loadEffectiveCustomPinCategories,
  resolveMapSitePlanRole,
} from "@/lib/talispros/mapsite-root-partners-service";
import {
  PIN_ASSIGNMENT_ERRORS,
  brokerTargetError,
  pinAccountLevelForAccountType,
  validatePinAssignment,
  type PinAccountLevel,
} from "@/lib/talispros/mapsite-pin-assignment";
import {
  buildClaimedMapSitePath,
  toShareableAbsoluteUrl,
} from "@/lib/talispros/mapsite-state";

type PinActionError = { error: string };
type PinActionOk = {
  dashboard: MapSitePinDashboardState;
  /** eBooks deleted together with the PIN. */
  deletedEbooks?: number;
  error?: undefined;
};

function revalidateMapSite(fastCode: string) {
  const code = fastCode.trim().toLowerCase();
  revalidatePath("/talispros/mapsite", "layout");
  if (code) {
    revalidatePath(`/mapsite/${code}`);
    revalidatePath(`/map/${code}`);
    revalidatePath(`/home/${code}`);
    revalidatePath(`/talisbooks/fast/${code}`);
  }
}

async function resolveAppOrigin(): Promise<string> {
  const headerList = await headers();
  const host = headerList.get("x-forwarded-host") ?? headerList.get("host");
  const protocol = headerList.get("x-forwarded-proto") ?? "http";
  if (host) return `${protocol}://${host}`;
  return (
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "") ||
    "http://localhost:3000"
  );
}

/**
 * Who is placing a PIN. The owner session wins (an owner signed in as admin is
 * still the owner); otherwise admin / agent. Recorded on the row so owners can
 * spot PINs they did not create (the "phantom flags" Ralf saw were placed from
 * an admin test session on his account).
 */
async function resolvePinActor(fastCode: string): Promise<{ label: string; kind: "owner" | "admin" | "agent" }> {
  if (await isOwnMapSite(fastCode)) return { label: `owner (${fastCode.toUpperCase()})`, kind: "owner" };
  const account = await getAdminSessionAccount();
  if (account && (await isMapSiteAdmin())) return { label: `${account.name} (${account.fastCode})`, kind: "admin" };
  if (account?.access === "agent") return { label: `${account.name} (${account.fastCode}) [agent:${account.agentId ?? "?"}]`, kind: "agent" };
  return { label: "unknown", kind: "owner" };
}

/** null = none; undefined = not an allowed category for this Mapsite. */
async function validatePinCategory(
  mapsiteId: string,
  fastCode: string,
  value: string | null | undefined,
): Promise<string | null | undefined> {
  if (value == null || value === "") return null;
  const { categories } = await loadEffectiveCustomPinCategories({ mapsiteId, fastCode });
  return parsePinCategory(value, categories);
}

async function pinAccountLevel(site: {
  id: string;
  fastCode: string;
  accountType: string | null;
}): Promise<PinAccountLevel> {
  const role = await resolveMapSitePlanRole({
    fastCode: site.fastCode,
    mapsiteId: site.id,
    accountType: site.accountType,
  });
  if (role === "root") return "broker";
  if (role === "derivative") return "agent";
  return pinAccountLevelForAccountType(site.accountType);
}

/**
 * Assign to Mapsite: Agents must name a Broker FAST Code; Broker, FSBO and
 * Ad Pro may (null = own Mapsite only). The target must be a Broker Mapsite.
 */
async function resolvePinAssignment(
  mapsite: { id: string; fastCode: string; accountType: string },
  value: string | null | undefined,
): Promise<{ assignedFastCode: string | null } | PinActionError> {
  const level = await pinAccountLevel(mapsite);
  const checked = validatePinAssignment({
    level,
    ownFastCode: mapsite.fastCode,
    assignedFastCode: value ?? "",
  });
  if (!checked.ok) return { error: PIN_ASSIGNMENT_ERRORS[checked.error] };
  if (!checked.assignedFastCode) return { assignedFastCode: null };
  const target = await readMapSiteByFastCodeForAssignment(checked.assignedFastCode);
  const targetError = brokerTargetError({
    exists: Boolean(target),
    level: target ? await pinAccountLevel(target) : null,
  });
  if (targetError) return { error: targetError };
  return { assignedFastCode: checked.assignedFastCode };
}

async function authorizePinEdit(fastCode: string): Promise<PinActionError | null> {
  // canManageMapSitePins refuses a public system FAST Code (owner cookie
  // alone is not enough). Agents and paid owners still pass.
  if (await canManageMapSitePins(fastCode)) return null;
  return { error: "Only the Mapsite owner can buy or place PINs." };
}

export type AdditionalPinCheckoutResult =
  /** Remaining PINs go through Stripe; `freeRedeemed` were already added free. */
  | { url: string; freeRedeemed: number; dashboard?: undefined; error?: undefined }
  /** Fully covered by admin-granted free credits — no Stripe. */
  | {
      dashboard: MapSitePinDashboardState;
      freeRedeemed: number;
      url?: undefined;
      error?: undefined;
    }
  | {
      error: string;
      url?: undefined;
      dashboard?: undefined;
      freeRedeemed?: undefined;
    };

export async function createAdditionalPinCheckout(input: {
  mapsiteId: string;
  fastCode: string;
  quantity: number;
  accountTypeSegment?: string | null;
}): Promise<AdditionalPinCheckoutResult> {
  const fastCode = input.fastCode.trim();
  const mapsiteId = input.mapsiteId.trim();
  const denied = await authorizePinEdit(fastCode);
  if (denied) return denied;

  const mapsite = await readMapSiteForPinPurchase(mapsiteId);
  if (!mapsite) return { error: "Mapsite was not found." };
  if (mapsite.fastCode.trim().toLowerCase() !== fastCode.toLowerCase()) {
    return { error: "FAST Code™ does not match this Mapsite." };
  }

  const blocked = mapsiteCannotSellAdditionalPins({
    mapsiteId: mapsite.id,
    fastCode: mapsite.fastCode,
    isDemonstration: mapsite.isDemonstration,
  });
  if (blocked) return { error: blocked };

  const quantityError = additionalPinCheckoutQuantityError(
    mapsite.pinQuota,
    input.quantity,
  );
  if (quantityError) return { error: quantityError };

  // Admin-granted free PIN credits cover PINs first; the rest is $7 CAD each.
  const split = splitFreeAndPaidPins(input.quantity, mapsite.freePinCredits);
  if (split.paid > 0 && !getStripeSecretKey()) {
    return { error: "Stripe is not configured. Set STRIPE_SECRET_KEY." };
  }

  if (split.free > 0) {
    const redeemed = await redeemFreePinCredits({
      mapsiteId: mapsite.id,
      quantity: split.free,
      email: mapsite.email || null,
      fastCode: mapsite.fastCode,
    });
    if (!redeemed.success) {
      return { error: redeemed.error || "Could not apply free PINs." };
    }
    revalidateMapSite(mapsite.fastCode);
  }

  if (split.paid === 0) {
    return {
      dashboard: await loadMapSitePinDashboard(mapsite.id),
      freeRedeemed: split.free,
    };
  }

  const paidQuantity = split.paid;
  const freeNote =
    split.free > 0
      ? ` ${split.free} free PIN${split.free === 1 ? "" : "s"} already added.`
      : "";

  const origin = await resolveAppOrigin();
  const returnPath = buildClaimedMapSitePath({
    fastCode: mapsite.fastCode,
    accountType: input.accountTypeSegment || mapsite.accountType,
  });
  const successUrl = new URL(toShareableAbsoluteUrl(returnPath, origin));
  successUrl.searchParams.set(PIN_CHECKOUT_QUERY, "success");
  const cancelUrl = new URL(toShareableAbsoluteUrl(returnPath, origin));
  cancelUrl.searchParams.set(PIN_CHECKOUT_QUERY, "cancelled");
  const successUrlTemplate = `${successUrl.toString()}&${PIN_CHECKOUT_SESSION_QUERY}={CHECKOUT_SESSION_ID}`;

  try {
    const stripe = getStripeClient();
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: mapsite.email || undefined,
      client_reference_id: mapsite.id,
      line_items: [
        {
          quantity: paidQuantity,
          price_data: {
            currency: MAPSITE_ADDITIONAL_PIN_CURRENCY,
            unit_amount: MAPSITE_ADDITIONAL_PIN_PRICE_CENTS,
            product_data: {
              name: "Tsplits™ Mapsite additional PIN",
              description: "One additional map PIN on your Mapsite ($7 CAD).",
            },
          },
        },
      ],
      metadata: {
        purpose: ADDITIONAL_PINS_CHECKOUT_PURPOSE,
        mapSiteId: mapsite.id,
        fastCode: mapsite.fastCode,
        quantity: String(paidQuantity),
        freeQuantity: String(split.free),
        unitAmountCents: String(MAPSITE_ADDITIONAL_PIN_PRICE_CENTS),
      },
      success_url: successUrlTemplate,
      cancel_url: cancelUrl.toString(),
    });

    if (!session.url) {
      return { error: `Stripe Checkout did not return a URL.${freeNote}` };
    }

    await recordPendingPinPurchase({
      mapsiteId: mapsite.id,
      quantity: paidQuantity,
      stripeCheckoutSessionId: session.id,
      email: mapsite.email || null,
      fastCode: mapsite.fastCode,
    });

    return { url: session.url, freeRedeemed: split.free };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to start Stripe Checkout.";
    console.error("[mapsite-pins] checkout session failed:", message);
    return { error: `${message}${freeNote}` };
  }
}

export async function confirmAdditionalPinCheckout(
  sessionId: string,
): Promise<{ dashboard?: MapSitePinDashboardState; alreadyProcessed?: boolean } | PinActionError> {
  const id = parsePinCheckoutSessionId(sessionId);
  if (!id) return { error: "Missing Checkout session." };
  if (!getStripeSecretKey()) {
    return { error: "Stripe is not configured. Set STRIPE_SECRET_KEY." };
  }

  try {
    const stripe = getStripeClient();
    const session = await stripe.checkout.sessions.retrieve(id);
    const result = await fulfillAdditionalPinsFromStripeCheckoutSession(session);
    if (!result.success) return { error: result.error || "Could not unlock PINs." };
    if (result.ignored) return { error: "This Checkout session is not a PIN purchase." };
    const mapsiteId = session.metadata?.mapSiteId || session.client_reference_id || "";
    const dashboard = mapsiteId ? await loadMapSitePinDashboard(mapsiteId) : undefined;
    if (session.metadata?.fastCode) revalidateMapSite(session.metadata.fastCode);
    return { dashboard, alreadyProcessed: result.alreadyProcessed };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Stripe Checkout lookup failed.";
    return { error: message };
  }
}

export async function placeMapSiteAdditionalPin(input: {
  mapsiteId: string;
  fastCode: string;
  latitude: number;
  longitude: number;
  label?: string | null;
  category?: string | null;
  /** Assign to Mapsite: Broker FAST Code (required for Agents). */
  assignedFastCode?: string | null;
  /** Standalone PIN photo URL (never pulled from eBooks). */
  photoUrl?: string | null;
  /** Short caption shown on this PIN popup. */
  caption?: string | null;
}): Promise<PinActionOk | PinActionError> {
  const fastCode = input.fastCode.trim();
  const denied = await authorizePinEdit(fastCode);
  if (denied) return denied;

  const mapsite = await readMapSiteForPinPurchase(input.mapsiteId);
  if (!mapsite) return { error: "Mapsite was not found." };
  if (mapsite.fastCode.trim().toLowerCase() !== fastCode.toLowerCase()) {
    return { error: "FAST Code™ does not match this Mapsite." };
  }
  const category = await validatePinCategory(mapsite.id, fastCode, input.category);
  if (category === undefined) return { error: "Choose one of the listed categories." };
  const blocked = mapsiteCannotSellAdditionalPins({
    mapsiteId: mapsite.id,
    fastCode: mapsite.fastCode,
    isDemonstration: mapsite.isDemonstration,
  });
  if (blocked) return { error: blocked };
  const assignment = await resolvePinAssignment(mapsite, input.assignedFastCode);
  if ("error" in assignment) return { error: assignment.error };

  const placed = await placeAdditionalPinRecord({
    mapsiteId: mapsite.id,
    latitude: input.latitude,
    longitude: input.longitude,
    label: input.label,
    category,
    assignedFastCode: assignment.assignedFastCode,
    photoUrl: input.photoUrl,
    caption: input.caption,
    createdBy: await resolvePinActor(fastCode),
  });
  if (placed.error || !placed.dashboard) {
    return { error: placed.error || "Could not place PIN." };
  }
  revalidateMapSite(fastCode);
  if (assignment.assignedFastCode) revalidateMapSite(assignment.assignedFastCode);
  return { dashboard: placed.dashboard };
}

export async function fixMapSiteAdditionalPin(input: {
  mapsiteId: string;
  fastCode: string;
  pinId: string;
  latitude: number;
  longitude: number;
  label?: string | null;
  /** undefined = unchanged; null / "" = uncategorised. */
  category?: string | null;
  /** Assign to Mapsite. undefined = unchanged; "" = own Mapsite only (not allowed for Agents). */
  assignedFastCode?: string | null;
  /** Standalone PIN photo URL; undefined = unchanged, null / "" = clear. */
  photoUrl?: string | null;
  /** Short caption; undefined = unchanged, null / "" = clear. */
  caption?: string | null;
}): Promise<PinActionOk | PinActionError> {
  const fastCode = input.fastCode.trim();
  const denied = await authorizePinEdit(fastCode);
  if (denied) return denied;

  const mapsite = await readMapSiteForPinPurchase(input.mapsiteId);
  if (!mapsite) return { error: "Mapsite was not found." };
  if (mapsite.fastCode.trim().toLowerCase() !== fastCode.toLowerCase()) {
    return { error: "FAST Code™ does not match this Mapsite." };
  }
  const category =
    input.category === undefined
      ? undefined
      : await validatePinCategory(mapsite.id, fastCode, input.category);
  if (input.category !== undefined && category === undefined) {
    return { error: "Choose one of the listed categories." };
  }

  let assignedFastCode: string | null | undefined;
  if (input.assignedFastCode !== undefined) {
    const assignment = await resolvePinAssignment(mapsite, input.assignedFastCode);
    if ("error" in assignment) return { error: assignment.error };
    assignedFastCode = assignment.assignedFastCode;
  }

  const fixed = await fixAdditionalPinRecord({
    mapsiteId: mapsite.id,
    pinId: input.pinId,
    latitude: input.latitude,
    longitude: input.longitude,
    label: input.label,
    category,
    assignedFastCode,
    photoUrl: input.photoUrl,
    caption: input.caption,
  });
  if (fixed.error || !fixed.dashboard) {
    return { error: fixed.error || "Could not update PIN." };
  }
  revalidateMapSite(fastCode);
  if (assignedFastCode) revalidateMapSite(assignedFastCode);
  return { dashboard: fixed.dashboard };
}

/**
 * Unlink & move (Ralf, Nov 27 item #7): the owner dragged the main PIN off
 * its geocoded address to the exact spot. Saves only latitude / longitude on
 * the existing mapsites row (no schema change); the address text stays.
 */
export async function moveMapSiteMainPin(input: {
  mapsiteId: string;
  fastCode: string;
  latitude: number;
  longitude: number;
}): Promise<{ latitude: number; longitude: number } | PinActionError> {
  const fastCode = input.fastCode.trim();
  const denied = await authorizePinEdit(fastCode);
  if (denied) return denied;
  const latitude = normalizePinCoordinate(input.latitude, "lat");
  const longitude = normalizePinCoordinate(input.longitude, "lng");
  if (latitude == null || longitude == null) return { error: "That spot is not on the map." };
  const mapsite = await readMapSiteForPinPurchase(input.mapsiteId);
  if (!mapsite) return { error: "Mapsite was not found." };
  if (mapsite.fastCode.trim().toLowerCase() !== fastCode.toLowerCase()) {
    return { error: "FAST Code™ does not match this Mapsite." };
  }
  const result = await moveMapSiteMainPinLocation({
    mapsiteId: mapsite.id,
    fastCode,
    latitude,
    longitude,
  });
  if (!result.ok) return { error: result.error };
  revalidateMapSite(fastCode);
  return { latitude, longitude };
}

/**
 * Owner updates the main PIN's full address, standalone photo, and/or short caption
 * across all Mapsites (Ralf, Dec 17).
 */
export async function updateMapSiteMainPinDetailsAction(input: {
  mapsiteId: string;
  fastCode: string;
  propertyAddress?: string | null;
  pinPhotoUrl?: string | null;
  pinCaption?: string | null;
}): Promise<
  | {
      propertyAddress?: string | null;
      pinPhotoUrl?: string | null;
      pinCaption?: string | null;
      error?: undefined;
    }
  | PinActionError
> {
  const fastCode = input.fastCode.trim();
  const denied = await authorizePinEdit(fastCode);
  if (denied) return denied;

  const mapsite = await readMapSiteForPinPurchase(input.mapsiteId);
  if (!mapsite) return { error: "Mapsite was not found." };
  if (mapsite.fastCode.trim().toLowerCase() !== fastCode.toLowerCase()) {
    return { error: "FAST Code™ does not match this Mapsite." };
  }

  const result = await updateMapSiteMainPinDetails({
    mapsiteId: mapsite.id,
    fastCode,
    propertyAddress: input.propertyAddress,
    pinPhotoUrl: input.pinPhotoUrl,
    pinCaption: input.pinCaption,
  });
  if (!result.ok) return { error: result.error };
  revalidateMapSite(fastCode);
  return {
    propertyAddress: result.propertyAddress,
    pinPhotoUrl: result.pinPhotoUrl,
    pinCaption: result.pinCaption,
  };
}

export async function deleteMapSiteAdditionalPin(input: {
  mapsiteId: string;
  fastCode: string;
  pinId: string;
}): Promise<PinActionOk | PinActionError> {
  const fastCode = input.fastCode.trim();
  const denied = await authorizePinEdit(fastCode);
  if (denied) return denied;

  const mapsite = await readMapSiteForPinPurchase(input.mapsiteId);
  if (!mapsite) return { error: "Mapsite was not found." };
  if (mapsite.fastCode.trim().toLowerCase() !== fastCode.toLowerCase()) {
    return { error: "FAST Code™ does not match this Mapsite." };
  }

  const removed = await deleteAdditionalPinRecord({
    mapsiteId: mapsite.id,
    pinId: input.pinId,
    fastCode: mapsite.fastCode,
  });
  if (removed.error || !removed.dashboard) {
    return { error: removed.error || "Could not delete PIN." };
  }
  revalidateMapSite(fastCode);
  return { dashboard: removed.dashboard, deletedEbooks: removed.deletedEbooks ?? 0 };
}

type PinEbooksResult = { ebooks: MapSitePinEbookOption[]; error?: undefined } | PinActionError;

async function authorizedPinMapSite(input: { mapsiteId: string; fastCode: string }) {
  const fastCode = input.fastCode.trim();
  const denied = await authorizePinEdit(fastCode);
  if (denied) return denied;
  const mapsite = await readMapSiteForPinPurchase(input.mapsiteId);
  if (!mapsite) return { error: "Mapsite was not found." };
  if (mapsite.fastCode.trim().toLowerCase() !== fastCode.toLowerCase()) {
    return { error: "FAST Code™ does not match this Mapsite." };
  }
  return mapsite;
}

/** eBooks on this Mapsite and which extra PIN each one belongs to (owner only). */
export async function listMapSitePinEbooks(input: {
  mapsiteId: string;
  fastCode: string;
}): Promise<PinEbooksResult> {
  const mapsite = await authorizedPinMapSite(input);
  if ("error" in mapsite) return { error: mapsite.error };
  const result = await listMapSitePinEbookOptions({
    mapsiteId: mapsite.id,
    fastCode: mapsite.fastCode,
  });
  if (result.error) return { error: result.error };
  return { ebooks: result.ebooks };
}

/** Attach an eBook to an extra PIN, or detach it with bookId null (owner only). */
export async function linkMapSitePinEbook(input: {
  mapsiteId: string;
  fastCode: string;
  pinId: string;
  bookId: string | null;
}): Promise<PinEbooksResult> {
  const mapsite = await authorizedPinMapSite(input);
  if ("error" in mapsite) return { error: mapsite.error };
  const result = await setMapSitePinEbookLink({
    mapsiteId: mapsite.id,
    fastCode: mapsite.fastCode,
    pinId: input.pinId,
    bookId: input.bookId,
  });
  if (result.error) return { error: result.error };
  revalidateMapSite(mapsite.fastCode);
  return { ebooks: result.ebooks };
}
