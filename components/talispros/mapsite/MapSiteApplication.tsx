"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  MapEngineProvider,
  useMapEngine,
} from "@/components/talismaps/map-engine/MapEngineProvider";
import {
  MAPSITE_PIN_DEFAULT_BORDER,
  MAPSITE_PIN_DEFAULT_ICON,
  resolveMapSitePinStyle,
} from "@/lib/mapsite-pin-style";
import type { MapEnginePin } from "@/lib/talismaps/map-engine";
import type { RegistrationMarket } from "@/lib/registration-market";
import type { PlanType } from "@/lib/registration-plans";
import {
  MAPSITE_CLAIMED_NAV_PIN_NUDGE_Y_PX,
  MAPSITE_LISTING_CARD_MAX_WIDTH_PX,
  MAPSITE_MIN_CARD_HEIGHT_PX,
  computeMapSiteOverlayLayout,
  mapSiteZoomControlTop,
  placeOpenMapSiteCard,
  stickyChromeOverlap,
} from "@/lib/talispros/mapsite-overlay-layout";
import type { MapSitePlatformRecord } from "@/lib/talispros/mapsite-platform";
import { MAPSITE_LISTING_TILE_TOP_FALLBACK_PX, mapsiteCardLogoUrl } from "@/lib/talispros/mapsite-listing-media";
import {
  accountTypeForAudience,
  type MapSiteCapabilityAccountType,
} from "@/lib/talispros/account-capabilities";
import { mapsitePublicPinLabel } from "@/lib/mapsite-pin-label";
import { additionalPinMapLabel } from "@/lib/talispros/mapsite-additional-pins";
import {
  additionalPinCardCopy,
  cameraCenterForScreenOffset,
  pinFocusZoom,
} from "@/lib/talismaps/map-engine/pin-focus-camera";
import type { MapsiteFlagIdentity } from "@/lib/talispros/flag-identity";
import {
  isClaimable,
  MAPSITE_APP_PATH,
  pinPhaseLabel,
} from "@/lib/talispros/mapsite-state";
import {
  getMapSiteOnboardingPhase,
} from "@/lib/talispros/mapsite-onboarding-phase";
import { ROUTES } from "@/lib/routes";
import { isDemonstrationListing } from "@/lib/talispros/demo-mapsite";
import MapSiteListingSidebar from "./MapSiteListingSidebar";
import MapSiteMarketPartnerCard, {
  DEFAULT_MAPSITE_PARTNER_TAGLINE,
  defaultMapSitePartnerImage,
  defaultMapSitePartnerName,
} from "./MapSiteMarketPartnerCard";
import { resolveMapSiteBranding, withOwnerLogo } from "@/lib/talispros/mapsite-branding";
import MapSiteLogoImageEditor from "./MapSiteLogoImageEditor";
import MapSiteBookshelfEditor from "./MapSiteBookshelfEditor";
import MapSiteEbookEditorPanel from "./MapSiteEbookEditorPanel";
import DemoClaimMarketButton from "./DemoClaimMarketButton";
import PersonalHomeNav from "@/components/talispros/personal-home/PersonalHomeNav";
import MapSiteOwnerIdleLogout from "@/components/talispros/mapsite/MapSiteOwnerIdleLogout";
import MapSitePaymentCard from "./MapSitePaymentCard";
import MapSitePropertyPopup from "./MapSitePropertyPopup";
import MapSiteZoomControls from "./MapSiteZoomControls";
import PmcContractGateCard from "@/components/talisu/pmc/PmcContractGateCard";
import { mapsiteAgencyDisplayName } from "@/lib/talispros/mapsite-listing-media";
import { useT } from "@/lib/i18n/client";
import MapSiteStartHereOverlay from "./MapSiteStartHereOverlay";
import TalisUMktsHeader from "@/components/talisu/TalisUMktsHeader";
import { getMapSiteActivationPaymentStatus } from "@/app/talispros/mapsite/actions";
import {
  confirmAdditionalPinCheckout,
  fixMapSiteAdditionalPin,
  moveMapSiteMainPin,
  placeMapSiteAdditionalPin,
} from "@/app/talispros/mapsite/pin-actions";
import { applyPinStacks, stackForPin, type PinStack } from "@/lib/talismaps/map-engine/pin-stacks";
import MapSitePinStackPicker from "./MapSitePinStackPicker";
import MapSitePinShortcuts from "./MapSitePinShortcuts";
import MapSitePinMoveToolbar, { type PinMoveStatus } from "./MapSitePinMoveToolbar";
import {
  defaultMapSitePinDashboard,
  normalizePinCoordinate,
  type MapSitePinDashboardState,
} from "@/lib/talispros/mapsite-additional-pins";
import {
  postMapSitePaymentRedirectHref,
  shouldRegisterAgentsAfterPayment,
} from "@/lib/talispros/register-agents";
import { pinAccountLevelForAccountType } from "@/lib/talispros/mapsite-pin-assignment";
import MapSitePinDashboard, {
  type PinEditorState,
} from "@/components/talispros/mapsite/MapSitePinDashboard";
import {
  emptyMapSiteOwnerCustomizations,
  type MapSiteOwnerCustomizations,
} from "@/lib/talispros/mapsite-owner-customizations";
import { resolvePinListingUrl } from "@/lib/talispros/mapsite-url-gate";
import MapSiteOwnerDashboard, {
  type MapSiteDashboardSectionId,
} from "@/components/talispros/mapsite/MapSiteOwnerDashboard";
import { resolveMapSiteDashboardSection } from "@/lib/talispros/mapsite-dashboard-tabs";
import { canOfferDerivativeUpgrade } from "@/lib/talispros/derivative-upgrade";
import MapSiteUpgradeToRootPanel from "@/components/talispros/mapsite/MapSiteUpgradeToRootPanel";
import MapSiteOwnerLogoutButton from "@/components/talispros/mapsite/MapSiteOwnerLogoutButton";
import { clearFormDraft, formDraftKey } from "@/lib/talispros/form-drafts";
import { MAPSITE_LINKS_DRAFT_SCOPE } from "@/components/talispros/mapsite/MapSiteListingLinksEditor";
import { MAPSITE_PIN_DRAFT_SCOPE } from "@/components/talispros/mapsite/MapSitePinDashboard";
import MapSiteListingLinksEditor from "@/components/talispros/mapsite/MapSiteListingLinksEditor";
import { mapsiteAgencyLogoUrl } from "@/lib/talispros/mapsite-listing-media";
import { useLocale } from "@/lib/i18n/client";
import {
  filterPinsByCategory,
  pinCategoryOptions,
  type PinCategoryOption,
} from "@/lib/talispros/mapsite-pin-categories";
import type { MapSiteRootContext } from "@/lib/talispros/mapsite-root-partners-service";
import type { PersonalHomeOwnerPill } from "@/lib/talispros/personal-home";
import type { PersonalHomePublicCard } from "@/lib/talispros/personal-home-page";
import { MapSiteCategoryEditor, MapSitePartnerPanel } from "./MapSiteRootPanels";
import { systemMapsiteOpeningZoom } from "@/lib/talispros/system-mapsite-zoom";
import { fmt } from "@/lib/i18n/format";
import {
  ownerEbookUploadPath,
  ownerPinEbookCreatePath,
} from "@/lib/talispros/owner-ebook-routes";
import {
  MAPSITE_PIN_BUFFER_KM,
  bufferedPinBounds,
  mapsiteInitialFitPadding,
  shouldApplyMapsiteOpeningFit,
  viewportForMapsitePins,
  viewportForMapsiteOverview,
  viewportForMapsiteShowAll,
} from "@/lib/talispros/mapsite-initial-bounds";

export { MAPSITE_PIN_BUFFER_KM, bufferedPinBounds };

const MapEngineCanvas = dynamic(
  () => import("@/components/talismaps/map-engine/MapEngineCanvas"),
  {
    ssr: false,
    loading: () => <div className="h-full w-full animate-pulse bg-[#e7eef6]" aria-hidden />,
  },
);

const EMPTY_ROOT_CONTEXT: MapSiteRootContext = {
  role: "other",
  mainPinCategory: null,
  customCategories: [],
  ownCustomCategories: [],
  rootFastCode: null,
  partners: [],
  partnerPins: [],
};

/** Owner Dashboard dropdown: Ebook Editor, Logo & Card Editor, PIN Dashboard, Bookshelf Editor. */

/** Ignore residual camera events right after programmatic pin focus. */
const FOCUS_GESTURE_GUARD_MS = 900;

