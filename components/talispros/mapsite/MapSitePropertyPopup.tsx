"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { MapSitePlatformRecord } from "@/lib/talispros/mapsite-platform";
import {
  MAPSITE_LISTING_CARD_WIDTH_CLASS,
  MAPSITE_LISTING_IMAGE_CLASS,
  MAPSITE_LISTING_TILE_TOP_FALLBACK_PX,
} from "@/lib/talispros/mapsite-listing-media";
import {
  MAPSITE_PIN_TIP_CLEARANCE_PX,
  MAPSITE_POPUP_TIP_HEIGHT_PX,
} from "@/lib/talispros/mapsite-overlay-layout";
import { ROUTES } from "@/lib/routes";
import { useT } from "@/lib/i18n/client";
import { fmt } from "@/lib/i18n/format";
import { isClaimable } from "@/lib/talispros/mapsite-state";
import {
  MAPSITE_URL_ADDITIONAL_PINS_SENTINEL,
  resolvePinListingUrl,
} from "@/lib/talispros/mapsite-url-gate";
import {
  type MapSiteCapabilityAccountType,
  type MapSiteResourceKey,
} from "@/lib/talispros/account-capabilities";
import {
  showsPinResourceButtons,
  type MapSiteOnboardingPhase,
} from "@/lib/talispros/mapsite-onboarding-phase";
import PinActionExplainer, { type PinActionExplainerId } from "@/components/talispros/mapsite/PinActionExplainer";
import MapSiteGreyFlagAction from "@/components/talispros/mapsite/MapSiteGreyFlagAction";
import { loadMapSiteFlagAttachmentsAction } from "@/app/talispros/mapsite/flag-actions";
import { greyFlagActionFor, type GreyFlagAction } from "@/lib/talispros/mapsite-flag-attachments";
import {
  parsePinPresentation,
  pinPresentationHasFields,
  pinPresentationPath,
  pinUrlButtonIsFilled,
} from "@/lib/talispros/mapsite-pin-presentation";

type ResourceKey = MapSiteResourceKey;

/** PIN-card slot → grey flag one-click action (the "mls" slot is TVA™). */
const GREY_FLAG_ACTION: Record<ResourceKey, GreyFlagAction> = {
  url: "url",
  mls: "tva",
  teb: "teb",
  ttv: "ttv",
};

const PIN_EXPLAINER: Record<ResourceKey, PinActionExplainerId> = {
  url: "url",
  mls: "tva",
  teb: "teb",
  ttv: "ttv",
};

