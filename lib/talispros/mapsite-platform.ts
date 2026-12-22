import { cache } from "react";
import { getSupabaseAdmin, isSupabaseAdminConfigured } from "@/lib/supabaseAdmin";
import { getSupabaseReadClient } from "@/lib/supabaseClient";
import type { MapSiteSavedPinStyle } from "@/lib/mapsite-pin-style";
import { getMapSiteTalisMapPinStyle } from "@/lib/talismaps/map-service";
import { HOME_PIN_DEFAULT_MAP_ZOOM, clampMapZoom } from "@/lib/home-pin-coordinates";
import {
  isMissingPinPhotoCaptionColumn,
  normalizePinAddress,
  normalizePinCaption,
  normalizePinPhotoUrl,
} from "@/lib/talispros/mapsite-pin-details";
import { isMissingPinPresentationColumn } from "@/lib/talispros/mapsite-pin-presentation";
import {
  DEMO_MAPSITE_FAST_CODE,
  DEMO_MAPSITE_ID,
  toDbStatus,
  toPlatformStatus,
  type MapSitePlatformStatus,
  assertTransition,
} from "@/lib/talispros/mapsite-state";

export type MapSitePlatformRecord = {
  id: string;
  fast_code: string | null;
  status: MapSitePlatformStatus;
  lat: number;
  lng: number;
  map_zoom: number;
  property_title: string;
  property_address: string | null;
  property_description: string | null;
  cover_image: string | null;
  /** Brokerage / agency mark for paid Mapsite chrome. */
  logo_url: string | null;
  /** Brokerage / agency name from the Build Request company. */
  agency_name: string | null;
  /** Agent / owner portrait from Mapsite or Build Request assets. */
  profile_image_url: string | null;
  /** Agent / owner name from Mapsite or Build Request. */
  agent_name: string | null;
  /** Owner first name from the Mapsite row, when that column is filled. */
  owner_first_name?: string | null;
  gallery_images: string[];
  mls_url: string | null;
  broker_url: string | null;
  teb_url: string | null;
  ttv_url: string | null;
  assigned_marketing_manager: string | null;
  is_demonstration: boolean;
  created_at: string | null;
  updated_at: string | null;
  /** From the linked Build Request when Mapsite row is still on demo coordinates. */
  pin_icon?: string | null;
  pin_color?: string | null;
  pin_border?: string | null;
  pin_white_center?: boolean;
  pin_animated?: boolean;
  pin_category_badge?: string | null;
  /** Standalone photo uploaded for the main PIN popup (never pulled from eBooks). */
  pin_photo_url?: string | null;
  /** Short caption displayed on the main PIN popup when set. */
  pin_caption?: string | null;
  /** Optional Presentation Page fields for the main PIN. */
  main_pin_presentation?: unknown;
  /** Server-resolved viewer link when the FAST Code has exactly one own eBook. */
  teb_own_book_href?: string | null;
  /** Prepared prospect Mapsite: URL 1 opens the brokerage website (broker_url). */
  url1_opens_broker_url?: boolean;
  /**
   * Global Admin dashboard view. Missing means on, including before migration
   * 126 is applied.
   */
  dashboard_view_enabled?: boolean;
};

export type MapSiteBuildRequestLocation = {
  latitude?: number;
  longitude?: number;
  propertyAddress: string | null;
  propertyTitle: string | null;
  propertyDescription: string | null;
  coverImage: string | null;
  galleryImages: string[];
  company: string | null;
  agentImage: string | null;
  agentName: string | null;
  pinIcon: string | null;
  pinColor: string | null;
  pinWhiteCenter: boolean;
  pinBorder?: string | null;
  pinAnimated?: boolean;
  pinCategoryBadge?: string | null;
  mlsUrl?: string | null;
  brokerUrl?: string | null;
};

export const DEMO_MAPSITE_COORDINATES = {
  lat: 46.088287,
  lng: -59.882749,
} as const;

export const DEMO_MAPSITE_ADDRESS =
  "Lot 8, South Head Road, Homeville, Nova Scotia, Canada.";

type MapSiteRow = {
  id: string;
  fast_code: string;
  status: string;
  latitude: number | null;
  longitude: number | null;
  map_zoom?: number | null;
  property_title: string | null;
  property_address?: string | null;
  property_description?: string | null;
  cover_image?: string | null;
  header_image_url?: string | null;
  logo_url?: string | null;
  profile_image_url?: string | null;
  agent_name?: string | null;
  owner_first_name?: string | null;
  owner_last_name?: string | null;
  gallery_images?: string[] | null;
  mls_url?: string | null;
  broker_url?: string | null;
  website?: string | null;
  teb_url?: string | null;
  ttv_url?: string | null;
  assigned_marketing_manager?: string | null;
  is_demonstration?: boolean | null;
  pin_photo_url?: string | null;
  pin_caption?: string | null;
  main_pin_presentation?: unknown;
  created_at: string | null;
  updated_at?: string | null;
};