interface MapSiteApplicationProps {
  initialMapSite: MapSitePlatformRecord;
  audience: RegistrationMarket;
  requestId?: string | null;
  /** Owner Mapsite only: select primary PIN and open the property flag on load. */
  openPinOnLoad?: boolean;
  /** True when an editor saved map_zoom. Missing column is treated as false. */
  mapZoomExplicit?: boolean;
  /** Owner Mapsite only: one-time guided prompt above the open property flag. */
  showStartHere?: boolean;
  /** Claim-form plan for activation checkout display (full Root Account™). */
  paymentPlanType?: PlanType;
  /** Completed activation payment on file — unlocks listing resources. */
  paymentReceived?: boolean;
  /** Whether a Talisbook™ exists for this Mapsite / FAST Code. */
  hasTalisBook?: boolean;
  /** Viewer path for View Your Talisbook™. */
  talisBookHref?: string | null;
  /** Show activation checkout only for an explicit Activate link or a checkout return. */
  showActivatePayment?: boolean;
  /**
   * PMC gate: the Service Agreement for this FAST Code is signed (or the
   * Mapsite is already paid). When false, the activation card points to the
   * TalisU sequence (Tsplits™ → Media Directory → Contract) instead of checkout.
   */
  contractSigned?: boolean;
  /** Stripe Checkout return. Never treated as proof of payment. */
  checkoutStatus?: "success" | "cancelled" | null;
  /** Checkout session id from success_url — used to activate if the webhook lagged. */
  checkoutSessionId?: string | null;
  /** Entry-point choice: user setup vs done-for-you request. */
  onboardingMode?: "self" | "assisted";
  /** Original audience page where prospect entered (for context). */
  sourceAudience?: RegistrationMarket | null;
  /** Capability account type that drives permissions and UI visibility. */
  accountType?: MapSiteCapabilityAccountType;
  /** True when this browser has the owner / paid Mapsite session. */
  isOwner?: boolean;
  /** Claimed URL account-type segment (brokers, listings, …) for Logout return. */
  accountTypeSegment?: string | null;
  /** Choose for Flag preference from the Talisbook™ (default Address). */
  flagIdentity?: MapsiteFlagIdentity | null;
  /** Agent/owner name used when Choose for Flag is Name. */
  flagName?: string | null;
  /** Included PIN plus purchased capacity and placed additional PINs. */
  initialPinDashboard?: MapSitePinDashboardState;
  /** Return from additional-PIN Stripe Checkout. Separate from activation checkout. */
  pinCheckoutStatus?: "success" | "cancelled" | null;
  pinCheckoutSessionId?: string | null;
  /**
   * Owner session or Mapsite admin may use the Dashboard dropdown. Server
   * actions still re-check requireMapSiteEditAccess (owner + paid, or admin).
   */
  canManageDashboard?: boolean;
  /** Logo / left-card image overrides and saved bookshelf order. */
  initialOwnerCustomizations?: MapSiteOwnerCustomizations | null;
  /** PIN categories + Root ↔ Derivative Partner Mapsites (migration 109). */
  initialRootContext?: MapSiteRootContext | null;
  /**
   * Owner navbar (Home = personal home page, Mapsite = this page). Null hides
   * the Home / Mapsite bar (ALLPINS, unclaimed platform records).
   */
  personalHomeNav?: {
    homeHref: string;
    mapsiteHref: string;
    owner?: PersonalHomeOwnerPill | null;
  } | null;
  /**
   * Public FAST Code site (<code>.tsplits.com/map): no Tsplits™ navbar and no
   * bar at all, only the page content. The page also passes no owner or admin
   * state.
   */
  publicSite?: boolean;
  /** Client home-page photo and contact fields for the left card (public). */
  clientCard?: PersonalHomePublicCard | null;
  /** Rendered under the Mapsite write-up card (e.g. Aisha's four buttons). */
  belowWriteUp?: ReactNode;
}

