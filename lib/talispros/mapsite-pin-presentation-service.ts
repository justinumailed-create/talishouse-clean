import { getSupabaseAdmin, isSupabaseAdminConfigured } from "@/lib/supabaseAdmin";
import { getSupabaseReadClient } from "@/lib/supabaseClient";
import { resolvePinListingUrl } from "@/lib/talispros/mapsite-url-gate";
import { getMapSitePlatformByFastCode } from "@/lib/talispros/mapsite-platform";
import {
  emptyPinPresentationRecord,
  isMissingPinPresentationColumn,
  parsePinPresentation,
  pinPresentationRecord,
  serializePinPresentation,
  type PinPresentationFields,
  type PinPresentationRecord,
} from "@/lib/talispros/mapsite-pin-presentation";
import { pinInquiryOwnerFastCode } from "@/lib/talispros/pin-inquiry-owner";

type MapsitePresentationRow = {
  id: string;
  fast_code: string | null;
  property_title: string | null;
  property_address: string | null;
  mls_url: string | null;
  broker_url: string | null;
  website?: string | null;
  pin_photo_url?: string | null;
  pin_caption?: string | null;
  main_pin_presentation?: unknown;
  agent_name?: string | null;
  email?: string | null;
  account_type?: string | null;
};

type ExtraPinPresentationRow = {
  id: string;
  mapsite_id: string;
  label: string | null;
  listing_url?: string | null;
  photo_url?: string | null;
  caption?: string | null;
  presentation?: unknown;
  assigned_fast_code?: string | null;
};

export type LoadedPinPresentation = {
  mapsiteId: string;
  fastCode: string;
  pinId: string;
  isMainPin: boolean;
  title: string;
  address: string;
  caption: string | null;
  photoUrl: string | null;
  agentName: string | null;
  agentEmail: string | null;
  inquiryFastCode: string;
  presentation: PinPresentationRecord;
};

function reader() {
  return getSupabaseReadClient() ?? (isSupabaseAdminConfigured() ? getSupabaseAdmin() : null);
}

async function loadMapsiteRow(fastCode: string): Promise<MapsitePresentationRow | null> {
  const supabase = reader();
  if (!supabase) return null;
  const code = fastCode.trim();
  let { data, error } = await supabase
    .from("mapsites")
    .select(
      "id, fast_code, property_title, property_address, mls_url, broker_url, website, pin_photo_url, pin_caption, main_pin_presentation, agent_name, email, account_type",
    )
    .ilike("fast_code", code)
    .maybeSingle();
  if (error && isMissingPinPresentationColumn(error.message)) {
    ({ data, error } = await supabase
      .from("mapsites")
      .select(
        "id, fast_code, property_title, property_address, mls_url, broker_url, website, pin_photo_url, pin_caption, agent_name, email, account_type",
      )
      .ilike("fast_code", code)
      .maybeSingle());
  }
  if (error || !data) return null;
  return data as unknown as MapsitePresentationRow;
}

async function loadExtraPinRow(
  mapsiteId: string,
  pinId: string,
): Promise<ExtraPinPresentationRow | null> {
  const supabase = reader();
  if (!supabase) return null;
  let { data, error } = await supabase
    .from("mapsite_additional_pins")
    .select("id, mapsite_id, label, listing_url, photo_url, caption, presentation, assigned_fast_code")
    .eq("id", pinId)
    .eq("mapsite_id", mapsiteId)
    .maybeSingle();
  if (error && isMissingPinPresentationColumn(error.message)) {
    ({ data, error } = await supabase
      .from("mapsite_additional_pins")
      .select("id, mapsite_id, label, listing_url, photo_url, caption, assigned_fast_code")
      .eq("id", pinId)
      .eq("mapsite_id", mapsiteId)
      .maybeSingle());
  }
  if (error || !data) {
    let fallback = await supabase
      .from("mapsite_additional_pins")
      .select("id, mapsite_id, label, listing_url, photo_url, caption, presentation, assigned_fast_code")
      .eq("id", pinId)
      .maybeSingle();
    if (fallback.error || !fallback.data) return null;
    return fallback.data as unknown as ExtraPinPresentationRow;
  }
  return data as unknown as ExtraPinPresentationRow;
}