import {
  getMapSiteListingHeroImage,
  getMapSiteListingPhotoCount,
  MAPSITE_DEMO_GALLERY,
  MAPSITE_DEMO_LISTING_IMAGE,
  MAPSITE_LISTING_IMAGE_CLASS,
  shouldReplaceDemoListingMedia,
} from "@/lib/talispros/mapsite-listing-media";
import { resolvePinStyleExtras, decodeListingLinksFromNotes, normalizeListingHref } from "@/lib/build-request-pin-style-notes";
import { firstNonPersonalMapsiteLabel } from "@/lib/mapsite-pin-label";
import { isIssuedFastCode } from "@/lib/talispros/fast-code-shape";

const DEMO_DESCRIPTION =
  "It's a million dollar neighbourhood. A driveway and building site were prepared some years ago. May come with a Tiny Home guest house to stay in, while you build your dream home.";

const DEMO_SIDEBAR_BLURB =
  "Register with Tsplits™ to have Aisha manage your exposure globally...!";

export const MAPSITE_GENERIC_PARTNER_WRITEUP =
  "Upon registration your Mapsite will be able to promote 100 PINs generating 1,000 views, monthly. No referral fees - ever";

export const MAPSITE_DEMO_EBOOK_PARTNER_WRITEUP =
  "Upon registration your Mapsite will be able to promote up to 100 PINs generating up to 1,000 views, combined. A small insertion fee applies while the PIN is being promoted, but NO REFERRAL FEES, EVER…!";

export function mapsiteMarketPartnerWriteup(isDemoEbook: boolean): string {
  return isDemoEbook
    ? MAPSITE_DEMO_EBOOK_PARTNER_WRITEUP
    : MAPSITE_GENERIC_PARTNER_WRITEUP;
}

export function createFallbackDemoMapSite(
  overrides: Partial<MapSitePlatformRecord> = {}
): MapSitePlatformRecord {
  return {
    id: DEMO_MAPSITE_ID,
    fast_code: null,
    status: "UNCLAIMED",
    lat: 46.088287,
    lng: -59.882749,
    map_zoom: HOME_PIN_DEFAULT_MAP_ZOOM,
    property_title: "Lot + optional Tiny Home",
    property_address: DEMO_MAPSITE_ADDRESS,
    property_description: DEMO_DESCRIPTION,
    cover_image: MAPSITE_DEMO_LISTING_IMAGE,
    logo_url: null,
    agency_name: null,
    profile_image_url: null,
    agent_name: null,
    gallery_images: [...MAPSITE_DEMO_GALLERY],
    mls_url: null,
    broker_url: null,
    teb_url: null,
    ttv_url: null,
    assigned_marketing_manager: null,
    is_demonstration: true,
    created_at: null,
    updated_at: null,
    ...overrides,
  };
}

export const MAPSITE_DEMO_SIDEBAR_BLURB = DEMO_SIDEBAR_BLURB;

function mapRow(row: MapSiteRow): MapSitePlatformRecord {
  let gallery =
    Array.isArray(row.gallery_images) && row.gallery_images.length > 0
      ? row.gallery_images
      : [...MAPSITE_DEMO_GALLERY];

  let cover =
    row.cover_image ||
    row.header_image_url ||
    gallery[0] ||
    MAPSITE_DEMO_LISTING_IMAGE;

  // Unclaimed demo (or stock demo media) → current Glasshouse™ product gallery.
  if (
    Boolean(row.is_demonstration) &&
    shouldReplaceDemoListingMedia(cover, gallery)
  ) {
    gallery = [...MAPSITE_DEMO_GALLERY];
    cover = MAPSITE_DEMO_LISTING_IMAGE;
  }

  const fastCodeRaw =
    row.fast_code && row.fast_code.toUpperCase() !== "DEMO"
      ? row.fast_code
      : toPlatformStatus(row.status) === "UNCLAIMED"
        ? null
        : row.fast_code || null;
  const issued = isIssuedFastCode(fastCodeRaw);
  // Issued claimed Mapsites must keep their own pin/address — never inherit
  // the platform demo lot fallback (or a local/default location).
  return {
    id: row.id,
    fast_code: fastCodeRaw,
    status: toPlatformStatus(row.status),
    // Always prefer stored demo/claimed pin coords; fallback is platform seed only.
    lat: row.latitude ?? 46.088287,
    lng: row.longitude ?? -59.882749,
    map_zoom:
      row.map_zoom != null && Number.isFinite(row.map_zoom)
        ? clampMapZoom(row.map_zoom)
        : HOME_PIN_DEFAULT_MAP_ZOOM,
    property_title:
      row.property_title ||
      (issued ? row.property_address || "Your Mapsite" : "Lot + optional Tiny Home"),
    property_address:
      row.property_address || (issued ? null : DEMO_MAPSITE_ADDRESS),
    property_description:
      row.property_description || (issued ? null : DEMO_DESCRIPTION),
    cover_image: cover,
    logo_url: row.logo_url?.trim() || null,
    agency_name: null,
    profile_image_url: row.profile_image_url?.trim() || null,
    agent_name:
      row.agent_name?.trim() ||
      [row.owner_first_name, row.owner_last_name]
        .map((part) => part?.trim() || "")
        .filter(Boolean)
        .join(" ") ||
      null,
    owner_first_name: row.owner_first_name?.trim() || null,
    gallery_images: gallery,
    mls_url: row.mls_url ?? null,
    broker_url: row.broker_url ?? row.website ?? null,
    teb_url: row.teb_url ?? null,
    ttv_url: row.ttv_url ?? null,
    assigned_marketing_manager: row.assigned_marketing_manager ?? null,
    is_demonstration: Boolean(row.is_demonstration),
    pin_photo_url: row.pin_photo_url?.trim() || null,
    pin_caption: row.pin_caption?.trim() || null,
    main_pin_presentation: row.main_pin_presentation ?? null,
    created_at: row.created_at,
    updated_at: row.updated_at ?? null,
  };
}