export default function MapSiteApplication({
  initialMapSite,
  audience,
  requestId = null,
  openPinOnLoad = false,
  mapZoomExplicit = false,
  showStartHere = false,
  paymentPlanType = "ROOT_ACCOUNT",
  paymentReceived = false,
  hasTalisBook = false,
  talisBookHref = null,
  showActivatePayment = false,
  contractSigned = true,
  checkoutStatus = null,
  checkoutSessionId = null,
  onboardingMode = "self",
  sourceAudience = null,
  accountType,
  isOwner = false,
  accountTypeSegment = null,
  flagIdentity = null,
  flagName = null,
  initialPinDashboard,
  pinCheckoutStatus = null,
  pinCheckoutSessionId = null,
  canManageDashboard,
  initialOwnerCustomizations = null,
  initialRootContext = null,
  personalHomeNav = null,
  publicSite = false,
  clientCard = null,
  belowWriteUp = null,
}: MapSiteApplicationProps) {
  const [mapsite, setMapSite] = useState(initialMapSite);
  const locale = useLocale() === "de" ? "de" : "en";
  const [rootContext, setRootContext] = useState<MapSiteRootContext>(
    () => initialRootContext ?? EMPTY_ROOT_CONTEXT,
  );
  // "" = every category (Ralf: all PINs show before any selection).
  const [categoryFilter, setCategoryFilter] = useState("");
  const categoryOptions = useMemo(
    () => pinCategoryOptions(rootContext.customCategories, locale),
    [rootContext.customCategories, locale],
  );
  const [pinDashboard, setPinDashboard] = useState(
    () => initialPinDashboard ?? defaultMapSitePinDashboard(),
  );
  const [pinEditor, setPinEditor] = useState<PinEditorState>({ kind: "idle" });
  const placeLockRef = useRef(false);
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);
  /** Main PIN dropped somewhere new this session (unlinked from its address). */
  const [mainPinOverride, setMainPinOverride] = useState<{ latitude: number; longitude: number } | null>(null);
  /** Owner "Unlink & Move PINs" mode (Ralf, Nov 27 item #7). */
  const [pinMoveMode, setPinMoveMode] = useState(false);
  const [pinMoveStatus, setPinMoveStatus] = useState<PinMoveStatus>(null);
  /** Owner Dashboard (Add PIN and the other tools) is open: hides Unlink & Move PINs. */
  const [ownerDashboardOpen, setOwnerDashboardOpen] = useState(false);
  /** Stacked duplicate PINs picked from the map (item #6). */
  const [openStack, setOpenStack] = useState<PinStack | null>(null);
  const canMovePins = Boolean(canManageDashboard ?? isOwner) && !isClaimable(initialMapSite.status);
  const [lockCenterOffset, setLockCenterOffset] = useState({ x: 0, y: 0 });
  const setLockCenterOffsetSafe = useCallback(
    (next: { x: number; y: number }) => {
      setLockCenterOffset((prev) =>
        prev.x === next.x && prev.y === next.y ? prev : next,
      );
    },
    [],
  );
  const focusingRef = useRef(false);
  const userMovedMapRef = useRef(false);
  const focusTimerRef = useRef<number | null>(null);
  const showClaimedNav = !isClaimable(mapsite.status);

  const pinLabel = mapsitePublicPinLabel({
    propertyTitle: mapsite.property_title,
    address: mapsite.property_address,
    fallback: mapsite.fast_code?.trim().toUpperCase() || "Location",
    agentName: flagName,
    flagIdentity,
    accountType,
  });
  const phase = pinPhaseLabel(mapsite.status);
  const pins: Array<MapEnginePin & { category: string | null }> = useMemo(() => {
    const savedPin = resolveMapSitePinStyle({
      pinIcon: mapsite.pin_icon,
      pinColor: mapsite.pin_color,
      pinBorder: mapsite.pin_border,
      pinWhiteCenter: mapsite.pin_white_center,
      pinAnimated: mapsite.pin_animated,
      pinCategoryBadge: mapsite.pin_category_badge,
    });
    const styleMetadata = {
      status: mapsite.status,
      phase,
      icon: savedPin.pinIcon || MAPSITE_PIN_DEFAULT_ICON,
      border: savedPin.pinBorder || MAPSITE_PIN_DEFAULT_BORDER,
      whiteCenter: savedPin.whiteCenter,
      animated: savedPin.pinAnimated,
      categoryBadge: savedPin.pinCategoryBadge,
    };
    return [
      {
        id: mapsite.id,
        latitude: mainPinOverride?.latitude ?? mapsite.lat,
        longitude: mainPinOverride?.longitude ?? mapsite.lng,
        color: savedPin.pinColor,
        label: pinLabel,
        featured: true,
        metadata: styleMetadata,
        category: rootContext.mainPinCategory,
      },
      ...pinDashboard.pins.map((pin) => ({
        id: pin.id,
        latitude: pin.latitude,
        longitude: pin.longitude,
        color: savedPin.pinColor,
        label: additionalPinMapLabel(pin.label),
        featured: false,
        metadata: { ...styleMetadata, additional: true },
        category: pin.category ?? null,
      })),
      // Root map: every Derivative account holder's PINs (click opens that Mapsite).
      ...rootContext.partnerPins.map((pin) => ({
        id: pin.id,
        latitude: pin.latitude,
        longitude: pin.longitude,
        color: savedPin.pinColor,
        label: pin.label,
        featured: false,
        metadata: { ...styleMetadata, additional: true, partner: true },
        category: pin.category,
      })),
    ];
  }, [mapsite, mainPinOverride, phase, pinLabel, pinDashboard.pins, rootContext.mainPinCategory, rootContext.partnerPins]);

  const allPins = useMemo(
    () =>
      pins.map((pin) => {
        const rest: MapEnginePin & { category?: string | null } = { ...pin };
        delete rest.category;
        return rest as MapEnginePin;
      }),
    [pins],
  );
  const visiblePins: MapEnginePin[] = useMemo(() => {
    const kept = new Set(filterPinsByCategory(pins, categoryFilter).map((pin) => pin.id));
    return allPins.filter((pin) => kept.has(pin.id));
  }, [pins, allPins, categoryFilter]);

  // Duplicate PINs on one spot collapse into one haloed marker with a count.
  // While moving PINs every marker stays so each one can be dragged apart.
  const stackedPins = useMemo(
    () => applyPinStacks(visiblePins, { collapse: !pinMoveMode }),
    [visiblePins, pinMoveMode],
  );
  const engineSelectedPinId = useMemo(() => {
    if (!selectedPinId || pinMoveMode) return selectedPinId;
    return stackForPin(stackedPins.stacks, selectedPinId)?.leaderId ?? selectedPinId;
  }, [selectedPinId, pinMoveMode, stackedPins.stacks]);
  const movablePinIds = useMemo(
    () => (pinMoveMode ? [mapsite.id, ...pinDashboard.pins.map((pin) => pin.id)] : []),
    [pinMoveMode, mapsite.id, pinDashboard.pins],
  );

  const useOpeningZoom = !mapZoomExplicit;
  const viewport = useMemo(
    () => ({
      center: { latitude: mapsite.lat, longitude: mapsite.lng },
      zoom: useOpeningZoom ? systemMapsiteOpeningZoom(mapsite.lat) : mapsite.map_zoom,
    }),
    [mapsite.lat, mapsite.lng, mapsite.map_zoom, useOpeningZoom]
  );

  const beginFocusGuard = useCallback(() => {
    focusingRef.current = true;
    if (focusTimerRef.current != null) {
      window.clearTimeout(focusTimerRef.current);
    }
    focusTimerRef.current = window.setTimeout(() => {
      focusingRef.current = false;
      focusTimerRef.current = null;
    }, FOCUS_GESTURE_GUARD_MS);
  }, []);

  useEffect(() => {
    return () => {
      if (focusTimerRef.current != null) {
        window.clearTimeout(focusTimerRef.current);
      }
    };
  }, []);

  const dismissIfUserGesture = useCallback(() => {
    if (focusingRef.current) return;
    userMovedMapRef.current = true;
    setSelectedPinId(null);
  }, []);

  /**
   * A real click on the empty map (Arun, Dec 13): close the open PIN card and
   * fly back to the overview. A click that merely ends a drag or pan is ignored.
   */
  const [overviewRequest, setOverviewRequest] = useState(0);
  const pointerDownRef = useRef<{ x: number; y: number } | null>(null);
  const pointerDraggedRef = useRef(false);
  useEffect(() => {
    const onDown = (event: PointerEvent) => {
      pointerDownRef.current = { x: event.clientX, y: event.clientY };
      pointerDraggedRef.current = false;
    };
    const onMove = (event: PointerEvent) => {
      const start = pointerDownRef.current;
      if (!start || (event.buttons === 0 && event.pointerType === "mouse")) return;
      if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > 6) {
        pointerDraggedRef.current = true;
      }
    };
    window.addEventListener("pointerdown", onDown, true);
    window.addEventListener("pointermove", onMove, true);
    return () => {
      window.removeEventListener("pointerdown", onDown, true);
      window.removeEventListener("pointermove", onMove, true);
    };
  }, []);
  const handleEmptyMapClick = useCallback(() => {
    if (pointerDraggedRef.current) {
      pointerDraggedRef.current = false;
      return;
    }
    if (pinMoveMode || pinEditor.kind !== "idle") {
      dismissIfUserGesture();
      return;
    }
    userMovedMapRef.current = true;
    setSelectedPinId(null);
    setOverviewRequest((n) => n + 1);
  }, [dismissIfUserGesture, pinEditor.kind, pinMoveMode]);

  const pinEditorActive = pinEditor.kind !== "idle";
  const lockMapCenter = visiblePins.length <= 1 && !pinEditorActive && !pinMoveMode;

  useEffect(() => {
    if (pinCheckoutStatus !== "success" || !pinCheckoutSessionId) return;
    let cancelled = false;
    void confirmAdditionalPinCheckout(pinCheckoutSessionId).then((result) => {
      if (cancelled || !("dashboard" in result) || !result.dashboard) return;
      setPinDashboard(result.dashboard);
    });
    return () => {
      cancelled = true;
    };
  }, [pinCheckoutStatus, pinCheckoutSessionId]);

  const placeAdditionalAt = useCallback(
    async (latitude: number, longitude: number) => {
      const code = mapsite.fast_code?.trim();
      if (!code || placeLockRef.current || pinEditor.kind !== "place") return;
      placeLockRef.current = true;
      try {
        const result = await placeMapSiteAdditionalPin({
          mapsiteId: mapsite.id,
          fastCode: code,
          latitude,
          longitude,
          assignedFastCode: pinEditor.assignedFastCode ?? null,
        });
        if ("dashboard" in result && result.dashboard) {
          setPinDashboard(result.dashboard);
          if (result.dashboard.remainingToPlace <= 0) {
            setPinEditor({ kind: "idle" });
          }
        }
      } finally {
        placeLockRef.current = false;
      }
    },
    [mapsite.fast_code, mapsite.id, pinEditor],
  );

  const fixAdditionalAt = useCallback(
    async (pinId: string, latitude: number, longitude: number) => {
      const code = mapsite.fast_code?.trim();
      // While the PIN Dashboard is open (place mode) every extra PIN can be dragged.
      const canDrag =
        pinEditor.kind === "place" ||
        (pinEditor.kind === "fix" && pinEditor.pinId === pinId);
      if (!code || !canDrag) return;
      setPinDashboard((current) => ({
        ...current,
        pins: current.pins.map((pin) =>
          pin.id === pinId ? { ...pin, latitude, longitude } : pin,
        ),
      }));
      const result = await fixMapSiteAdditionalPin({
        mapsiteId: mapsite.id,
        fastCode: code,
        pinId,
        latitude,
        longitude,
      });
      if ("dashboard" in result && result.dashboard) {
        setPinDashboard(result.dashboard);
      }
    },
    [mapsite.fast_code, mapsite.id, pinEditor],
  );

  /** Owner dropped a PIN in "Unlink & Move PINs" mode: save its exact spot. */
  const movePinTo = useCallback(
    async (pinId: string, latitude: number, longitude: number) => {
      const code = mapsite.fast_code?.trim();
      if (!code || !pinMoveMode || !canMovePins) return;
      setPinMoveStatus("saving");
      try {
        if (pinId === mapsite.id) {
          setMainPinOverride({ latitude, longitude });
          const result = await moveMapSiteMainPin({
            mapsiteId: mapsite.id,
            fastCode: code,
            latitude,
            longitude,
          });
          if ("error" in result) {
            setPinMoveStatus("failed");
            return;
          }
          setMainPinOverride({ latitude: result.latitude, longitude: result.longitude });
          setPinMoveStatus("saved");
          return;
        }
        if (!pinDashboard.pins.some((pin) => pin.id === pinId)) {
          setPinMoveStatus(null);
          return;
        }
        setPinDashboard((current) => ({
          ...current,
          pins: current.pins.map((pin) =>
            pin.id === pinId ? { ...pin, latitude, longitude } : pin,
          ),
        }));
        const result = await fixMapSiteAdditionalPin({
          mapsiteId: mapsite.id,
          fastCode: code,
          pinId,
          latitude,
          longitude,
        });
        if ("dashboard" in result && result.dashboard) {
          setPinDashboard(result.dashboard);
          setPinMoveStatus("saved");
        } else {
          setPinMoveStatus("failed");
        }
      } catch {
        setPinMoveStatus("failed");
      }
    },
    [canMovePins, mapsite.fast_code, mapsite.id, pinDashboard.pins, pinMoveMode],
  );

  return (
    <MapEngineProvider
      key={`${mapsite.lat.toFixed(6)}-${mapsite.lng.toFixed(6)}`}
      providerId="google-maps"
      initialPins={stackedPins.pins}
      initialViewport={viewport}
      selectedPinId={engineSelectedPinId}
      draggablePinIds={
        pinMoveMode
          ? movablePinIds
          : pinEditor.kind === "fix"
          ? [pinEditor.pinId]
          : pinEditor.kind === "place"
            ? pinDashboard.pins.map((pin) => pin.id)
            : []
      }
      lockCenter={lockMapCenter}
      lockCenterOffset={lockCenterOffset}
      preserveViewport
      onPinSelect={(pinId) => {
        if (!pinId) return;
        // Partner pins stay on this map. Their pages are not loaded from a click.
        if (rootContext.partnerPins.some((pin) => pin.id === pinId)) return;
        const stack = pinMoveMode ? null : stackForPin(stackedPins.stacks, pinId);
        if (stack && stack.pinIds.length > 1) {
          // Several PINs share this spot: list them so each one can be opened.
          setSelectedPinId(null);
          setOpenStack(stack);
          return;
        }
        setOpenStack(null);
        setSelectedPinId(pinId);
      }}
      onMapClick={(coordinates) => {
        if (pinEditor.kind === "place" && pinDashboard.remainingToPlace > 0) {
          const latitude = normalizePinCoordinate(coordinates.latitude, "lat");
          const longitude = normalizePinCoordinate(coordinates.longitude, "lng");
          if (latitude == null || longitude == null) return;
          void placeAdditionalAt(latitude, longitude);
          return;
        }
        handleEmptyMapClick();
      }}
      onPinDrag={(pinId, coordinates) => {
        const latitude = normalizePinCoordinate(coordinates.latitude, "lat");
        const longitude = normalizePinCoordinate(coordinates.longitude, "lng");
        if (latitude == null || longitude == null) return;
        if (pinMoveMode) {
          void movePinTo(pinId, latitude, longitude);
          return;
        }
        void fixAdditionalAt(pinId, latitude, longitude);
      }}
      onMapDragStart={dismissIfUserGesture}
      onMapZoom={dismissIfUserGesture}
      basemapView="satellite"
      scrollZoom={false}
    >
      <MapSiteChrome
        mapsite={mapsite}
        audience={audience}
        accountType={accountType ?? accountTypeForAudience(audience)}
        onboardingMode={onboardingMode}
        sourceAudience={sourceAudience}
        requestId={requestId}
        openPinOnLoad={openPinOnLoad}
        useOpeningZoom={useOpeningZoom}
        showStartHere={showStartHere}
        paymentPlanType={paymentPlanType}
        paymentReceived={paymentReceived}
        hasTalisBook={hasTalisBook}
        talisBookHref={talisBookHref}
        showActivatePayment={showActivatePayment}
        contractSigned={contractSigned}
        checkoutStatus={checkoutStatus}
        checkoutSessionId={checkoutSessionId}
        isOwner={isOwner}
        accountTypeSegment={accountTypeSegment}
        selectedPinId={selectedPinId}
        setSelectedPinId={setSelectedPinId}
        beginFocusGuard={beginFocusGuard}
        userMovedMapRef={userMovedMapRef}
        overviewRequest={overviewRequest}
        showClaimedNav={showClaimedNav}
        onLockCenterOffsetChange={setLockCenterOffsetSafe}
        pinDashboard={pinDashboard}
        pinEditor={pinEditor}
        pinCheckoutStatus={pinCheckoutStatus}
        onPinDashboardChange={setPinDashboard}
        onPinEditorChange={setPinEditor}
        onDashboardOpenChange={setOwnerDashboardOpen}
        onMainPinDetailsChange={(details) =>
          setMapSite((current) => ({
            ...current,
            ...(details.propertyAddress !== undefined
              ? { property_address: details.propertyAddress }
              : {}),
            ...(details.pinPhotoUrl !== undefined
              ? { pin_photo_url: details.pinPhotoUrl }
              : {}),
            ...(details.pinCaption !== undefined
              ? { pin_caption: details.pinCaption }
              : {}),
          }))
        }
        onEditHomePin={
          canMovePins
            ? () => {
                // Home PIN is edited (moved), never deleted (Ralf, Nov 28).
                setPinMoveMode(true);
                setPinMoveStatus(null);
                setOpenStack(null);
                setSelectedPinId(null);
              }
            : undefined
        }
        canManageDashboard={canManageDashboard ?? isOwner}
        initialOwnerCustomizations={initialOwnerCustomizations}
        rootContext={rootContext}
        onRootContextChange={setRootContext}
        visiblePins={visiblePins}
        totalPinCount={pins.length}
        categoryOptions={categoryOptions}
        categoryFilter={categoryFilter}
        onCategoryFilterChange={setCategoryFilter}
        personalHomeNav={personalHomeNav}
        publicSite={publicSite}
        clientCard={clientCard}
        belowWriteUp={belowWriteUp}
      />
      {openStack && !pinMoveMode ? (
        <MapSitePinStackPicker
          stack={openStack}
          pins={visiblePins}
          onPick={(pinId) => {
            setOpenStack(null);
            setSelectedPinId(pinId);
          }}
          onClose={() => setOpenStack(null)}
        />
      ) : null}
      {canMovePins && pinEditor.kind === "idle" && !ownerDashboardOpen ? (
        <MapSitePinMoveToolbar
          active={pinMoveMode}
          status={pinMoveStatus}
          onToggle={() => {
            setPinMoveMode((on) => !on);
            setPinMoveStatus(null);
            setOpenStack(null);
            setSelectedPinId(null);
          }}
        />
      ) : null}
    </MapEngineProvider>
  );
}