async function loadInquiryContact(fastCode: string): Promise<{
  fastCode: string;
  agentName: string | null;
  agentEmail: string | null;
  accountType: string | null;
}> {
  const row = await loadMapsiteRow(fastCode);
  return {
    fastCode: (row?.fast_code || fastCode).trim(),
    agentName: row?.agent_name?.trim() || null,
    agentEmail: row?.email?.trim() || null,
    accountType: row?.account_type ?? null,
  };
}

export async function loadPinPresentation(
  fastCode: string,
  pinId: string,
): Promise<LoadedPinPresentation | null> {
  const mapsite = await loadMapsiteRow(fastCode);
  if (!mapsite) {
    const platform = await getMapSitePlatformByFastCode(fastCode);
    if (!platform) return null;
    const requested = pinId.trim();
    const isMain = !requested || requested === platform.id || requested.toLowerCase() === "main";
    if (!isMain) return null;
    return {
      mapsiteId: platform.id,
      fastCode: (platform.fast_code || fastCode).trim(),
      pinId: platform.id,
      isMainPin: true,
      title: platform.property_title?.trim() || platform.property_address?.trim() || fastCode.toUpperCase(),
      address: platform.property_address?.trim() || "",
      caption: platform.pin_caption?.trim() || null,
      photoUrl: platform.pin_photo_url?.trim() || null,
      agentName: platform.agent_name?.trim() || null,
      agentEmail: null,
      inquiryFastCode: (platform.fast_code || fastCode).trim(),
      presentation: pinPresentationRecord({
        listingUrl: platform.mls_url,
        brokerUrl: platform.broker_url,
        presentation: platform.main_pin_presentation,
      }),
    };
  }
  const code = (mapsite.fast_code || fastCode).trim();
  const requested = pinId.trim();
  const isMain = !requested || requested === mapsite.id || requested.toLowerCase() === "main";

  if (isMain) {
    const listingUrl = resolvePinListingUrl(mapsite.mls_url, mapsite.broker_url ?? mapsite.website ?? null);
    const inquiryFastCode = pinInquiryOwnerFastCode({
      pinOwnerFastCode: code,
      pinOwnerAccountType: mapsite.account_type,
    });
    const inquiry = inquiryFastCode === code.toLowerCase()
      ? { agentName: mapsite.agent_name?.trim() || null, agentEmail: mapsite.email?.trim() || null, fastCode: code }
      : await loadInquiryContact(inquiryFastCode);
    return {
      mapsiteId: mapsite.id,
      fastCode: code,
      pinId: mapsite.id,
      isMainPin: true,
      title: mapsite.property_title?.trim() || mapsite.property_address?.trim() || code.toUpperCase(),
      address: mapsite.property_address?.trim() || "",
      caption: mapsite.pin_caption?.trim() || null,
      photoUrl: mapsite.pin_photo_url?.trim() || null,
      agentName: inquiry.agentName,
      agentEmail: inquiry.agentEmail,
      inquiryFastCode: inquiry.fastCode,
      presentation: pinPresentationRecord({
        listingUrl,
        presentation: mapsite.main_pin_presentation,
      }),
    };
  }

  const pin = await loadExtraPinRow(mapsite.id, requested);
  if (!pin) return null;
  const assigned = pin.assigned_fast_code?.trim().toLowerCase() || "";
  if (pin.mapsite_id !== mapsite.id && assigned !== code.toLowerCase()) return null;
  const ownerMapsite = pin.mapsite_id === mapsite.id ? mapsite : await loadMapsiteById(pin.mapsite_id);
  const ownerCode = (ownerMapsite?.fast_code || code).trim();
  const inquiryFastCode = pinInquiryOwnerFastCode({
    pinOwnerFastCode: ownerCode,
    pinOwnerAccountType: ownerMapsite?.account_type,
    assignedFastCode: pin.assigned_fast_code,
  });
  const inquiry = await loadInquiryContact(inquiryFastCode);
  return {
    mapsiteId: mapsite.id,
    fastCode: code,
    pinId: pin.id,
    isMainPin: false,
    title: pin.label?.trim() || mapsite.property_title?.trim() || code.toUpperCase(),
    address: pin.label?.trim() || "",
    caption: pin.caption?.trim() || null,
    photoUrl: pin.photo_url?.trim() || null,
    agentName: inquiry.agentName,
    agentEmail: inquiry.agentEmail,
    inquiryFastCode: inquiry.fastCode,
    presentation: pinPresentationRecord({
      listingUrl: pin.listing_url ?? null,
      presentation: pin.presentation,
    }),
  };
}