const RESOURCES: {
  key: ResourceKey;
  label: string;
  resolveHref: (site: MapSitePlatformRecord) => string | null;
}[] = [
  {
    key: "url",
    // Ralf (Nov 25): URL = MLS or brokerage listing, grey until a link is set.
    label: "URL",
    resolveHref: (site) => resolvePinListingUrl(site.mls_url, site.broker_url),
  },
  {
    key: "teb",
    // Was URL 2. TEB™ is the eBook.
    label: "TEB™",
    resolveHref: (site) => {
      const custom = site.teb_url?.trim() || "";
      // A fully custom absolute TEB URL set by admin opens as is.
      if (custom && /^https?:\/\//i.test(custom)) return custom;
      // Main PIN eBook connected to this PIN opens directly in the viewer (Arun, Dec 17).
      const ownBook = site.teb_own_book_href?.trim() || "";
      if (ownBook.startsWith(`${ROUTES.TALISBOOKS_VIEWER}/`)) return ownBook;
      if (custom.includes("/talisbooks/viewer/")) return custom;
      // No eBook connected: TEB stays empty (owner gets Upload a new eBook).
      return null;
    },
  },
  {
    key: "mls",
    // Was the TEB™ slot. TVA™ is not yet available, so it stays grey.
    label: "TVA™",
    resolveHref: () => null,
  },
  {
    key: "ttv",
    // TTV™ stays in the fourth slot and stays grey for now.
    label: "TTV™",
    resolveHref: () => null,
  },
];

/**
 * PIN card button (Arun, Dec 17). Filled (has a link or eBook): clickable and
 * opens it directly, with no hover write-up. Empty: a non-clickable label whose
 * hover write-up carries the owner action.
 */
function ResourceButton({ href, label }: { href: string | null; label: string }) {
  const t = useT();
  const base =
    "inline-flex min-h-9 w-full items-center justify-center whitespace-nowrap rounded-md px-1.5 text-center text-[11px] font-semibold sm:min-h-10 sm:px-2 sm:text-[13px]";
  if (!href) {
    return (
      <span
        className={`${base} tsplits-btn tsplits-btn-grey cursor-default select-none bg-neutral-300 bg-[linear-gradient(180deg,#ececec_0%,#d4d4d4_100%)] text-neutral-500 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)]`}
        aria-label={fmt(t.mapsite.popup.resourceUnavailable, { label })}
        aria-disabled="true"
        data-pin-button-display="true"
        tabIndex={0}
      >
        {label}
      </span>
    );
  }
  const live = `${base} tsplits-btn tsplits-btn-blue bg-[#046BD9] bg-[linear-gradient(180deg,#3a93e4_0%,#046bd9_46%,#0357b0_100%)] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.32),0_6px_14px_rgba(4,107,217,0.3)] transition hover:bg-[#0558b3] hover:bg-[linear-gradient(180deg,#2f86d6_0%,#0358b3_50%,#024992_100%)]`;
  if (href === MAPSITE_URL_ADDITIONAL_PINS_SENTINEL) {
    return (
      <span className={live} aria-label={label} data-pin-button-display="true">
        {label}
      </span>
    );
  }
  if (href.startsWith("/")) {
    return (
      <Link href={href} className={live} aria-label={label} data-pin-button-link="true">
        {label}
      </Link>
    );
  }
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className={live}
      aria-label={label}
      data-pin-button-link="true"
    >
      {label}
    </a>
  );
}

const PIN_WRITEUP_ACTION_CLASS =
  "inline-flex min-h-8 items-center justify-center rounded-md bg-white px-3 text-[13px] font-semibold text-[#035bb8] ring-1 ring-[#046BD9]/40 hover:bg-sky-50 tsplits-btn tsplits-btn-white";

interface MapSitePropertyPopupProps {
  mapsite: MapSitePlatformRecord;
  claimHref: string;
  claimLabel?: string;
  genericOnboardingCard?: boolean;
  accountType?: MapSiteCapabilityAccountType;
  /** UI onboarding phase (derived; not a DB status). */
  onboardingPhase: MapSiteOnboardingPhase;
  /** Viewer href for View Your Talisbook™ (pending / book-ready). */
  talisBookHref?: string | null;
  /**
   * Paid owner / Mapsite admin: URL opens multipin (additional PIN) purchase
   * instead of Register.
   */
  canBuyAdditionalPins?: boolean;
  /** Opens Dashboard → PIN Dashboard (buy additional PINs). */
  onOpenAdditionalPins?: () => void;
  /** Top of the FAST Code card — shared with pin popup. */
  alignTop?: number;
  /** Horizontal center of the popup in root coordinates (px). */
  centerX?: number | null;
  /** Matched height with the FAST Code card so the tip stays above the pin. */
  cardHeight?: number | null;
  /** Narrow layout: slightly tighter hero so the card fits above the shifted pin. */
  compact?: boolean;
  /** Fixed card width so the flag stays clear of corner controls. */
  widthPx?: number;
  /** Shorter hero, used when this flag sits in a half-page map. */
  dense?: boolean;
  /**
   * Extra pin: its own title and address. Null image means this pin has no
   * photo, so the main listing photo is not reused.
   */
  pinCard?: { title: string; detail: string } | null;
  /**
   * Extra PIN (Arun, Dec 16): its own TEB™, never the main PIN's eBook.
   * tebHref is the eBook linked to this PIN (null keeps TEB grey).
   */
  extraPinTeb?: { tebHref: string | null } | null;
  /**
   * Owner / editor: upload-mode Create eBook page (PDF upload) for this PIN,
   * offered in the TEB write-up while the PIN has no eBook. Null hides it.
   */
  newEbookHref?: string | null;
  /**
   * Owner / editor (Ralf, Nov 27 item #8): clicking a grey URL, TEB, TVA or
   * TTV link opens one focused action. Visitors keep the hover message only.
   */
  canManageFlags?: boolean;
  /** Current listing URL (live after a save from the Dashboard or a grey flag). */
  listingUrl?: string | null;
  /**
   * Extra PIN shown in this popup (Ralf, Dec 17): its URL button shows only
   * extraPinListingUrl and a saved URL is written to this PIN alone.
   */
  extraPinId?: string | null;
  extraPinListingUrl?: string | null;
  /** Optional Presentation Page fields for the main PIN. */
  mainPinPresentation?: unknown;
  /** Optional Presentation Page fields for the selected extra PIN. */
  extraPinPresentation?: unknown;
  /** Standalone photo uploaded for this PIN (main or extra). Never pulled from eBooks. */
  pinPhotoUrl?: string | null;
  /** Short caption for this PIN when set. */
  pinCaption?: string | null;
  onListingUrlSaved?: (url: string | null, pinId?: string | null, presentation?: unknown) => void;
  onClose: () => void;
}