const BUILD_REQUEST_SUBMISSION_COLUMNS =
  "id, latitude, longitude, street_address, reverse_geocoded_address, address, property_title, company, first_name, last_name, future_pin_label, future_pin_icon, future_pin_color, future_pin_border, future_pin_white_center, future_pin_animated, future_pin_category_badge, notes, pin_writeup, description, gallery_images";

type BuildRequestSubmissionRow = {
  id: string;
  latitude: number | null;
  longitude: number | null;
  street_address: string | null;
  reverse_geocoded_address: string | null;
  address: string | null;
  property_title: string | null;
  company: string | null;
  first_name: string | null;
  last_name: string | null;
  future_pin_label: string | null;
  future_pin_icon: string | null;
  future_pin_color: string | null;
  future_pin_border: string | null;
  future_pin_white_center: boolean | null;
  future_pin_animated: boolean | null;
  future_pin_category_badge: string | null;
  notes: string | null;
  pin_writeup: string | null;
  description: string | null;
  gallery_images: string[] | null;
};

type BuildRequestAssetRow = {
  profile_image: string | null;
  pin_image: string | null;
};

async function getBuildRequestAssets(
  requestId: string
): Promise<BuildRequestAssetRow | null> {
  if (!isSupabaseAdminConfigured()) return null;

  const supabase = getSupabaseAdmin();
  const { data } = await supabase
    .from("mapsite_assets")
    .select("profile_image, pin_image")
    .eq("request_id", requestId)
    .maybeSingle();

  return (data as BuildRequestAssetRow | null) ?? null;
}

function mapBuildRequestSubmissionRow(
  row: BuildRequestSubmissionRow,
  assets: BuildRequestAssetRow | null
): MapSiteBuildRequestLocation | null {
  const hasLocation =
    row.latitude != null &&
    row.longitude != null &&
    Number.isFinite(row.latitude) &&
    Number.isFinite(row.longitude);

  const gallery = Array.isArray(row.gallery_images)
    ? row.gallery_images.filter((url): url is string => Boolean(url?.trim()))
    : [];

  const coverImage =
    assets?.profile_image?.trim() ||
    assets?.pin_image?.trim() ||
    gallery[0]?.trim() ||
    null;

  const propertyDescription =
    row.pin_writeup?.trim() || row.description?.trim() || null;

  if (!hasLocation && !coverImage && !propertyDescription) {
    return null;
  }

  const propertyAddress =
    row.street_address?.trim() ||
    row.reverse_geocoded_address?.trim() ||
    row.address?.trim() ||
    null;

  const extras = resolvePinStyleExtras(row);
  const listing = decodeListingLinksFromNotes(row.notes);

  return {
    latitude: hasLocation ? row.latitude! : undefined,
    longitude: hasLocation ? row.longitude! : undefined,
    propertyAddress,
    propertyTitle: firstNonPersonalMapsiteLabel([
      row.property_title,
      row.future_pin_label,
      propertyAddress,
    ]),
    propertyDescription,
    coverImage,
    galleryImages: gallery.length > 0 ? gallery : coverImage ? [coverImage] : [],
    company: row.company?.trim() || null,
    agentImage: assets?.profile_image?.trim() || null,
    agentName:
      [row.first_name, row.last_name]
        .map((part) => part?.trim() || "")
        .filter(Boolean)
        .join(" ") || null,
    pinIcon: row.future_pin_icon?.trim() || null,
    pinColor: row.future_pin_color?.trim() || null,
    pinBorder: row.future_pin_border?.trim() || null,
    pinWhiteCenter: extras.whiteCenter,
    pinAnimated: extras.animated,
    pinCategoryBadge: extras.categoryBadge,
    mlsUrl: listing.mlsUrl,
    brokerUrl: listing.brokerUrl,
  };
}

