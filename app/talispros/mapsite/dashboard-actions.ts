"use server";

import { revalidatePath } from "next/cache";
import { updateMapSiteResources } from "@/lib/talispros/mapsite-platform";
import { getSupabaseAdmin, isSupabaseAdminConfigured } from "@/lib/supabaseAdmin";
import { isMissingPinListingUrlColumn } from "@/lib/talispros/mapsite-pin-urls";
import { savePinPresentationRecord } from "@/lib/talispros/mapsite-pin-presentation-service";
import {
  parsePinPresentation,
  type PinPresentationFields,
} from "@/lib/talispros/mapsite-pin-presentation";
import { personalHomePath } from "@/lib/talispros/personal-home";
import { requireMapSiteEditAccess } from "@/lib/mapsite-edit-auth";
import { getTalisBooksBookshelf } from "@/lib/talisbooks/library";
import { displayShelfBookTitle } from "@/lib/talisbooks/book-title";
import {
  isAllowedOwnerImageUrl,
  MAPSITE_PARTNER_TEXT_COLUMNS,
  MAPSITE_PARTNER_TEXT_LIMITS,
  isValidCardPhone,
  normalizeBookshelfOrder,
  normalizePartnerText,
  type MapSiteBrandingField,
  type MapSitePartnerTextField,
  type MapSiteOwnerCustomizations,
} from "@/lib/talispros/mapsite-owner-customizations";
import {
  readMapSiteIdentity,
  saveMapSiteOwnerCustomizations,
} from "@/lib/talispros/mapsite-owner-customizations-service";

type ActionError = { error: string };

export type OwnerShelfBook = {
  id: string;
  slug: string;
  title: string;
  coverImageUrl: string | null;
  coverGradient: string;
  publishStatus: string;
};

function revalidateOwnerSurfaces(fastCode: string) {
  const code = fastCode.trim().toLowerCase();
  revalidatePath("/talispros/mapsite", "layout");
  if (!code) return;
  revalidatePath(`/mapsite/${code}`);
  revalidatePath(`/mapsite/${code}/map`);
  revalidatePath(`/mapsite/${code}/pin`);
  revalidatePath(`/map/${code}`);
  revalidatePath(personalHomePath(code));
  revalidatePath(`/${code}`);
  revalidatePath(`/talispros/mapsites/${code}`);
  revalidatePath(`/talisbooks/fast/${code}`);
}

/**
 * Same gate as the PIN Dashboard: owner session + completed activation payment,
 * or a Mapsite admin. The mapsiteId ↔ FAST Code pairing is re-read from the DB.
 */
async function authorizeOwner(input: {
  mapsiteId: string;
  fastCode: string;
}): Promise<{ mapsiteId: string; fastCode: string } | ActionError> {
  const fastCode = input.fastCode.trim().toLowerCase();
  if (!fastCode || !input.mapsiteId.trim()) {
    return { error: "Mapsite and FAST Code™ are required." };
  }
  try {
    await requireMapSiteEditAccess(fastCode);
  } catch {
    return { error: "Only the paid Mapsite owner can change this." };
  }
  const identity = await readMapSiteIdentity(input.mapsiteId);
  if (!identity) return { error: "Mapsite was not found." };
  if (identity.fastCode !== fastCode) {
    return { error: "FAST Code™ does not match this Mapsite." };
  }
  return { mapsiteId: identity.id, fastCode };
}

/** Save or reset (url = null) the left-card logo or partner photo override. */
export async function saveMapSiteBrandingAction(input: {
  mapsiteId: string;
  fastCode: string;
  field: MapSiteBrandingField;
  url: string | null;
}): Promise<{ customizations: MapSiteOwnerCustomizations } | ActionError> {
  const auth = await authorizeOwner(input);
  if ("error" in auth) return auth;
  if (input.field !== "logo" && input.field !== "partnerImage") {
    return { error: "Unknown image slot." };
  }

  const url = input.url?.trim() || null;
  if (url && !isAllowedOwnerImageUrl(url, process.env.NEXT_PUBLIC_SUPABASE_URL)) {
    return { error: "Upload the image here first, then save." };
  }

  const column = input.field === "logo" ? "logo_url" : "partner_image_url";
  const saved = await saveMapSiteOwnerCustomizations({
    mapsiteId: auth.mapsiteId,
    fastCode: auth.fastCode,
    patch: { [column]: url },
  });
  if (!saved.customizations) return { error: saved.error || "Could not save." };
  revalidateOwnerSurfaces(auth.fastCode);
  return { customizations: saved.customizations };
}