function MapSiteChrome({
  mapsite,
  audience,
  accountType,
  onboardingMode,
  sourceAudience,
  requestId,
  openPinOnLoad,
  useOpeningZoom,
  showStartHere,
  paymentPlanType,
  paymentReceived,
  hasTalisBook,
  talisBookHref,
  showActivatePayment,
  contractSigned,
  checkoutStatus,
  checkoutSessionId,
  isOwner,
  accountTypeSegment,
  selectedPinId,
  setSelectedPinId,
  beginFocusGuard,
  userMovedMapRef,
  overviewRequest,
  showClaimedNav,
  onLockCenterOffsetChange,
  pinDashboard,
  pinEditor,
  pinCheckoutStatus,
  onPinDashboardChange,
  onPinEditorChange,
  onDashboardOpenChange,
  onEditHomePin,
  onMainPinDetailsChange,
  canManageDashboard,
  initialOwnerCustomizations,
  rootContext,
  onRootContextChange,
  visiblePins,
  totalPinCount,
  categoryOptions,
  categoryFilter,
  onCategoryFilterChange,
  personalHomeNav,
  publicSite,
  clientCard,
  belowWriteUp,
}: {
  mapsite: MapSitePlatformRecord;
  audience: RegistrationMarket;
  accountType: MapSiteCapabilityAccountType;
  onboardingMode: "self" | "assisted";
  sourceAudience: RegistrationMarket | null;
  requestId: string | null;
  openPinOnLoad: boolean;
  useOpeningZoom: boolean;
  showStartHere: boolean;
  paymentPlanType: PlanType;
  paymentReceived: boolean;
  hasTalisBook: boolean;
  talisBookHref: string | null;
  showActivatePayment: boolean;
  contractSigned: boolean;
  checkoutStatus: "success" | "cancelled" | null;
  checkoutSessionId: string | null;
  isOwner: boolean;
  accountTypeSegment: string | null;
  selectedPinId: string | null;
  setSelectedPinId: (id: string | null) => void;
  beginFocusGuard: () => void;
  userMovedMapRef: MutableRefObject<boolean>;
  overviewRequest: number;
  showClaimedNav: boolean;
  onLockCenterOffsetChange: (offset: { x: number; y: number }) => void;
  pinDashboard: MapSitePinDashboardState;
  pinEditor: PinEditorState;
  pinCheckoutStatus: "success" | "cancelled" | null;
  onPinDashboardChange: (dashboard: MapSitePinDashboardState) => void;
  /** Opens Unlink & Move PINs for the Home PIN; undefined when the viewer cannot move PINs. */
  onEditHomePin?: () => void;
  onMainPinDetailsChange?: (details: { propertyAddress?: string | null; pinPhotoUrl?: string | null; pinCaption?: string | null }) => void;
  onPinEditorChange: (editor: PinEditorState) => void;
  /** Tells the map whether the owner Dashboard is open (hides Unlink & Move PINs). */
  onDashboardOpenChange?: (open: boolean) => void;
  canManageDashboard: boolean;
  initialOwnerCustomizations: MapSiteOwnerCustomizations | null;
  rootContext: MapSiteRootContext;
  onRootContextChange: (context: MapSiteRootContext) => void;
  visiblePins: MapEnginePin[];
  totalPinCount: number;
  categoryOptions: PinCategoryOption[];
  categoryFilter: string;
  onCategoryFilterChange: (category: string) => void;
  personalHomeNav: {
    homeHref: string;
    mapsiteHref: string;
    owner?: PersonalHomeOwnerPill | null;
  } | null;
  publicSite: boolean;
  clientCard: PersonalHomePublicCard | null;
  belowWriteUp: ReactNode;
}) {
  const { setViewport, isReady, viewport } = useMapEngine();
  const router = useRouter();
  const t = useT();
  const rootRef = useRef<HTMLDivElement>(null);
  const sidebarStackRef = useRef<HTMLDivElement>(null);
  const listingCardRef = useRef<HTMLDivElement>(null);
  const didOpenOnLoadRef = useRef(false);
  const lastFocusedForSelectionRef = useRef<string | null>(null);
  const focusZoomRef = useRef<number | null>(null);
  const cameraKeyRef = useRef<string | null>(null);
  const viewportZoomRef = useRef(viewport.zoom);
  viewportZoomRef.current = viewport.zoom;

  const [compact, setCompact] = useState(false);
  const [mobileOverlay, setMobileOverlay] = useState(false);
  const [activationPaid, setActivationPaid] = useState(paymentReceived);
  const [alignTop, setAlignTop] = useState(MAPSITE_LISTING_TILE_TOP_FALLBACK_PX);
  const [popupCenterX, setPopupCenterX] = useState<number | null>(null);
  const [zoomTop, setZoomTop] = useState(12);
  const [mapAnchor, setMapAnchor] = useState({ top: 120, right: 12 });
  const [mapSize, setMapSize] = useState({ width: 0, height: 0 });
  const prevPinEditorKindRef = useRef(pinEditor.kind);
  const [expandedCardHeight, setExpandedCardHeight] = useState<number | null>(
    null
  );
  const [dashboardPanel, setDashboardPanel] =
    useState<MapSiteDashboardSectionId | null>(null);
  const [, setDashboardHistory] = useState<MapSiteDashboardSectionId[]>([]);
  const [dashboardRestoreKey, setDashboardRestoreKey] = useState(0);
  const [listingUrl, setListingUrl] = useState(
    () => resolvePinListingUrl(mapsite.mls_url, mapsite.broker_url) ?? "",
  );
  const dashboardOpen = dashboardPanel !== null;
  useEffect(() => {
    onDashboardOpenChange?.(dashboardOpen);
  }, [dashboardOpen, onDashboardOpenChange]);
  /** Success note after a PIN is saved, then the map fits every PIN (Arun, Dec 16). */
  const [pinSavedNote, setPinSavedNote] = useState<{ label: string } | null>(null);
  const [fitAllRequest, setFitAllRequest] = useState(0);
  const [ownerCustomizations, setOwnerCustomizations] =
    useState<MapSiteOwnerCustomizations>(
      () => initialOwnerCustomizations ?? emptyMapSiteOwnerCustomizations(),
    );

  const pinZoom = useCallback(
    (latitude: number) =>
      useOpeningZoom ? systemMapsiteOpeningZoom(latitude) : mapsite.map_zoom,
    [mapsite.map_zoom, useOpeningZoom],
  );

  const focusPinAndOpen = useCallback(() => {
    beginFocusGuard();
    lastFocusedForSelectionRef.current = mapsite.id;
    setViewport({
      center: { latitude: mapsite.lat, longitude: mapsite.lng },
      zoom: pinZoom(mapsite.lat),
    });
    setSelectedPinId(mapsite.id);
  }, [
    beginFocusGuard,
    mapsite.id,
    mapsite.lat,
    mapsite.lng,
    pinZoom,
    setSelectedPinId,
    setViewport,
  ]);

  useEffect(() => {
    if (!selectedPinId) {
      lastFocusedForSelectionRef.current = null;
      focusZoomRef.current = null;
      cameraKeyRef.current = null;
      return;
    }
    if (lastFocusedForSelectionRef.current === selectedPinId) return;
    const pin = visiblePins.find((item) => item.id === selectedPinId);
    if (!pin) return;
    lastFocusedForSelectionRef.current = selectedPinId;
    const zoom = pinFocusZoom(viewportZoomRef.current, visiblePins.length > 1);
    focusZoomRef.current = zoom;
    beginFocusGuard();
    // One pin: the center stays locked and the offset keeps it under the tip.
    // Several pins: the layout pass pans the clicked pin to that same tip.
    if (visiblePins.length <= 1) {
      setViewport({
        center: { latitude: pin.latitude, longitude: pin.longitude },
        zoom,
      });
    }
  }, [selectedPinId, visiblePins, beginFocusGuard, setViewport]);

  useEffect(() => {
    // A public site with a single PIN (an FSBO property) opens its card right away.
    const openOnLoad = openPinOnLoad || (publicSite && totalPinCount === 1);
    if (!openOnLoad || !isReady || didOpenOnLoadRef.current) return;
    didOpenOnLoadRef.current = true;
    focusPinAndOpen();
  }, [openPinOnLoad, publicSite, totalPinCount, isReady, focusPinAndOpen]);

  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const place = () => {
      const rect = el.getBoundingClientRect();
      setMapAnchor({
        top: Math.round(rect.top),
        right: Math.round(window.innerWidth - rect.right),
      });
      const width = Math.round(rect.width);
      const height = Math.round(rect.height);
      setMapSize((prev) =>
        prev.width === width && prev.height === height ? prev : { width, height },
      );
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(el);
    window.addEventListener("resize", place);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", place);
    };
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    const card = listingCardRef.current;
    const stack = sidebarStackRef.current;
    if (!root || !card) return;

    const syncLayout = () => {
      const rootRect = root.getBoundingClientRect();
      const cardRect = card.getBoundingClientRect();
      const stackRect = stack?.getBoundingClientRect();
      const selectedMapPin = visiblePins.find((pin) => pin.id === selectedPinId) ?? null;
      const popupOpen = selectedMapPin != null;
      const isMobileOverlay = rootRect.width < 640;

      const listingRight = Math.round(cardRect.right - rootRect.left);
      const overlayBottom = Math.round(
        (stackRect?.bottom ?? cardRect.bottom) - rootRect.top
      );
      const layout = computeMapSiteOverlayLayout({
        rootWidth: rootRect.width,
        rootHeight: rootRect.height,
        listingTop: Math.max(0, Math.round(cardRect.top - rootRect.top)),
        listingRight,
        overlayBottom,
        popupOpen,
      });

      setCompact(layout.compact);
      setMobileOverlay(isMobileOverlay);

      const chromeOverlap = stickyChromeOverlap(
        rootRect.top,
        [...document.querySelectorAll("header, nav")].map((el) => {
          const rect = el.getBoundingClientRect();
          return { top: rect.top, bottom: rect.bottom, height: rect.height };
        }),
      );
      const navNudge = showClaimedNav ? MAPSITE_CLAIMED_NAV_PIN_NUDGE_Y_PX : 0;
      const compactCard = layout.compact || isMobileOverlay;

      if (popupOpen) {
        const placed = placeOpenMapSiteCard({
          rootWidth: rootRect.width,
          rootHeight: rootRect.height,
          chromeOverlap,
          overlayBottom,
          listingRight,
          compact: compactCard,
          phone: isMobileOverlay,
        });
        setAlignTop((prev) => (prev === placed.alignTop ? prev : placed.alignTop));
        setExpandedCardHeight((prev) =>
          prev === placed.cardHeight ? prev : placed.cardHeight,
        );
        setPopupCenterX((prev) =>
          prev === placed.popupCenterX ? prev : placed.popupCenterX,
        );
        onLockCenterOffsetChange(placed.pinOffset);
        if (visiblePins.length > 1 && selectedMapPin && focusZoomRef.current != null) {
          const zoom = focusZoomRef.current;
          const center = cameraCenterForScreenOffset(
            { latitude: selectedMapPin.latitude, longitude: selectedMapPin.longitude },
            zoom,
            placed.pinOffset,
          );
          const cameraKey = `${selectedMapPin.id}|${zoom}|${placed.pinOffset.x}|${placed.pinOffset.y}`;
          if (cameraKeyRef.current !== cameraKey) {
            cameraKeyRef.current = cameraKey;
            beginFocusGuard();
            setViewport({ center, zoom });
          }
        }
        const cardWidth = Math.min(
          rootRect.width * 0.92,
          MAPSITE_LISTING_CARD_MAX_WIDTH_PX,
        );
        const nextZoomTop = mapSiteZoomControlTop({
          rootWidth: rootRect.width,
          rootHeight: rootRect.height,
          compact: compactCard,
          overlayBottom,
          popupOpen: true,
          popupTop: placed.alignTop,
          popupHeight: placed.cardHeight,
          popupRight: placed.popupCenterX + cardWidth / 2,
        });
        setZoomTop((prev) => (prev === nextZoomTop ? prev : nextZoomTop));
        return;
      }

      setAlignTop((prev) =>
        prev === layout.alignTop ? prev : layout.alignTop
      );
      setExpandedCardHeight((prev) => {
        const next = Math.max(MAPSITE_MIN_CARD_HEIGHT_PX, layout.cardHeight);
        return prev === next ? prev : next;
      });
      setPopupCenterX((prev) =>
        prev === layout.popupCenterX ? prev : layout.popupCenterX
      );
      onLockCenterOffsetChange({
        x: layout.pinOffset.x,
        y: layout.pinOffset.y + navNudge,
      });
      const nextZoomTop = mapSiteZoomControlTop({
        rootWidth: rootRect.width,
        rootHeight: rootRect.height,
        compact: compactCard,
        overlayBottom,
        popupOpen: false,
        popupTop: 0,
        popupHeight: 0,
        popupRight: 0,
      });
      setZoomTop((prev) => (prev === nextZoomTop ? prev : nextZoomTop));
    };

    syncLayout();
    const observer = new ResizeObserver(syncLayout);
    observer.observe(root);
    observer.observe(card);
    if (stack) observer.observe(stack);
    window.addEventListener("resize", syncLayout);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", syncLayout);
    };
  }, [
    mapsite.status,
    mapsite.fast_code,
    mapsite.property_title,
    mapsite.id,
    selectedPinId,
    showClaimedNav,
    onLockCenterOffsetChange,
    visiblePins,
    beginFocusGuard,
    setViewport,
  ]);

  const claimed = !isClaimable(mapsite.status);
  const isDemoListing = isDemonstrationListing({
    isDemonstration: mapsite.is_demonstration,
    fastCode: mapsite.fast_code,
  });
  // Checkout stays until a completed payment note exists (not merely ACTIVE status).
  const paid = isDemoListing || activationPaid;
  // Header Dashboard unlocks only on real activation payment — never demo-only.
  const dashboardViewEnabled = mapsite.dashboard_view_enabled !== false;
  const dashboardUnlocked = activationPaid && !isDemoListing && dashboardViewEnabled;
  const onboardingPhase = getMapSiteOnboardingPhase({
    status: mapsite.status,
    paymentReceived: paid,
    hasTalisBook: hasTalisBook || Boolean(talisBookHref || mapsite.teb_url),
  });

  useEffect(() => {
    setActivationPaid(paymentReceived);
  }, [paymentReceived]);

  useEffect(() => {
    if (paid || checkoutStatus !== "success") return;
    let cancelledPoll = false;
    const sessionId =
      checkoutSessionId ||
      (typeof window !== "undefined"
        ? new URLSearchParams(window.location.search).get("session_id")
        : null);
    const poll = async () => {
      const { paid: nextPaid } = await getMapSiteActivationPaymentStatus({
        mapsiteId: mapsite.id,
        fastCode: mapsite.fast_code,
        requestId,
        stripeCheckoutSessionId: sessionId,
      });
      if (cancelledPoll || !nextPaid) return;
      setActivationPaid(true);
      router.refresh();
      if (
        shouldRegisterAgentsAfterPayment({
          audience,
          accountType,
        })
      ) {
        router.replace(
          postMapSitePaymentRedirectHref({
            audience,
            accountType,
            fastCode: mapsite.fast_code,
            mapsiteId: mapsite.id,
            requestId,
          }),
        );
      }
    };
    void poll();
    const timer = window.setInterval(() => {
      void poll();
    }, 2500);
    return () => {
      cancelledPoll = true;
      window.clearInterval(timer);
    };
  }, [
    paid,
    checkoutStatus,
    mapsite.id,
    mapsite.fast_code,
    requestId,
    checkoutSessionId,
    audience,
    accountType,
    router,
  ]);

  const showExplicitPayment =
    showActivatePayment || Boolean(checkoutStatus);

  // Every paid (non-demo) Mapsite owner — or a Mapsite admin — gets the menu.
  const dashboardManageable = dashboardUnlocked && canManageDashboard;
  // Derivative Account holders also get "Upgrade to Root" (Ralf, Dec 8).
  const canUpgradeToRoot = canOfferDerivativeUpgrade(rootContext);

  // The PIN card opens only when a PIN is clicked — never from the Dashboard.
  const syncDashboardQuery = useCallback((section: MapSiteDashboardSectionId | null) => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (section) url.searchParams.set("dashboard", section);
    else url.searchParams.delete("dashboard");
    window.history.replaceState(window.history.state, "", url);
  }, []);

  const openDashboardSection = useCallback(
    (requested: MapSiteDashboardSectionId, options?: { replace?: boolean }) => {
      if (!dashboardManageable) return;
      // Hidden tools (until the first 20 subscribers) fall back to the PIN Dashboard.
      const section = resolveMapSiteDashboardSection(requested, undefined, {
        allowUpgrade: canUpgradeToRoot,
      });
      setSelectedPinId(null);
      setDashboardPanel((current) => {
        if (!options?.replace && current && current !== section) {
          setDashboardHistory((history) => [...history, current]);
        }
        return section;
      });
      syncDashboardQuery(section);
    },
    [dashboardManageable, canUpgradeToRoot, setSelectedPinId, syncDashboardQuery],
  );

  const openOwnerDashboard = useCallback(() => {
    openDashboardSection("pins", { replace: true });
  }, [openDashboardSection]);

  const closeDashboardPanel = useCallback(() => {
    setDashboardPanel(null);
    setDashboardHistory([]);
    onPinEditorChange({ kind: "idle" });
    syncDashboardQuery(null);
  }, [onPinEditorChange, syncDashboardQuery]);

  const backDashboard = useCallback(() => {
    setDashboardHistory((history) => {
      const previous = history.length ? history[history.length - 1] : null;
      if (previous) {
        setDashboardPanel(previous);
        syncDashboardQuery(previous);
        return history.slice(0, -1);
      }
      setDashboardPanel(null);
      onPinEditorChange({ kind: "idle" });
      syncDashboardQuery(null);
      return [];
    });
  }, [onPinEditorChange, syncDashboardQuery]);

  // Restore to previous: drop unsaved drafts for this Mapsite and remount the tools.
  const restoreDashboard = useCallback(() => {
    const draftId = mapsite.id || mapsite.fast_code;
    clearFormDraft(formDraftKey(MAPSITE_PIN_DRAFT_SCOPE, draftId));
    clearFormDraft(formDraftKey(MAPSITE_LINKS_DRAFT_SCOPE, draftId));
    setDashboardRestoreKey((key) => key + 1);
  }, [mapsite.id, mapsite.fast_code]);

  // Owners can sign out right away to switch codes (e.g. DC 06 to RM 22)
  // instead of waiting for the idle auto-logout.
  const ownerLogout = isOwner ? (
    <MapSiteOwnerLogoutButton
      fastCode={mapsite.fast_code}
      accountType={accountTypeSegment}
    />
  ) : null;
  const ownerLogoutOnLight = isOwner ? (
    <MapSiteOwnerLogoutButton
      variant="light"
      fastCode={mapsite.fast_code}
      accountType={accountTypeSegment}
    />
  ) : null;

  useEffect(() => {
    if (!pinCheckoutStatus || !dashboardManageable) return;
    openDashboardSection("pins", { replace: true });
  }, [pinCheckoutStatus, dashboardManageable, openDashboardSection]);

  useEffect(() => {
    if (!dashboardManageable) return;
    if (window.location.hash !== "#additional-pins") return;
    openDashboardSection("pins", { replace: true });
  }, [dashboardManageable, openDashboardSection]);

  useEffect(() => {
    if (!dashboardManageable) return;
    const requested = new URLSearchParams(window.location.search).get("dashboard");
    if (!requested) return;
    // Resume the section this tab was on; hidden or unknown sections open the PIN Dashboard.
    const section = resolveMapSiteDashboardSection(requested, undefined, {
      allowUpgrade: canUpgradeToRoot,
    });
    setDashboardPanel(section);
    // Removed tools (Logo & Card Editor) also drop out of the address bar.
    if (requested === "branding" && section !== "branding") syncDashboardQuery(section);
  }, [dashboardManageable, canUpgradeToRoot, syncDashboardQuery]);

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("pin");
    if (!requested) return;
    const known =
      requested === mapsite.id ||
      pinDashboard.pins.some((pin) => pin.id === requested) ||
      rootContext.partnerPins.some((pin) => pin.id === requested);
    if (!known) return;
    setDashboardPanel(null);
    setSelectedPinId(requested);
  }, [mapsite.id, pinDashboard.pins, rootContext.partnerPins, setSelectedPinId]);

  const defaultPartnerImage =
    clientCard?.imageUrl?.trim() || defaultMapSitePartnerImage(audience);
  const defaultPartnerName =
    clientCard?.name?.trim() || defaultMapSitePartnerName(mapsite);
  // Home-page photo and name are the source of truth for the left card.
  // Owner logo/title overrides still apply; partner photo/name follow the home page.
  const branding = useMemo(() => {
    const resolved = resolveMapSiteBranding(
      {
        logoUrl: mapsite.logo_url,
        partnerImageUrl: defaultPartnerImage,
        partnerName: defaultPartnerName,
        partnerTagline: DEFAULT_MAPSITE_PARTNER_TAGLINE,
      },
      ownerCustomizations,
    );
    return {
      ...resolved,
      partnerImageUrl: defaultPartnerImage || resolved.partnerImageUrl,
      partnerName: defaultPartnerName || resolved.partnerName,
    };
  }, [mapsite.logo_url, defaultPartnerImage, defaultPartnerName, ownerCustomizations]);
  // Branded record (owner logo override) for the left card, sidebar and popup.
  const cardMapSite = useMemo(
    () => withOwnerLogo(mapsite, ownerCustomizations),
    [mapsite, ownerCustomizations],
  );

  const pinFitKey = visiblePins
    .map((pin) => `${pin.id}:${pin.latitude}:${pin.longitude}`)
    .join("|");

  const openingViewport = useCallback(() => {
    const listingCardRight = listingCardRef.current
      ? Math.round(
          listingCardRef.current.getBoundingClientRect().right -
            (rootRef.current?.getBoundingClientRect().left ?? 0),
        )
      : 0;
    const fitPins = visiblePins.length > 1 ? viewportForMapsiteOverview : viewportForMapsitePins;
    return fitPins({
      pins: visiblePins,
      fallbackCenter: { latitude: mapsite.lat, longitude: mapsite.lng },
      mapWidth: mapSize.width,
      mapHeight: mapSize.height,
      padding: mapsiteInitialFitPadding({
        mapWidth: mapSize.width,
        mapHeight: mapSize.height,
        listingRight: listingCardRight || undefined,
      }),
      singlePinZoom: pinZoom(mapsite.lat),
      emptyZoom: pinZoom(mapsite.lat),
    });
  }, [visiblePins, mapsite.lat, mapsite.lng, mapSize.width, mapSize.height, pinZoom]);

  const mapOpening =
    visiblePins.length > 1 ? "fit-pins" : useOpeningZoom ? "80km" : "saved";

  useEffect(() => {
    if (prevPinEditorKindRef.current !== "idle" && pinEditor.kind === "idle") {
      // Re-frame after Add / Fix Pin so newly placed pins are included.
      userMovedMapRef.current = false;
    }
    prevPinEditorKindRef.current = pinEditor.kind;
  }, [pinEditor.kind, userMovedMapRef]);

  useEffect(() => {
    if (
      !shouldApplyMapsiteOpeningFit({
        isReady,
        mapWidth: mapSize.width,
        mapHeight: mapSize.height,
        pinEditorIdle: pinEditor.kind === "idle",
        openPinOnLoad,
        userMovedMap: userMovedMapRef.current,
        selectedPinId,
      })
    ) {
      return;
    }
    const next = openingViewport();
    beginFocusGuard();
    setViewport({ center: next.center, zoom: next.zoom });
    // Re-apply when the PIN set or measured map size changes, not on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isReady, pinEditor.kind, pinFitKey, useOpeningZoom, mapSize.width, mapSize.height]);

  // Ralf (Nov 27): "Show All" replaces the old "Switch PIN" picker. It closes
  // any open PIN card and fits every PIN on this Mapsite plus a 10 mile buffer.
  const showAllPins = useCallback(() => {
    setSelectedPinId(null);
    // Keep the opening fit from snapping back over the Show All camera.
    userMovedMapRef.current = true;
    const listingCardRight = listingCardRef.current
      ? Math.round(
          listingCardRef.current.getBoundingClientRect().right -
            (rootRef.current?.getBoundingClientRect().left ?? 0),
        )
      : 0;
    const fitAll = visiblePins.length > 1 ? viewportForMapsiteOverview : viewportForMapsiteShowAll;
    const next = fitAll({
      pins: visiblePins,
      fallbackCenter: { latitude: mapsite.lat, longitude: mapsite.lng },
      mapWidth: mapSize.width,
      mapHeight: mapSize.height,
      padding: mapsiteInitialFitPadding({
        mapWidth: mapSize.width,
        mapHeight: mapSize.height,
        listingRight: listingCardRight || undefined,
      }),
    });
    beginFocusGuard();
    setViewport({ center: next.center, zoom: next.zoom });
  }, [
    beginFocusGuard,
    mapSize.height,
    mapSize.width,
    mapsite.lat,
    mapsite.lng,
    setSelectedPinId,
    setViewport,
    userMovedMapRef,
    visiblePins,
  ]);

  // A click on the empty map asks for the overview, the same camera as Show All
  // on a multi-PIN Mapsite. A single-PIN Mapsite has no Show All button, and the
  // 10 mile Show All box is not its opening view, so it returns to the view it
  // loaded with (Arun, Dec 13).
  const returnToOpeningView = useCallback(() => {
    if (visiblePins.length > 1) {
      showAllPins();
      return;
    }
    setSelectedPinId(null);
    userMovedMapRef.current = true;
    const next = openingViewport();
    beginFocusGuard();
    setViewport({ center: next.center, zoom: next.zoom });
  }, [
    beginFocusGuard,
    openingViewport,
    setSelectedPinId,
    setViewport,
    showAllPins,
    userMovedMapRef,
    visiblePins.length,
  ]);
  // After a PIN is saved: close the Dashboard, show the success note, then
  // fit the whole map so every PIN shows (not only the Other PINs chip).
  const showAllPinsRef = useRef(showAllPins);
  showAllPinsRef.current = showAllPins;
  useEffect(() => {
    if (fitAllRequest === 0) return;
    const timer = window.setTimeout(() => showAllPinsRef.current(), 450);
    return () => window.clearTimeout(timer);
  }, [fitAllRequest]);
  useEffect(() => {
    if (!pinSavedNote) return;
    const timer = window.setTimeout(() => setPinSavedNote(null), 7000);
    return () => window.clearTimeout(timer);
  }, [pinSavedNote]);
  const handledOverviewRequestRef = useRef(0);
  useEffect(() => {
    if (overviewRequest === handledOverviewRequestRef.current) return;
    handledOverviewRequestRef.current = overviewRequest;
    returnToOpeningView();
  }, [overviewRequest, returnToOpeningView]);

  const bookHref =
    talisBookHref ||
    (typeof mapsite.teb_url === "string" && mapsite.teb_url.trim()
      ? mapsite.teb_url.trim()
      : hasTalisBook && mapsite.fast_code
        ? `${ROUTES.TALISBOOKS}/fast/${encodeURIComponent(
            mapsite.fast_code.trim().toLowerCase()
          )}`
        : null);

  const claimHref = useMemo(() => {
    const targetAudience = sourceAudience || audience;
    if (onboardingMode === "assisted") {
      const params = new URLSearchParams({
        audience: targetAudience,
        accountType: accountTypeForAudience(targetAudience),
      });
      if (sourceAudience) {
        params.set("sourceAudience", sourceAudience);
      }
      return `/talispros/build-mapsite?${params.toString()}`;
    }
    const params = new URLSearchParams({
      mapsiteId: mapsite.id,
      audience: targetAudience,
      accountType: accountTypeForAudience(targetAudience),
      returnTo: MAPSITE_APP_PATH,
    });
    return `/talispros/markets/claim-a-market?${params.toString()}`;
  }, [mapsite.id, audience, onboardingMode, sourceAudience]);
  // Claim Your Market™ from the owner's own Mapsite: registers a new market
  // for this account holder (no mapsiteId, so the claimed Mapsite is untouched).
  const ownerClaimMarketHref = useMemo(() => {
    const targetAudience = sourceAudience || audience;
    const params = new URLSearchParams({
      audience: targetAudience,
      accountType: accountTypeForAudience(targetAudience),
      returnTo: MAPSITE_APP_PATH,
    });
    return `/talispros/markets/claim-a-market?${params.toString()}`;
  }, [audience, sourceAudience]);
  // Claim Your Market was shown on an already-claimed Mapsite. Hide it there,
  // including Doug's page. Demonstration listings keep their own claim button.
  const showOwnerClaimMarket = false;
  const claimLabel =
    onboardingMode === "assisted"
      ? "Register Account now"
      : "Register Account now";
  // Paid Mapsites: agency logo on the solid partner card. Checkout stays
  // off the first-look map unless the visitor opens Activate or returns from checkout.
  const registrationCard =
    !isDemoListing && claimed && !paid && showExplicitPayment && !contractSigned ? (
      <PmcContractGateCard fastCode={mapsite.fast_code} compact={mobileOverlay} />
    ) : !isDemoListing && claimed && !paid && showExplicitPayment ? (
      <MapSitePaymentCard
        audience={audience}
        mapsiteId={mapsite.id}
        fastCode={mapsite.fast_code}
        requestId={requestId}
        planType={paymentPlanType}
        propertyAddress={mapsite.property_address}
        compact={mobileOverlay}
        checkoutStatus={checkoutStatus}
      />
    ) : null;

  return (
    <div className="relative flex h-dvh max-h-dvh w-screen flex-col overflow-hidden overscroll-none bg-neutral-900">
      {claimed && !personalHomeNav && !publicSite ? (
        <TalisUMktsHeader
          variant="claimed-mapsite"
          dashboardUnlocked={dashboardUnlocked}
          registerHref={ROUTES.TALISU_REGISTER}
          onOpenDashboard={openOwnerDashboard}
        />
      ) : null}
      {personalHomeNav ? (
        <PersonalHomeNav
          homeHref={personalHomeNav.homeHref}
          mapsiteHref={personalHomeNav.mapsiteHref}
          owner={personalHomeNav.owner ?? null}
          active="mapsite"
          variant="full"
          logout={ownerLogout}
        />
      ) : null}
      {isOwner ? (
        <MapSiteOwnerIdleLogout
          enabled
          fastCode={mapsite.fast_code}
          accountType={accountTypeSegment}
        />
      ) : null}
      <div
        ref={rootRef}
        data-map-opening={mapOpening}
        className="relative min-h-0 flex-1 overflow-hidden bg-neutral-900"
      >
        <MapEngineCanvas className="h-full w-full" />
        <MapSiteZoomControls
          top={mapAnchor.top + zoomTop}
          right={mapAnchor.right + 12}
          onUserZoom={() => {
            userMovedMapRef.current = true;
          }}
        />

        <div
          ref={sidebarStackRef}
          className={
            dashboardOpen || (mobileOverlay && selectedPinId)
              ? "hidden"
              : mobileOverlay
              ? "pointer-events-none absolute inset-0 z-20 p-3"
              : compact
                ? "pointer-events-none absolute inset-x-0 top-0 z-20 h-[min(52%,30rem)] p-3 sm:h-[min(48%,28rem)]"
              : "pointer-events-none absolute inset-0 z-20"
          }
        >
          <MapSiteListingSidebar
            mapsite={cardMapSite}
            listingCardRef={listingCardRef}
            compact={compact}
            mobileOverlay={mobileOverlay}
            onSelectListing={focusPinAndOpen}
            aboveCard={
              claimed ? (
                <>
                <MapSiteMarketPartnerCard
                  audience={audience}
                  mapsite={cardMapSite}
                  partnerImageUrl={branding.partnerImageUrl}
                  partnerName={branding.partnerName}
                  hasPhone={Boolean(clientCard?.hasPhone)}
                  hasEmail={Boolean(clientCard?.hasEmail)}
                  partnerTagline={branding.partnerTagline}
                  cardRef={listingCardRef}
                  paid={paid}
                  cardTitle={ownerCustomizations.cardTitle}
                  brandLogoUrl={mapsiteCardLogoUrl(branding.logoUrl, branding.overridden.logo)}
                  cardAddress={ownerCustomizations.cardAddress}
                  cardPhone={ownerCustomizations.cardPhone}
                  showAllPinCount={visiblePins.length}
                  onShowAll={showAllPins}
                  categoryOptions={totalPinCount > 1 ? categoryOptions : undefined}
                  activeCategory={categoryFilter}
                  onCategoryChange={(category) => {
                    setSelectedPinId(null);
                    onCategoryFilterChange(category);
                  }}
                  categoryEmpty={Boolean(categoryFilter) && visiblePins.length === 0}
                  isOwner={isOwner}
                  accountTypeSegment={accountTypeSegment}
                  onAddPin={canManageDashboard ? openOwnerDashboard : undefined}
                  addPinLocked={canManageDashboard ? !dashboardManageable : false}
                  footerActions={!personalHomeNav ? ownerLogoutOnLight : null}
                />
                </>
              ) : null
            }
            belowCard={registrationCard}
            afterCard={belowWriteUp}
          />
        </div>

        {pinSavedNote && !dashboardOpen ? (
          <div
            role="status"
            data-testid="mapsite-pin-saved"
            className="pointer-events-auto absolute left-1/2 top-3 z-40 flex w-[min(92vw,26rem)] -translate-x-1/2 items-start gap-2.5 rounded-2xl bg-white/95 px-4 py-3 text-neutral-900 shadow-[0_8px_24px_rgba(0,0,0,0.28)] ring-1 ring-black/10"
          >
            <span
              aria-hidden
              className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-[13px] font-bold text-white"
            >
              ✓
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-semibold">
                {t.mapsite.pinDashboard.savedTitle}
              </span>
              <span className="block text-[13px] leading-snug text-neutral-700">
                {fmt(t.mapsite.pinDashboard.savedBody, {
                  label: pinSavedNote.label || t.mapsite.popup.pinnedLocation,
                  count: visiblePins.length,
                })}
              </span>
            </span>
            <button
              type="button"
              onClick={() => setPinSavedNote(null)}
              aria-label={t.mapsite.close}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-[15px] leading-none text-neutral-700 hover:bg-neutral-200"
            >
              ×
            </button>
          </div>
        ) : null}

        {isDemoListing ? (
          <div className="pointer-events-none absolute bottom-3 right-3 z-30 flex flex-col items-end justify-end sm:bottom-4 sm:right-4">
            <div className="pointer-events-auto max-h-[min(70vh,36rem)] overflow-y-auto">
              <DemoClaimMarketButton
                mapsiteId={mapsite.id}
                suggestedFullName={mapsite.agent_name}
                align="end"
              />
            </div>
          </div>
        ) : null}

        {showOwnerClaimMarket && !dashboardOpen ? (
          <div
            className="pointer-events-none absolute bottom-3 right-3 z-30 flex flex-col items-end justify-end sm:bottom-4 sm:right-4"
            data-testid="mapsite-owner-claim-market"
          >
            <a
              href={ownerClaimMarketHref}
              className="pointer-events-auto inline-flex min-h-10 items-center justify-center rounded-xl bg-[var(--talis-nav-blue)] px-4 py-2 text-sm font-medium text-white no-underline shadow-[0_6px_14px_rgba(4,107,217,0.3)] transition hover:bg-[var(--talis-nav-blue-hover)] hover:text-white"
            >
              Claim Your Market™
            </a>
          </div>
        ) : null}

        {dashboardPanel && dashboardManageable ? (
          <MapSiteOwnerDashboard
            fastCode={mapsite.fast_code || ""}
            section={dashboardPanel}
            onSection={(next) => openDashboardSection(next)}
            onBack={backDashboard}
            onClose={closeDashboardPanel}
            onRestore={restoreDashboard}
            showMap={dashboardPanel === "pins"}
            showUpgradeTab={canUpgradeToRoot}
          >
            {dashboardPanel === "upgrade" ? (
              <MapSiteUpgradeToRootPanel fastCode={mapsite.fast_code || ""} />
            ) : null}
            {dashboardPanel === "pins" ? (
              <MapSitePinDashboard
                key={`pins-${dashboardRestoreKey}`}
                open
                mapsiteId={mapsite.id}
                fastCode={mapsite.fast_code || ""}
                accountTypeSegment={accountTypeSegment}
                accountLevel={pinAccountLevelForAccountType(accountType)}
                dashboard={pinDashboard}
                categoryOptions={categoryOptions}
                editor={pinEditor}
                checkoutStatus={pinCheckoutStatus}
                onClose={closeDashboardPanel}
                onDashboardChange={onPinDashboardChange}
                onEditorChange={onPinEditorChange}
                onPinSaved={(label) => {
                  closeDashboardPanel();
                  setPinSavedNote({ label });
                  setFitAllRequest((n) => n + 1);
                }}
                mainPinAddress={mapsite.property_address}
                mainPinPhotoUrl={mapsite.pin_photo_url ?? null}
                mainPinCaption={mapsite.pin_caption ?? null}
                onMainPinDetailsChange={onMainPinDetailsChange}
                onEditHomePin={
                  onEditHomePin
                    ? () => {
                        closeDashboardPanel();
                        onEditHomePin();
                      }
                    : undefined
                }
              />
            ) : null}
            {dashboardPanel === "links" ? (
              <MapSiteListingLinksEditor
                key={`links-${dashboardRestoreKey}`}
                mapsiteId={mapsite.id}
                fastCode={mapsite.fast_code || ""}
                initialListingUrl={listingUrl || null}
                initialPresentation={cardMapSite.main_pin_presentation ?? mapsite.main_pin_presentation ?? null}
                onOpenSection={(next) => openDashboardSection(next)}
                onSaved={(url) => setListingUrl(url ?? "")}
                extraPins={pinDashboard.pins.map((pin) => ({
                  id: pin.id,
                  label: pin.label,
                  listingUrl: pin.listingUrl ?? null,
                  presentation: pin.presentation ?? null,
                }))}
                onExtraPinUrlSaved={(pinId, url, presentation) =>
                  onPinDashboardChange({
                    ...pinDashboard,
                    pins: pinDashboard.pins.map((pin) =>
                      pin.id === pinId
                        ? { ...pin, listingUrl: url ?? null, presentation: presentation ?? pin.presentation }
                        : pin,
                    ),
                  })
                }
              />
            ) : null}
            {dashboardPanel === "branding" ? (
              <MapSiteLogoImageEditor
                key={`branding-${dashboardRestoreKey}`}
                mapsiteId={mapsite.id}
                fastCode={mapsite.fast_code || ""}
                currentLogoUrl={mapsiteAgencyLogoUrl(branding.logoUrl)}
                currentPartnerImageUrl={branding.partnerImageUrl}
                defaultLogoUrl={mapsiteAgencyLogoUrl(mapsite.logo_url)}
                defaultPartnerImageUrl={defaultPartnerImage}
                defaultPartnerName={defaultPartnerName}
                defaultPartnerTagline={DEFAULT_MAPSITE_PARTNER_TAGLINE}
                defaultCardTitle={mapsiteAgencyDisplayName(mapsite.logo_url, mapsite.agency_name)}
                defaultCardAddress={mapsite.property_address?.trim() || ""}
                customizations={ownerCustomizations}
                onClose={closeDashboardPanel}
                onSaved={setOwnerCustomizations}
              />
            ) : null}
            {dashboardPanel === "ebooks" ? (
              <MapSiteEbookEditorPanel
                key={`ebooks-${dashboardRestoreKey}`}
                mapsiteId={mapsite.id}
                fastCode={mapsite.fast_code || ""}
                onClose={closeDashboardPanel}
              />
            ) : null}
            {dashboardPanel === "categories" ? (
              <MapSiteCategoryEditor
                key={`categories-${dashboardRestoreKey}`}
                mapsiteId={mapsite.id}
                fastCode={mapsite.fast_code || ""}
                context={rootContext}
                onClose={closeDashboardPanel}
                onContextChange={onRootContextChange}
              />
            ) : null}
            {dashboardPanel === "partners" ? (
              <MapSitePartnerPanel
                key={`partners-${dashboardRestoreKey}`}
                mapsiteId={mapsite.id}
                fastCode={mapsite.fast_code || ""}
                context={rootContext}
                onClose={closeDashboardPanel}
                onContextChange={onRootContextChange}
              />
            ) : null}
            {dashboardPanel === "bookshelf" ? (
              <MapSiteBookshelfEditor
                key={`bookshelf-${dashboardRestoreKey}`}
                mapsiteId={mapsite.id}
                fastCode={mapsite.fast_code || ""}
                onClose={closeDashboardPanel}
              />
            ) : null}
          </MapSiteOwnerDashboard>
        ) : null}

        {visiblePins.some((pin) => pin.id === selectedPinId) && !dashboardOpen ? (
          <>
            <MapSitePropertyPopup
              mapsite={cardMapSite}
              pinCard={(() => {
                const extra = pinDashboard.pins.find((pin) => pin.id === selectedPinId);
                if (!extra) return null;
                const copy = additionalPinCardCopy(extra);
                return {
                  title: copy.untitled ? t.mapsite.popup.pinnedLocation : copy.title,
                  detail: copy.detail,
                };
              })()}
              claimHref={claimHref}
              claimLabel={claimLabel}
              genericOnboardingCard={!claimed}
              accountType={accountType}
              onboardingPhase={onboardingPhase}
              talisBookHref={bookHref}
              canBuyAdditionalPins={dashboardManageable}
              onOpenAdditionalPins={openOwnerDashboard}
              alignTop={alignTop}
              centerX={popupCenterX}
              cardHeight={expandedCardHeight}
              compact={compact}
              extraPinTeb={(() => {
                const extra = pinDashboard.pins.find((pin) => pin.id === selectedPinId);
                return extra ? { tebHref: extra.tebHref ?? null } : null;
              })()}
              newEbookHref={
                dashboardManageable && mapsite.fast_code && selectedPinId
                  ? (() => {
                      const code = mapsite.fast_code.trim().toLowerCase();
                      const back = `/map/${encodeURIComponent(code)}?pin=${encodeURIComponent(selectedPinId)}`;
                      return pinDashboard.pins.some((pin) => pin.id === selectedPinId)
                        ? ownerPinEbookCreatePath(code, selectedPinId, back)
                        : ownerEbookUploadPath(code, back);
                    })()
                  : null
              }
              canManageFlags={dashboardManageable}
              listingUrl={listingUrl || null}
              extraPinId={(() => {
                if (!selectedPinId || selectedPinId === mapsite.id) return null;
                return selectedPinId;
              })()}
              pinPhotoUrl={(() => {
                const extra = pinDashboard.pins.find((pin) => pin.id === selectedPinId);
                if (extra) return extra.photoUrl ?? null;
                return selectedPinId === mapsite.id ? (cardMapSite.pin_photo_url ?? null) : null;
              })()}
              pinCaption={(() => {
                const extra = pinDashboard.pins.find((pin) => pin.id === selectedPinId);
                if (extra) return extra.caption ?? null;
                return selectedPinId === mapsite.id ? (cardMapSite.pin_caption ?? null) : null;
              })()}
              extraPinListingUrl={(() => {
                const extra = pinDashboard.pins.find((pin) => pin.id === selectedPinId);
                if (extra) return extra.listingUrl ?? null;
                // A partner PIN from another Mapsite never shows this Mapsite's URL.
                return selectedPinId && selectedPinId !== mapsite.id ? "" : null;
              })()}
              mainPinPresentation={cardMapSite.main_pin_presentation ?? mapsite.main_pin_presentation ?? null}
              extraPinPresentation={(() => {
                const extra = pinDashboard.pins.find((pin) => pin.id === selectedPinId);
                return extra ? extra.presentation ?? null : null;
              })()}
              onListingUrlSaved={(url, pinId, presentation) => {
                if (pinId) {
                  onPinDashboardChange({
                    ...pinDashboard,
                    pins: pinDashboard.pins.map((pin) =>
                      pin.id === pinId
                        ? { ...pin, listingUrl: url ?? null, presentation: presentation ?? pin.presentation }
                        : pin,
                    ),
                  });
                  return;
                }
                setListingUrl(url ?? "");
              }}
              onClose={() => setSelectedPinId(null)}
            />
            <MapSitePinShortcuts
              pins={visiblePins}
              selectedPinId={selectedPinId}
              onPick={setSelectedPinId}
              onShowAll={compact ? showAllPins : undefined}
            />
            <MapSiteStartHereOverlay
              mapsiteId={mapsite.id}
              fastCode={mapsite.fast_code}
              accountType={audience}
              requestId={requestId}
              tipTop={alignTop}
              centerX={popupCenterX}
              enabled={showStartHere && onboardingPhase === "ACTIVE"}
            />
          </>
        ) : null}
      </div>
    </div>
  );
}