async function loadMapsiteById(mapsiteId: string): Promise<MapsitePresentationRow | null> {
  const supabase = reader();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("mapsites")
    .select(
      "id, fast_code, property_title, property_address, mls_url, broker_url, website, pin_photo_url, pin_caption, main_pin_presentation, agent_name, email, account_type",
    )
    .eq("id", mapsiteId)
    .maybeSingle();
  if (error || !data) return null;
  return data as unknown as MapsitePresentationRow;
}

export async function loadMainPinPresentationFields(
  mapsiteId: string,
): Promise<PinPresentationFields> {
  const supabase = reader();
  if (!supabase) return parsePinPresentation(null);
  const { data, error } = await supabase
    .from("mapsites")
    .select("main_pin_presentation")
    .eq("id", mapsiteId)
    .maybeSingle();
  if (error || !data) return parsePinPresentation(null);
  return parsePinPresentation((data as { main_pin_presentation?: unknown }).main_pin_presentation);
}

export async function savePinPresentationRecord(input: {
  mapsiteId: string;
  pinId?: string | null;
  listingUrl: string | null;
  presentation: PinPresentationFields;
}): Promise<{ listingUrl: string | null; presentation: PinPresentationFields } | { error: string }> {
  if (!isSupabaseAdminConfigured()) return { error: "Saving is not available right now." };
  const supabase = getSupabaseAdmin();
  const pinId = input.pinId?.trim() || "";
  const payload = serializePinPresentation(input.presentation);
  const fields = parsePinPresentation(payload);

  if (pinId && pinId !== input.mapsiteId) {
    const patch: Record<string, unknown> = {
      listing_url: input.listingUrl,
      presentation: payload,
      updated_at: new Date().toISOString(),
    };
    let { data, error } = await supabase
      .from("mapsite_additional_pins")
      .update(patch)
      .eq("id", pinId)
      .eq("mapsite_id", input.mapsiteId)
      .select("listing_url, presentation")
      .maybeSingle();
    if (error && isMissingPinPresentationColumn(error.message)) {
      ({ data, error } = await supabase
        .from("mapsite_additional_pins")
        .update({ listing_url: input.listingUrl, updated_at: new Date().toISOString() })
        .eq("id", pinId)
        .eq("mapsite_id", input.mapsiteId)
        .select("listing_url")
        .maybeSingle());
      if (error || !data) return { error: "Could not save the Presentation Page for this PIN." };
      return {
        listingUrl: (data as { listing_url?: string | null }).listing_url ?? null,
        presentation: parsePinPresentation(null),
      };
    }
    if (error || !data) return { error: "Could not save the Presentation Page for this PIN." };
    return {
      listingUrl: (data as { listing_url?: string | null }).listing_url ?? null,
      presentation: parsePinPresentation((data as { presentation?: unknown }).presentation),
    };
  }

  const mapsitePatch: Record<string, unknown> = {
    mls_url: input.listingUrl,
    main_pin_presentation: payload,
    updated_at: new Date().toISOString(),
  };
  if (!input.listingUrl) mapsitePatch.broker_url = null;

  let { data, error } = await supabase
    .from("mapsites")
    .update(mapsitePatch)
    .eq("id", input.mapsiteId)
    .select("mls_url, broker_url, main_pin_presentation")
    .maybeSingle();
  if (error && isMissingPinPresentationColumn(error.message)) {
    const fallback: Record<string, unknown> = {
      mls_url: input.listingUrl,
      updated_at: new Date().toISOString(),
    };
    if (!input.listingUrl) fallback.broker_url = null;
    ({ data, error } = await supabase
      .from("mapsites")
      .update(fallback)
      .eq("id", input.mapsiteId)
      .select("mls_url, broker_url")
      .maybeSingle());
    if (error || !data) return { error: "Could not save the Presentation Page for this PIN." };
    const row = data as { mls_url?: string | null; broker_url?: string | null };
    return {
      listingUrl: resolvePinListingUrl(row.mls_url, row.broker_url),
      presentation: parsePinPresentation(null),
    };
  }
  if (error || !data) return { error: "Could not save the Presentation Page for this PIN." };
  const row = data as {
    mls_url?: string | null;
    broker_url?: string | null;
    main_pin_presentation?: unknown;
  };
  return {
    listingUrl: resolvePinListingUrl(row.mls_url, row.broker_url),
    presentation: parsePinPresentation(row.main_pin_presentation) ?? fields,
  };
}

export { emptyPinPresentationRecord };