/** @deprecated Use mapBuildRequestSubmissionRow */
function mapBuildRequestLocationRow(
  row: BuildRequestSubmissionRow,
  assets: BuildRequestAssetRow | null = null
): MapSiteBuildRequestLocation | null {
  return mapBuildRequestSubmissionRow(row, assets);
}

export function applyBuildRequestLocationToMapSite(
  mapsite: MapSitePlatformRecord,
  submission: MapSiteBuildRequestLocation
): MapSitePlatformRecord {
  const hasLocation =
    submission.latitude != null &&
    submission.longitude != null &&
    Number.isFinite(submission.latitude) &&
    Number.isFinite(submission.longitude);

  const gallery =
    submission.galleryImages.length > 0
      ? submission.galleryImages
      : submission.coverImage
        ? [submission.coverImage]
        : mapsite.gallery_images;

  return {
    ...mapsite,
    lat: hasLocation ? submission.latitude! : mapsite.lat,
    lng: hasLocation ? submission.longitude! : mapsite.lng,
    property_address: submission.propertyAddress || mapsite.property_address,
    property_title:
      firstNonPersonalMapsiteLabel([
        submission.propertyTitle,
        mapsite.property_title,
        submission.propertyAddress,
        mapsite.property_address,
      ]) || mapsite.property_title,
    property_description:
      submission.propertyDescription || mapsite.property_description,
    cover_image: submission.coverImage || mapsite.cover_image,
    gallery_images: gallery,
    agency_name: submission.company || mapsite.agency_name,
    profile_image_url: submission.agentImage || mapsite.profile_image_url,
    agent_name: submission.agentName || mapsite.agent_name,
    pin_icon: submission.pinIcon ?? mapsite.pin_icon,
    pin_color: submission.pinColor ?? mapsite.pin_color,
    pin_border: submission.pinBorder ?? mapsite.pin_border ?? null,
    pin_white_center: submission.pinWhiteCenter ?? mapsite.pin_white_center,
    pin_animated:
      submission.pinAnimated ?? Boolean(mapsite.pin_animated),
    pin_category_badge:
      submission.pinCategoryBadge ?? mapsite.pin_category_badge ?? null,
    mls_url: submission.mlsUrl ?? mapsite.mls_url,
    broker_url: submission.brokerUrl ?? mapsite.broker_url,
  };
}

export function applySavedPinStyleToMapSite(
  mapsite: MapSitePlatformRecord,
  style: MapSiteSavedPinStyle | null | undefined,
): MapSitePlatformRecord {
  if (!style) return mapsite;
  const pinColor = style.pinColor?.trim() || null;
  const pinIcon = style.pinIcon?.trim() || null;
  const pinBorder = style.pinBorder?.trim() || null;
  const pinCategoryBadge = style.pinCategoryBadge?.trim() || null;
  if (
    !pinColor &&
    !pinIcon &&
    !pinBorder &&
    style.pinWhiteCenter == null &&
    style.pinAnimated == null &&
    !pinCategoryBadge
  ) {
    return mapsite;
  }
  return {
    ...mapsite,
    pin_icon: pinIcon || mapsite.pin_icon,
    pin_color: pinColor || mapsite.pin_color,
    pin_border: pinBorder || mapsite.pin_border,
    pin_white_center: style.pinWhiteCenter ?? mapsite.pin_white_center,
    pin_animated:
      style.pinAnimated == null
        ? Boolean(mapsite.pin_animated)
        : Boolean(style.pinAnimated),
    pin_category_badge: pinCategoryBadge || mapsite.pin_category_badge,
  };
}

async function mapSubmissionQueryResult(
  row: BuildRequestSubmissionRow | null
): Promise<MapSiteBuildRequestLocation | null> {
  if (!row) return null;
  const assets = await getBuildRequestAssets(row.id);
  return mapBuildRequestSubmissionRow(row, assets);
}