/** Save or reset (value = null) the left-card partner name or tagline. */
export async function saveMapSitePartnerTextAction(input: {
  mapsiteId: string;
  fastCode: string;
  field: MapSitePartnerTextField;
  value: string | null;
}): Promise<{ customizations: MapSiteOwnerCustomizations } | ActionError> {
  const auth = await authorizeOwner(input);
  if ("error" in auth) return auth;
  if (!(input.field in MAPSITE_PARTNER_TEXT_COLUMNS)) {
    return { error: "Unknown card field." };
  }
  const normalized = normalizePartnerText(input.value, input.field);
  const labels: Record<MapSitePartnerTextField, string> = {
    partnerName: "Name",
    partnerTagline: "Tagline",
    cardTitle: "Card title",
    cardAddress: "Address",
    cardPhone: "Telephone",
    contractText: "Contract text",
  };
  if (normalized.tooLong) {
    return {
      error: `${labels[input.field]} must be ${MAPSITE_PARTNER_TEXT_LIMITS[input.field]} characters or fewer.`,
    };
  }
  if (input.value !== null && !normalized.value) {
    return { error: "Enter some text, or use Reset to default." };
  }
  if (input.field === "cardPhone" && normalized.value && !isValidCardPhone(normalized.value)) {
    return { error: "Enter a valid telephone number (digits, spaces, + ( ) -)." };
  }
  const column = MAPSITE_PARTNER_TEXT_COLUMNS[input.field];
  const saved = await saveMapSiteOwnerCustomizations({
    mapsiteId: auth.mapsiteId,
    fastCode: auth.fastCode,
    patch: { [column]: normalized.value },
  });
  if (!saved.customizations) return { error: saved.error || "Could not save." };
  revalidateOwnerSurfaces(auth.fastCode);
  return { customizations: saved.customizations };
}

async function loadShelfBooks(fastCode: string): Promise<OwnerShelfBook[]> {
  const shelf = await getTalisBooksBookshelf({ fastCode });
  return shelf.books
    .filter((book) => !book.decorative)
    .map((book) => ({
      id: book.id,
      slug: book.slug,
      title: displayShelfBookTitle(book.title) || book.title || "Untitled",
      coverImageUrl: book.coverImageUrl,
      coverGradient: book.coverGradient,
      publishStatus: book.publishStatus,
    }));
}

/** Owner's FAST-Code shelf in its current (saved) order. */
export async function loadOwnerBookshelfAction(input: {
  mapsiteId: string;
  fastCode: string;
}): Promise<{ books: OwnerShelfBook[] } | ActionError> {
  const auth = await authorizeOwner(input);
  if ("error" in auth) return auth;
  return { books: await loadShelfBooks(auth.fastCode) };
}

/** Persist a drag-and-drop order. Only ids on this FAST Code shelf are kept. */
export async function saveBookshelfOrderAction(input: {
  mapsiteId: string;
  fastCode: string;
  orderedBookIds: string[];
}): Promise<{ books: OwnerShelfBook[] } | ActionError> {
  const auth = await authorizeOwner(input);
  if ("error" in auth) return auth;

  const current = await loadShelfBooks(auth.fastCode);
  const allowed = new Set(current.map((book) => book.id));
  const ordered = normalizeBookshelfOrder(input.orderedBookIds).filter((id) =>
    allowed.has(id),
  );
  // Keep any shelf books the client did not send, at the end, in current order.
  for (const book of current) {
    if (!ordered.includes(book.id)) ordered.push(book.id);
  }

  const saved = await saveMapSiteOwnerCustomizations({
    mapsiteId: auth.mapsiteId,
    fastCode: auth.fastCode,
    patch: { bookshelf_order: ordered },
  });
  if (!saved.customizations) return { error: saved.error || "Could not save order." };
  revalidateOwnerSurfaces(auth.fastCode);
  return { books: await loadShelfBooks(auth.fastCode) };
}

function normalizeOwnerListingUrl(value: string): { url: string | null; invalid: boolean } {
  const raw = value.trim();
  if (!raw) return { url: null, invalid: false };
  const href = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  try {
    const parsed = new URL(href);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return { url: null, invalid: true };
    }
    if (parsed.hostname.length < 1) return { url: null, invalid: true };
    return { url: parsed.toString(), invalid: false };
  } catch {
    return { url: null, invalid: true };
  }
}