/**
 * Floating listing card shrink-wraps the title and 2x2 action buttons, with
 * its tip sitting directly above the map pin — the same compact flag treatment
 * as the /mapsites demo PIN card, minus the photo and write-up.
 */
export default function MapSitePropertyPopup({
  mapsite,
  claimHref,
  claimLabel = "Build My Mapsite",
  genericOnboardingCard = false,
  onboardingPhase,
  onOpenAdditionalPins,
  talisBookHref = null,
  alignTop = MAPSITE_LISTING_TILE_TOP_FALLBACK_PX,
  centerX = null,
  cardHeight = null,
  widthPx,
  dense = false,
  pinCard = null,
  extraPinTeb = null,
  newEbookHref = null,
  canManageFlags = false,
  listingUrl,
  extraPinId = null,
  extraPinListingUrl = null,
  mainPinPresentation = null,
  extraPinPresentation = null,
  pinPhotoUrl = null,
  pinCaption = null,
  onListingUrlSaved,
  onClose,
}: MapSitePropertyPopupProps) {
  const t = useT();
  const p = t.mapsite.popup;
  const [greyAction, setGreyAction] = useState<GreyFlagAction | null>(null);
  const [lowerExplainerOpen, setLowerExplainerOpen] = useState(false);
  const lowerExplainerCount = useRef(0);
  const onLowerExplainerOpen = (open: boolean) => {
    lowerExplainerCount.current = Math.max(0, lowerExplainerCount.current + (open ? 1 : -1));
    setLowerExplainerOpen(lowerExplainerCount.current > 0);
  };
  const [attachments, setAttachments] = useState<{ teb: string | null; tva: string | null }>({
    teb: null,
    tva: null,
  });
  const fastCode = mapsite.fast_code?.trim() || "";
  useEffect(() => {
    if (!fastCode) return;
    let cancelled = false;
    void loadMapSiteFlagAttachmentsAction({ fastCode })
      .then((found) => {
        if (!cancelled) setAttachments(found);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [fastCode]);
  const resourceHref = (key: ResourceKey, resolved: string | null): string | null => {
    // An extra PIN shows only its own URL; it never falls back to the Mapsite URL.
    if (key === "url") {
      const listing = extraPinId
        ? extraPinListingUrl?.trim() || null
        : listingUrl !== undefined
          ? listingUrl?.trim() || resolved
          : resolved;
      const presentation = parsePinPresentation(extraPinId ? extraPinPresentation : mainPinPresentation);
      if (!pinUrlButtonIsFilled({ listingUrl: listing, presentation })) return null;
      const code = mapsite.fast_code?.trim() || "";
      const pinId = extraPinId || mapsite.id;
      return code && pinId ? pinPresentationPath(code, pinId) : listing;
    }
    // An extra PIN opens only its own eBook; it never falls back to the main PIN's TEB.
    if (key === "teb" && extraPinTeb) return extraPinTeb.tebHref?.trim() || null;
    // TVA™ opens the attached TEB summary once the owner has added one.
    if (key === "mls") return attachments.tva || resolved;
    return resolved;
  };
  const claimable = isClaimable(mapsite.status);
  const showResourceButtons = showsPinResourceButtons(onboardingPhase);
  const genericHeroImage = "/talisbooks/sample/img-11-1280x720.jpeg";
  const useGenericCard = genericOnboardingCard || claimable;
  const propertyAddress = mapsite.property_address?.trim() || null;
  const propertyTitle = mapsite.property_title?.trim() || null;
  const demoishTitle =
    !propertyTitle ||
    /^demo(\s|$)/i.test(propertyTitle) ||
    /mapsite/i.test(propertyTitle);
  const address = propertyAddress || propertyTitle || null;
  const showPendingActions =
    onboardingPhase === "BUILD_SUBMITTED" || onboardingPhase === "BOOK_READY";
  const tebHref = resourceHref(
    "teb",
    RESOURCES.find((resource) => resource.key === "teb")?.resolveHref(mapsite) ?? null,
  );
  const canUploadEbook = canManageFlags && Boolean(fastCode) && Boolean(newEbookHref);
  const standalonePinPhoto = !useGenericCard ? pinPhotoUrl?.trim() || null : null;
  const standalonePinCaption = !useGenericCard ? pinCaption?.trim() || null : null;
  const popupHeroImage = useGenericCard ? genericHeroImage : standalonePinPhoto;
  const showPhotoBanner = useGenericCard || Boolean(standalonePinPhoto);
  const pinVitalPresentation = parsePinPresentation(
    extraPinId ? extraPinPresentation : mainPinPresentation,
  );
  const pinHasVitalData =
    pinPresentationHasFields(pinVitalPresentation) || Boolean(standalonePinPhoto);
  // Claimed / live cards prefer the property address — never stay stuck on a demo title.
  const popupTitle = pinCard
    ? pinCard.title
    : useGenericCard
    ? p.genericTitle
    : propertyAddress || (demoishTitle ? address : propertyTitle) || p.yourMapsite;
  const localizedClaimLabel =
    claimLabel === "Register Account now"
      ? t.mapsite.registerAccountNow
      : claimLabel === "Build My Mapsite"
        ? t.mapsite.buildMyMapsite
        : claimLabel;
  const popupClaimLabel = useGenericCard
    ? t.mapsite.registerAccountNow
    : localizedClaimLabel;

  return (
    <>
      <div
        role="dialog"
        aria-label={popupTitle}
        data-testid="mapsite-pin-card"
        data-pin-flag
        className={`pointer-events-none absolute z-30 ${widthPx ? "" : MAPSITE_LISTING_CARD_WIDTH_CLASS} -translate-x-1/2${cardHeight ? " -translate-y-full" : ""}`}
        style={{
          width: widthPx,
          left: centerX == null ? "50%" : centerX,
          ...(cardHeight
            ? {
                // Anchor the shrink-wrapped card by its tip: the pin is already
                // placed under alignTop + cardHeight + tip, so sit the tip there
                // instead of stretching a frosted void down to the marker.
                top: alignTop + cardHeight + MAPSITE_POPUP_TIP_HEIGHT_PX,
              }
            : {
                top: "auto",
                bottom: `calc(50% + ${MAPSITE_PIN_TIP_CLEARANCE_PX}px)`,
              }),
        }}
      >
        <div className="mapsite-popup-card pointer-events-auto flex flex-col overflow-hidden rounded-2xl bg-white/75 shadow-[0_12px_40px_rgba(0,0,0,0.28)] ring-1 ring-black/5 backdrop-blur-sm">
          {showPhotoBanner ? (
          <div
            data-testid={useGenericCard ? undefined : "mapsite-pin-card-photo"}
            className={`mapsite-popup-hero relative w-full shrink-0 bg-neutral-200/80 ${
              dense
                ? "h-20 sm:h-24"
                : useGenericCard
                  ? "aspect-video"
                  : "h-32 sm:h-36"
            }`}
          >
            <div className="absolute inset-0 z-0">
              {popupHeroImage ? (
                <span className="relative block h-full w-full">
                  <Image
                    src={popupHeroImage}
                    alt={popupTitle}
                    fill
                    className={MAPSITE_LISTING_IMAGE_CLASS}
                    sizes="352px"
                    unoptimized
                    priority
                  />
                </span>
              ) : (
                <span className="block h-full w-full bg-neutral-200" />
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="absolute right-2.5 top-2.5 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/50 text-[17px] leading-none text-neutral-700 shadow-sm ring-1 ring-black/5 backdrop-blur-sm transition hover:bg-white/70"
              aria-label={t.mapsite.close}
            >
              ×
            </button>
          </div>
          ) : null}

          <div className="flex flex-col bg-gradient-to-b from-white/70 to-white/80 px-3.5 pb-3 pt-2">
            <div className={`relative shrink-0 ${showPhotoBanner ? "" : "pr-10"}`}>
              <h2
                className="m-0 text-[15px] font-semibold leading-tight tracking-tight text-black"
                data-testid="mapsite-pin-card-title"
              >
                {popupTitle}
              </h2>
              {standalonePinCaption ? (
                <p
                  data-testid="mapsite-pin-card-caption"
                  className="m-0 mt-1 text-[12px] leading-snug text-neutral-700"
                >
                  {standalonePinCaption}
                </p>
              ) : null}
              {showPhotoBanner ? null : (
                <button
                  type="button"
                  onClick={onClose}
                  className="absolute right-0 top-0 flex h-8 w-8 items-center justify-center rounded-full bg-white/70 text-[17px] leading-none text-neutral-700 shadow-sm ring-1 ring-black/5 transition hover:bg-white"
                  aria-label={t.mapsite.close}
                >
                  ×
                </button>
              )}
            </div>

            {useGenericCard ? (
              <div className="mt-auto flex justify-center pt-2">
                <Link
                  href={talisBookHref || "/talisbooks/library"}
                  className="inline-flex min-h-8 items-center justify-center rounded-lg bg-neutral-900 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-neutral-800"
                >
                  View Talisbook™
                </Link>
              </div>
            ) : null}

            {!useGenericCard && claimable ? (
              <Link
                href={claimHref}
                className="mt-auto flex min-h-11 w-full shrink-0 items-center justify-center rounded-xl border border-neutral-200/80 bg-white/75 px-4 py-2 text-sm font-medium text-neutral-900 shadow-[0_1px_2px_rgba(0,0,0,0.06)] backdrop-blur-sm transition hover:border-neutral-300 hover:bg-white/85"
              >
                {popupClaimLabel}
              </Link>
            ) : null}

            {!useGenericCard && showResourceButtons ? (
              <div className="mt-2.5 flex shrink-0 flex-col gap-2">
                {showPendingActions && !tebHref ? (
                  <p className="text-[12px] leading-snug text-neutral-600">
                    {p.tebPreparing}
                  </p>
                ) : null}
                <div className="grid grid-cols-4 gap-1">
                  {RESOURCES.map((resource) => {
                    const href = resourceHref(resource.key, resource.resolveHref(mapsite));
                    const action = greyFlagActionFor({
                      flag: GREY_FLAG_ACTION[resource.key],
                      live: Boolean(href),
                      canManage: canManageFlags && Boolean(fastCode),
                    });
                    const openHref =
                      href && href !== MAPSITE_URL_ADDITIONAL_PINS_SENTINEL ? href : null;
                    // Filled: the button opens it directly and there is no hover write-up
                    // (Arun, Dec 17: "The hover text should be removed once the link is filled in or the ebook is updated").
                    if (openHref) {
                      return <ResourceButton key={resource.key} href={openHref} label={resource.label} />;
                    }
                    const links =
                      resource.key === "teb"
                        ? canUploadEbook && newEbookHref
                          ? (
                              <Link
                                href={newEbookHref}
                                data-testid="pin-teb-upload-ebook"
                                className={PIN_WRITEUP_ACTION_CLASS}
                              >
                                {p.uploadNewEbook}
                              </Link>
                            )
                          : null
                        : href === MAPSITE_URL_ADDITIONAL_PINS_SENTINEL && onOpenAdditionalPins
                          ? (
                              <button
                                type="button"
                                onClick={onOpenAdditionalPins}
                                className={PIN_WRITEUP_ACTION_CLASS}
                              >
                                {p.openLink}
                              </button>
                            )
                          : action
                            ? (
                                <button
                                  type="button"
                                  onClick={() => setGreyAction(action)}
                                  data-testid={`pin-${PIN_EXPLAINER[resource.key]}-add`}
                                  className={PIN_WRITEUP_ACTION_CLASS}
                                >
                                  {p.addToPin}
                                </button>
                              )
                            : null;
                    return (
                      <PinActionExplainer
                        key={resource.key}
                        action={PIN_EXPLAINER[resource.key]}
                        links={links}
                      >
                        <ResourceButton href={null} label={resource.label} />
                      </PinActionExplainer>
                    );
                  })}
                </div>
                {fastCode ? (
                  <div
                    className={`${lowerExplainerOpen ? "mt-32" : ""} grid grid-cols-2 gap-1.5`}
                    data-testid="pin-flag-interest-row"
                  >
                    <PinActionExplainer action="vital" onOpenChange={onLowerExplainerOpen}>
                      <Link
                        href={pinPresentationPath(fastCode, extraPinId || mapsite.id)}
                        data-testid="pin-vital-data"
                        className={`inline-flex min-h-9 w-full items-center justify-center rounded-md px-1.5 text-center text-[11px] font-semibold sm:min-h-10 sm:text-[12px] ${
                          pinHasVitalData
                            ? "bg-[#046BD9] text-white hover:bg-[#035bb8] tsplits-btn tsplits-btn-blue"
                            : "bg-neutral-200 text-neutral-600 hover:bg-neutral-300 tsplits-btn tsplits-btn-grey"
                        }`}
                        data-vital={pinHasVitalData ? "filled" : "empty"}
                      >
                        {t.mapsite.presentation.vitalData}
                      </Link>
                    </PinActionExplainer>
                    <PinActionExplainer action="interest" onOpenChange={onLowerExplainerOpen}>
                      <Link
                        href={pinPresentationPath(fastCode, extraPinId || mapsite.id, true)}
                        data-testid="pin-express-interest"
                        className="inline-flex min-h-9 w-full items-center justify-center whitespace-nowrap rounded-md bg-emerald-600 px-0.5 text-center text-[10px] font-semibold leading-none tracking-tight text-white hover:bg-emerald-700 sm:min-h-10 sm:px-1 sm:text-[11px] tsplits-btn tsplits-btn-green"
                      >
                        {t.mapsite.presentation.expressInterest}
                      </Link>
                    </PinActionExplainer>
                  </div>
                ) : null}
                {greyAction && canManageFlags ? (
                  <MapSiteGreyFlagAction
                    key={greyAction}
                    action={greyAction}
                    mapsiteId={mapsite.id}
                    fastCode={fastCode}
                    pinId={extraPinId}
                    onClose={() => setGreyAction(null)}
                    onUrlSaved={(url, presentation) => onListingUrlSaved?.(url, extraPinId, presentation)}
                    onAttached={(kind, url) =>
                      setAttachments((current) => ({ ...current, [kind]: url }))
                    }
                  />
                ) : null}
              </div>
            ) : null}
          </div>
        </div>

        {/* Tip sits on the shared card bottom — pin renders just below at map center. */}
        <div
          className="pointer-events-none mx-auto -mt-px h-0 w-0 border-l-[11px] border-r-[11px] border-t-[12px] border-l-transparent border-r-transparent border-t-white/75 drop-shadow-[0_2px_2px_rgba(0,0,0,0.12)]"
          aria-hidden
        />
      </div>

    </>
  );
}