export async function getMapSiteLocationFromBuildRequest(options: {
  mapsiteId?: string | null;
  requestId?: string | null;
  fastCode?: string | null;
}): Promise<MapSiteBuildRequestLocation | null> {
  if (!isSupabaseAdminConfigured()) return null;

  const supabase = getSupabaseAdmin();
  const requestId = options.requestId?.trim() || null;
  const mapsiteId = options.mapsiteId?.trim() || null;
  const fastCode = options.fastCode?.trim() || null;

  const [byRequest, byMapsite, byCode] = await Promise.all([
    requestId
      ? supabase
          .from("build_requests")
          .select(BUILD_REQUEST_SUBMISSION_COLUMNS)
          .eq("id", requestId)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    mapsiteId
      ? supabase
          .from("build_requests")
          .select(BUILD_REQUEST_SUBMISSION_COLUMNS)
          .eq("linked_mapsite_id", mapsiteId)
          .order("submitted_at", { ascending: false })
          .limit(1)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    fastCode
      ? supabase
          .from("build_requests")
          .select(BUILD_REQUEST_SUBMISSION_COLUMNS)
          .ilike("requested_fast_code", fastCode)
          .order("submitted_at", { ascending: false })
          .limit(1)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  for (const data of [byRequest.data, byMapsite.data, byCode.data]) {
    const mapped = await mapSubmissionQueryResult(
      data as BuildRequestSubmissionRow | null
    );
    if (mapped) return mapped;
  }

  return null;
}

/**
 * Unlink & move the main PIN (Ralf, Nov 27 item #7). The Mapsite pin is
 * normally locked to the geocoded build-request location, which wins over
 * mapsites.latitude on every load. Write the owner's dropped spot to both
 * existing coordinate columns so the move sticks. Address text is unchanged.
 */
export async function moveMapSiteMainPinLocation(input: {
  mapsiteId: string;
  fastCode: string;
  latitude: number;
  longitude: number;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const updated = await updateMapSiteResources(input.mapsiteId, {
    latitude: input.latitude,
    longitude: input.longitude,
  });
  if (!updated.ok) return { ok: false, error: updated.error };
  const supabase = getSupabaseAdmin();
  const coords = { latitude: input.latitude, longitude: input.longitude };
  const [byMapsite, byCode] = await Promise.all([
    supabase.from("build_requests").update(coords).eq("linked_mapsite_id", input.mapsiteId),
    input.fastCode.trim()
      ? supabase
          .from("build_requests")
          .update(coords)
          .ilike("requested_fast_code", input.fastCode.trim())
      : Promise.resolve({ error: null }),
  ]);
  if (byMapsite.error || byCode.error) {
    return { ok: false, error: "The PIN moved, but its saved location could not be updated." };
  }
  return { ok: true };
}

/**
 * Owner updates the main PIN's full address, standalone photo, and/or short caption.
 * Updates both mapsites and linked build_requests.address/street_address so
 * mergeMapSiteWithSubmittedLocation reflects the edited address immediately.
 */
export async function updateMapSiteMainPinDetails(input: {
  mapsiteId: string;
  fastCode: string;
  propertyAddress?: string | null;
  pinPhotoUrl?: string | null;
  pinCaption?: string | null;
}): Promise<
  | {
      ok: true;
      propertyAddress?: string | null;
      pinPhotoUrl?: string | null;
      pinCaption?: string | null;
    }
  | { ok: false; error: string }
> {
  if (!isSupabaseAdminConfigured()) {
    return { ok: false, error: "Supabase is not configured." };
  }
  const supabase = getSupabaseAdmin();
  const patch: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };

  let nextAddress: string | null | undefined;
  if (input.propertyAddress !== undefined) {
    const cleaned = normalizePinAddress(input.propertyAddress);
    if (!cleaned) {
      return { ok: false, error: "Enter an address for the main PIN." };
    }
    nextAddress = cleaned;
    patch.property_address = cleaned;
  }

  let nextPhoto: string | null | undefined;
  if (input.pinPhotoUrl !== undefined) {
    nextPhoto = normalizePinPhotoUrl(input.pinPhotoUrl);
    patch.pin_photo_url = nextPhoto;
  }

  let nextCaption: string | null | undefined;
  if (input.pinCaption !== undefined) {
    nextCaption = normalizePinCaption(input.pinCaption);
    patch.pin_caption = nextCaption;
  }

  let { error } = await supabase
    .from("mapsites")
    .update(patch)
    .eq("id", input.mapsiteId);

  if (
    error &&
    isMissingPinPhotoCaptionColumn(error.message) &&
    !nextPhoto &&
    !nextCaption
  ) {
    const rest = { ...patch };
    delete rest.pin_photo_url;
    delete rest.pin_caption;
    ({ error } = await supabase.from("mapsites").update(rest).eq("id", input.mapsiteId));
  }

  if (error) {
    if (isMissingPinPhotoCaptionColumn(error.message)) {
      return {
        ok: false,
        error:
          "PIN photo and caption storage is not ready yet. Apply supabase/migrations/135_mapsite_pin_photo_caption.sql.",
      };
    }
    return { ok: false, error: error.message || "Could not update main PIN details." };
  }

  if (nextAddress) {
    const addrPatch = {
      street_address: nextAddress,
      address: nextAddress,
    };
    const [byMapsite, byCode] = await Promise.all([
      supabase.from("build_requests").update(addrPatch).eq("linked_mapsite_id", input.mapsiteId),
      input.fastCode.trim()
        ? supabase
            .from("build_requests")
            .update(addrPatch)
            .ilike("requested_fast_code", input.fastCode.trim())
        : Promise.resolve({ error: null }),
    ]);
    if (byMapsite.error || byCode.error) {
      console.warn("[mapsite-platform] build_requests address sync failed:", byMapsite.error || byCode.error);
    }
  }

  return {
    ok: true,
    propertyAddress: nextAddress,
    pinPhotoUrl: nextPhoto,
    pinCaption: nextCaption,
  };
}

export async function mergeMapSiteWithSubmittedLocation(
  mapsite: MapSitePlatformRecord,
  options: {
    requestId?: string | null;
    fastCode?: string | null;
  } = {}
): Promise<MapSitePlatformRecord> {
  const fastCode = options.fastCode || mapsite.fast_code;
  const [location, talisStyle] = await Promise.all([
    getMapSiteLocationFromBuildRequest({
      mapsiteId: mapsite.id,
      requestId: options.requestId,
      fastCode,
    }),
    isSupabaseAdminConfigured()
      ? getMapSiteTalisMapPinStyle({
          mapsiteId: mapsite.id,
          fastCode,
        })
      : Promise.resolve(null),
  ]);

  const merged = location
    ? applyBuildRequestLocationToMapSite(mapsite, location)
    : mapsite;

  if (!isSupabaseAdminConfigured()) return merged;
  return applySavedPinStyleToMapSite(merged, talisStyle);
}

const SELECT_COLUMNS =
  "id, fast_code, status, latitude, longitude, map_zoom, property_title, property_address, property_description, cover_image, header_image_url, logo_url, profile_image_url, agent_name, owner_first_name, owner_last_name, gallery_images, mls_url, broker_url, website, teb_url, ttv_url, assigned_marketing_manager, is_demonstration, created_at, updated_at";
const SELECT_COLUMNS_WITH_PIN_MEDIA = `${SELECT_COLUMNS}, pin_photo_url, pin_caption`;
const SELECT_COLUMNS_WITH_PIN_PRESENTATION = `${SELECT_COLUMNS_WITH_PIN_MEDIA}, main_pin_presentation`;

export async function getDemonstrationMapSite(): Promise<MapSitePlatformRecord> {
  if (!isSupabaseAdminConfigured()) {
    return createFallbackDemoMapSite();
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data: byId } = await supabase
      .from("mapsites")
      .select(SELECT_COLUMNS)
      .eq("id", DEMO_MAPSITE_ID)
      .maybeSingle();

    if (byId) return mapRow(byId as MapSiteRow);

    const { data: byCode } = await supabase
      .from("mapsites")
      .select(SELECT_COLUMNS)
      .eq("fast_code", DEMO_MAPSITE_FAST_CODE)
      .maybeSingle();

    if (byCode) return mapRow(byCode as MapSiteRow);

    return createFallbackDemoMapSite();
  } catch (error) {
    console.warn("[mapsite-platform] Falling back to demo Mapsite:", error);
    return createFallbackDemoMapSite();
  }
}

export const getMapSitePlatformById = cache(async function getMapSitePlatformById(
  mapsiteId: string
): Promise<MapSitePlatformRecord | null> {
  if (!isSupabaseAdminConfigured()) {
    if (mapsiteId === DEMO_MAPSITE_ID) return createFallbackDemoMapSite();
    return null;
  }

  try {
    const supabase = getSupabaseAdmin();
    let { data, error } = await supabase
      .from("mapsites")
      .select(SELECT_COLUMNS_WITH_PIN_PRESENTATION)
      .eq("id", mapsiteId)
      .maybeSingle();
    if (error && isMissingPinPresentationColumn(error.message)) {
      ({ data, error } = await supabase
        .from("mapsites")
        .select(SELECT_COLUMNS_WITH_PIN_MEDIA)
        .eq("id", mapsiteId)
        .maybeSingle());
    }
    if (error && isMissingPinPhotoCaptionColumn(error.message)) {
      ({ data, error } = await supabase
        .from("mapsites")
        .select(SELECT_COLUMNS)
        .eq("id", mapsiteId)
        .maybeSingle());
    }

    if (error || !data) return null;
    return mapRow(data as unknown as MapSiteRow);
  } catch (error) {
    console.warn("[mapsite-platform] Could not load Mapsite by id:", error);
    return null;
  }
});

export async function transitionMapSiteStatus(
  mapsiteId: string,
  next: MapSitePlatformStatus
): Promise<{ ok: true; mapsite: MapSitePlatformRecord } | { ok: false; error: string }> {
  if (!isSupabaseAdminConfigured()) {
    return { ok: false, error: "Database is not configured." };
  }

  const current = await getMapSitePlatformById(mapsiteId);
  if (!current) return { ok: false, error: "Mapsite not found." };

  try {
    assertTransition(current.status, next);
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Invalid transition",
    };
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("mapsites")
    .update({
      status: toDbStatus(next),
      updated_at: new Date().toISOString(),
    })
    .eq("id", mapsiteId)
    .select(SELECT_COLUMNS)
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message || "Failed to update Mapsite status." };
  }

  return { ok: true, mapsite: mapRow(data as MapSiteRow) };
}