/**
 * Owner: set the PIN-card URL button (MLS / brokerage). Empty clears it
 * (the button stays grey). Writes mls_url; clearing also drops broker_url
 * so a leftover brokerage link does not keep the button live.
 */
export async function saveMapSiteListingLinksAction(input: {
  mapsiteId: string;
  fastCode: string;
  listingUrl: string;
  /**
   * Extra PIN this URL belongs to. Omitted, empty or the Mapsite id = main PIN,
   * which keeps writing mapsites.mls_url. An extra PIN writes only its own
   * mapsite_additional_pins.listing_url (Ralf, Dec 17).
   */
  pinId?: string | null;
  /** Optional Presentation Page fields. Omitted keeps a URL-only save. */
  presentation?: PinPresentationFields | null;
}): Promise<{ listingUrl: string | null; presentation?: PinPresentationFields } | ActionError> {
  const auth = await authorizeOwner(input);
  if ("error" in auth) return auth;
  const parsed = normalizeOwnerListingUrl(input.listingUrl);
  if (parsed.invalid) return { error: "Enter a valid https:// web address." };
  const pinId = input.pinId?.trim() || "";
  if (input.presentation) {
    if (pinId && pinId !== auth.mapsiteId) {
      const extra = await supabasePinExists(auth.mapsiteId, pinId);
      if (extra) return extra;
    }
    const saved = await savePinPresentationRecord({
      mapsiteId: auth.mapsiteId,
      pinId: pinId && pinId !== auth.mapsiteId ? pinId : null,
      listingUrl: parsed.url,
      presentation: parsePinPresentation(input.presentation),
    });
    if ("error" in saved) return saved;
    revalidateOwnerSurfaces(auth.fastCode);
    revalidatePath(`/mapsite/${auth.fastCode}/pin/${pinId && pinId !== auth.mapsiteId ? pinId : auth.mapsiteId}`);
    return { listingUrl: saved.listingUrl, presentation: saved.presentation };
  }
  if (pinId && pinId !== auth.mapsiteId) {
    return saveExtraPinListingUrl(auth.mapsiteId, pinId, parsed.url, auth.fastCode);
  }
  const result = await updateMapSiteResources(auth.mapsiteId, {
    mls_url: parsed.url,
    ...(parsed.url ? {} : { broker_url: null }),
  });
  if (!result.ok) return { error: result.error };
  revalidateOwnerSurfaces(auth.fastCode);
  return { listingUrl: result.mapsite.mls_url || result.mapsite.broker_url };
}

async function supabasePinExists(
  mapsiteId: string,
  pinId: string,
): Promise<ActionError | null> {
  if (!isSupabaseAdminConfigured()) return { error: "Saving is not available right now." };
  const supabase = getSupabaseAdmin();
  const { data: pin, error } = await supabase
    .from("mapsite_additional_pins")
    .select("id")
    .eq("id", pinId)
    .eq("mapsite_id", mapsiteId)
    .maybeSingle();
  if (error || !pin) return { error: "This PIN was not found on this Mapsite." };
  return null;
}

/** Owner: set or clear (url = null) the URL button of one extra PIN only. */
async function saveExtraPinListingUrl(
  mapsiteId: string,
  pinId: string,
  url: string | null,
  fastCode: string,
): Promise<{ listingUrl: string | null } | ActionError> {
  if (!isSupabaseAdminConfigured()) return { error: "Saving is not available right now." };
  const supabase = getSupabaseAdmin();
  const { data: pin, error: readError } = await supabase
    .from("mapsite_additional_pins")
    .select("id")
    .eq("id", pinId)
    .eq("mapsite_id", mapsiteId)
    .maybeSingle();
  if (readError || !pin) return { error: "This PIN was not found on this Mapsite." };
  const { data, error } = await supabase
    .from("mapsite_additional_pins")
    .update({ listing_url: url, updated_at: new Date().toISOString() })
    .eq("id", pinId)
    .eq("mapsite_id", mapsiteId)
    .select("listing_url")
    .maybeSingle();
  if (error || !data) {
    if (isMissingPinListingUrlColumn(error?.message)) {
      return { error: "Saving a URL for this PIN is not available yet." };
    }
    return { error: "Could not save the URL for this PIN." };
  }
  revalidateOwnerSurfaces(fastCode);
  return { listingUrl: data.listing_url ?? null };
}