export type MapSiteResourceUpdates = {
  fast_code?: string | null;
  cover_image?: string | null;
  mls_url?: string | null;
  broker_url?: string | null;
  teb_url?: string | null;
  ttv_url?: string | null;
  property_title?: string | null;
  assigned_marketing_manager?: string | null;
  latitude?: number | null;
  longitude?: number | null;
};

export async function updateMapSiteResources(
  mapsiteId: string,
  updates: MapSiteResourceUpdates
): Promise<{ ok: true; mapsite: MapSitePlatformRecord } | { ok: false; error: string }> {
  if (!isSupabaseAdminConfigured()) {
    return { ok: false, error: "Database is not configured." };
  }

  const patch: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };

  if (updates.fast_code !== undefined) patch.fast_code = updates.fast_code;
  if (updates.cover_image !== undefined) {
    patch.cover_image = updates.cover_image;
    patch.header_image_url = updates.cover_image;
  }
  if (updates.mls_url !== undefined) patch.mls_url = updates.mls_url;
  if (updates.broker_url !== undefined) {
    patch.broker_url = updates.broker_url;
    patch.website = updates.broker_url;
  }
  if (updates.teb_url !== undefined) patch.teb_url = updates.teb_url;
  if (updates.ttv_url !== undefined) patch.ttv_url = updates.ttv_url;
  if (updates.property_title !== undefined) {
    patch.property_title = updates.property_title;
  }
  if (updates.assigned_marketing_manager !== undefined) {
    patch.assigned_marketing_manager = updates.assigned_marketing_manager;
  }
  if (updates.latitude !== undefined) patch.latitude = updates.latitude;
  if (updates.longitude !== undefined) patch.longitude = updates.longitude;

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("mapsites")
    .update(patch)
    .eq("id", mapsiteId)
    .select(SELECT_COLUMNS)
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message || "Failed to update Mapsite." };
  }

  return { ok: true, mapsite: mapRow(data as MapSiteRow) };
}

/**
 * After a Build Request is submitted against a Mapsite, move it into the
 * pending pipeline and associate the request.
 */
export async function markMapSiteClaimedByBuildRequest(params: {
  mapsiteId: string;
  buildRequestId: string;
  fastCode?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  mapZoom?: number | null;
  propertyTitle?: string | null;
  propertyAddress?: string | null;
  propertyDescription?: string | null;
  coverImage?: string | null;
  mlsUrl?: string | null;
  brokerUrl?: string | null;
}): Promise<MapSitePlatformRecord | null> {
  if (!isSupabaseAdminConfigured()) {
    return createFallbackDemoMapSite({
      status: "BUILD_REQUEST_SUBMITTED",
      fast_code: params.fastCode || null,
      lat: params.latitude ?? DEMO_MAPSITE_COORDINATES.lat,
      lng: params.longitude ?? DEMO_MAPSITE_COORDINATES.lng,
      map_zoom:
        params.mapZoom != null && Number.isFinite(params.mapZoom)
          ? clampMapZoom(params.mapZoom)
          : HOME_PIN_DEFAULT_MAP_ZOOM,
      property_title: params.propertyTitle || "Lot + optional Tiny Home",
      property_address: params.propertyAddress || null,
      property_description: params.propertyDescription || null,
      ...(params.coverImage
        ? {
            cover_image: params.coverImage,
            gallery_images: [params.coverImage],
          }
        : {}),
    });
  }

  const supabase = getSupabaseAdmin();
  let current = await getMapSitePlatformById(params.mapsiteId);

  if (!current && params.mapsiteId === DEMO_MAPSITE_ID) {
    const fallback = createFallbackDemoMapSite();
    const { error: seedError } = await supabase.from("mapsites").upsert(
      {
        id: DEMO_MAPSITE_ID,
        fast_code: DEMO_MAPSITE_FAST_CODE,
        slug: "demo-unclaimed",
        account_type: "demonstration",
        owner_first_name: "Tsplits™",
        owner_last_name: "Demonstration",
        email: "demo@talispros.com",
        phone: "",
        status: "unclaimed",
        property_title: fallback.property_title,
        property_address: fallback.property_address,
        property_description: fallback.property_description,
        latitude: fallback.lat,
        longitude: fallback.lng,
        cover_image: fallback.cover_image,
        header_image_url: fallback.cover_image,
        gallery_images: fallback.gallery_images,
        is_demonstration: true,
      },
      { onConflict: "id" }
    );
    if (seedError) {
      console.warn("[mapsite-platform] Unable to seed demo Mapsite:", seedError.message);
    } else {
      current = await getMapSitePlatformById(params.mapsiteId);
    }
  }

  if (!current && params.mapsiteId === DEMO_MAPSITE_ID) {
    current = createFallbackDemoMapSite();
  }

  if (!current) return null;

  const nextStatus =
    current.status === "UNCLAIMED"
      ? "build_request_submitted"
      : toDbStatus(current.status);

  const patch: Record<string, unknown> = {
    status: nextStatus,
    updated_at: new Date().toISOString(),
  };

  if (params.fastCode) {
    patch.fast_code = params.fastCode;
    patch.slug = params.fastCode.toLowerCase();
  }
  if (params.latitude != null && Number.isFinite(params.latitude)) {
    patch.latitude = params.latitude;
  }
  if (params.longitude != null && Number.isFinite(params.longitude)) {
    patch.longitude = params.longitude;
  }
  if (params.mapZoom != null && Number.isFinite(params.mapZoom)) {
    patch.map_zoom = clampMapZoom(params.mapZoom);
  }
  if (params.propertyTitle) patch.property_title = params.propertyTitle;
  if (params.propertyAddress) patch.property_address = params.propertyAddress;
  if (params.propertyDescription) {
    patch.property_description = params.propertyDescription;
  }
  if (params.coverImage) {
    patch.cover_image = params.coverImage;
    patch.header_image_url = params.coverImage;
  }
  const mlsUrl = normalizeListingHref(params.mlsUrl);
  const brokerUrl = normalizeListingHref(params.brokerUrl);
  if (mlsUrl) patch.mls_url = mlsUrl;
  if (brokerUrl) {
    patch.broker_url = brokerUrl;
    patch.website = brokerUrl;
  }

  const { data, error } = await supabase
    .from("mapsites")
    .update(patch)
    .eq("id", params.mapsiteId)
    .select(SELECT_COLUMNS)
    .maybeSingle();

  if (error) {
    console.warn("[mapsite-platform] Claim status update failed:", error.message);
  }

  await supabase
    .from("build_requests")
    .update({ linked_mapsite_id: params.mapsiteId })
    .eq("id", params.buildRequestId);

  if (params.fastCode) {
    await supabase
      .from("fast_codes")
      .update({ mapsite_id: params.mapsiteId })
      .ilike("code", params.fastCode);
  }

  if (data) return mapRow(data as unknown as MapSiteRow);

  return applyBuildRequestLocationToMapSite(
    {
      ...current,
      status: "BUILD_REQUEST_SUBMITTED",
      fast_code: params.fastCode || current.fast_code,
    },
    {
      latitude: params.latitude ?? current.lat,
      longitude: params.longitude ?? current.lng,
      propertyAddress: params.propertyAddress ?? current.property_address,
      propertyTitle: params.propertyTitle ?? current.property_title,
      propertyDescription: params.propertyDescription ?? null,
      coverImage: params.coverImage ?? null,
      galleryImages:
        params.coverImage != null
          ? [params.coverImage]
          : current.gallery_images,
      company: current.agency_name,
      agentImage: current.profile_image_url,
      agentName: current.agent_name,
      pinIcon: null,
      pinColor: null,
      pinWhiteCenter: false,
      mlsUrl: normalizeListingHref(params.mlsUrl),
      brokerUrl: normalizeListingHref(params.brokerUrl),
    }
  );
}

export const getMapSitePlatformByFastCode = cache(async function getMapSitePlatformByFastCode(
  fastCode: string
): Promise<MapSitePlatformRecord | null> {
  if (!fastCode.trim()) return null;
  const reader = getSupabaseReadClient();
  if (reader) {
    let { data, error } = await reader
      .from("mapsites")
      .select(SELECT_COLUMNS_WITH_PIN_PRESENTATION)
      .ilike("fast_code", fastCode.trim())
      .maybeSingle();
    if (error && isMissingPinPresentationColumn(error.message)) {
      ({ data, error } = await reader
        .from("mapsites")
        .select(SELECT_COLUMNS_WITH_PIN_MEDIA)
        .ilike("fast_code", fastCode.trim())
        .maybeSingle());
    }
    if (error && isMissingPinPhotoCaptionColumn(error.message)) {
      ({ data, error } = await reader
        .from("mapsites")
        .select(SELECT_COLUMNS)
        .ilike("fast_code", fastCode.trim())
        .maybeSingle());
    }
    if (!error && data) return mapRow(data as unknown as MapSiteRow);
  }
  if (!isSupabaseAdminConfigured()) {
    return createFallbackDemoMapSite({
      fast_code: fastCode.trim().toUpperCase(),
      status: "BUILD_REQUEST_SUBMITTED",
    });
  }
  return null;
});
