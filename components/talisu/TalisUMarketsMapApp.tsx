"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
} from "react";
import dynamic from "next/dynamic";
import MapEngineFitBounds from "@/components/talismaps/map-engine/MapEngineFitBounds";
import {
  MapEngineProvider,
  useMapEngine,
} from "@/components/talismaps/map-engine/MapEngineProvider";
import {
  TALISU_MKTS_DO_MORE_PIN_SIZE,
  TALISU_MKTS_FIT_PADDING,
  TALISU_MKTS_MARKET_PIN_SIZE,
  TALISU_MKTS_PINS,
  localizeTalisUMktsPins,
  TALISU_MKTS_VIEWPORT,
  talisuMktsToEnginePins,
  type TalisUMktsPin,
} from "@/lib/talisu/markets-pins";
import {
  TALISU_US_MKTS_PINS,
  TALISU_US_MKTS_VIEWPORT,
  localizeTalisUUsMktsPins,
  talisuUsMktsToEnginePins,
} from "@/lib/talisu/us-markets-pins";
import {
  computeMktsPhonePinCardOverlay,
  computeMktsPinCardPlacement,
  MKTS_PIN_CARD_EST_HEIGHT_PX,
  MKTS_PIN_CARD_MAX_WIDTH_PX,
  MKTS_PIN_CARD_PHONE_MAX_WIDTH_PX,
  type MktsPinCardPlacement,
} from "@/lib/talisu/mkts-pin-card-layout";
import { cameraCenterForScreenOffset } from "@/lib/talismaps/map-engine/pin-focus-camera";
import {
  fitMktsViewport,
  spreadMktsPins,
  TALISU_MKTS_MOBILE_DO_MORE_PIN_SIZE,
  TALISU_MKTS_MOBILE_MARKET_PIN_SIZE,
  TALISU_MKTS_MOBILE_MAX_WIDTH_PX,
} from "@/lib/talisu/mkts-mobile-layout";
import type { MapBoundaryGeoJson, MapEnginePin, MapViewport } from "@/lib/talismaps/map-engine/types";
import TalisUMarketsPinCard from "./TalisUMarketsPinCard";
import TalisUMarketsSidebar from "./TalisUMarketsSidebar";
import { HomeMarketZoomControls } from "@/components/talispros/home-market/HomeMarketMap";
import { useT } from "@/lib/i18n/client";
import { marketsBoundaryGeoJsonUrl } from "@/lib/talisu/markets-boundaries";

const MARKETS_VIEWPORT_KEY = "tsplits-markets-viewport";

function marketsViewportKey(region: MarketsRegion): string {
  return `${MARKETS_VIEWPORT_KEY}:${region}`;
}

function readSavedMarketsViewport(region: MarketsRegion): MapViewport | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(marketsViewportKey(region));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as MapViewport;
    if (
      typeof parsed?.zoom !== "number" ||
      typeof parsed?.center?.latitude !== "number" ||
      typeof parsed?.center?.longitude !== "number"
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeSavedMarketsViewport(region: MarketsRegion, viewport: MapViewport) {
  try {
    window.sessionStorage.setItem(marketsViewportKey(region), JSON.stringify(viewport));
  } catch {
    // Ignore private-mode storage failures.
  }
}

const MapEngineCanvas = dynamic(
  () => import("@/components/talismaps/map-engine/MapEngineCanvas"),
  {
    ssr: false,
    loading: () => <div className="h-full w-full animate-pulse bg-[#e7eef6]" aria-hidden />,
  },
);

const FOCUS_GESTURE_GUARD_MS = 900;
/** Retry window while Google overlays settle after a camera move. */
const PIN_ANCHOR_POLL_MS = 800;

/** "unknown" until hydrated so neither layout's fit runs with the wrong size. */
function useMktsLayout(): "unknown" | "mobile" | "desktop" {
  const [layout, setLayout] = useState<"unknown" | "mobile" | "desktop">(
    "unknown",
  );
  useEffect(() => {
    const query = window.matchMedia(
      `(max-width: ${TALISU_MKTS_MOBILE_MAX_WIDTH_PX}px)`,
    );
    const sync = () => setLayout(query.matches ? "mobile" : "desktop");
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);
  return layout;
}

/** "ca" = Canada Markets (/talisu/mkts); "us" = USA Markets (/talisu/mkts/usa). */
export type MarketsRegion = "ca" | "us";

export default function TalisUMarketsMapApp({
  region = "ca",
}: {
  region?: MarketsRegion;
} = {}) {
  const usa = region === "us";
  const layout = useMktsLayout();
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);
  const [fitGate, setFitGate] = useState<"wait" | "fit" | "skip">("wait");
  useEffect(() => {
    setFitGate(readSavedMarketsViewport(region) ? "skip" : "fit");
  }, [region]);
  const focusingRef = useRef(false);
  const focusTimerRef = useRef<number | null>(null);
  /** Sidebar (or other) focus asked for a camera move; map clicks do not. */
  const recenterOnSelectRef = useRef(false);
  const t = useT();
  // Do More maps show only the flag market pins. The Talishouse™ Modular
  // Spaces logo pin is left off both maps, desktop and mobile (Arun, Dec 13).
  // Its data stays in the pin lists because Home Market reads it from there.
  const pins = useMemo<readonly TalisUMktsPin[]>(
    () =>
      (usa
        ? localizeTalisUUsMktsPins(TALISU_US_MKTS_PINS, t.markets)
        : localizeTalisUMktsPins(TALISU_MKTS_PINS, t.markets)
      ).filter((pin) => pin.kind === "market"),
    [t, usa],
  );
  // Engine pins keep the first-render labels (map re-init is avoided on switch).
  const enginePins = useMemo(
    () => (usa ? talisuUsMktsToEnginePins(pins) : talisuMktsToEnginePins(pins)),
    [pins, usa],
  );
  const fitCoordinates = useMemo(
    () =>
      pins
        .filter((pin) => pin.showOnMap)
        .map((pin) => ({ latitude: pin.latitude, longitude: pin.longitude })),
    [pins],
  );
  const fitPadding = useMemo(
    () => ({
      top: TALISU_MKTS_FIT_PADDING.top,
      right: TALISU_MKTS_FIT_PADDING.right,
      bottom: TALISU_MKTS_FIT_PADDING.bottom,
      left: TALISU_MKTS_FIT_PADDING.left,
    }),
    [],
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
    setSelectedPinId(null);
  }, []);

  return (
    <MapEngineProvider
      providerId="google-maps"
      initialPins={enginePins}
      initialViewport={usa ? TALISU_US_MKTS_VIEWPORT : TALISU_MKTS_VIEWPORT}
      selectedPinId={selectedPinId}
      draggablePinIds={[]}
      onPinSelect={(pinId) => {
        // Map click: open the card on the pin where it is — do not shove the
        // camera (that made the pin appear to follow a fixed card).
        recenterOnSelectRef.current = false;
        setSelectedPinId(pinId);
      }}
      onMapClick={() => dismissIfUserGesture()}
      onMapDragStart={dismissIfUserGesture}
      onMapZoom={dismissIfUserGesture}
      basemapView="satellite"
      scrollZoom
      preserveViewport
    >
      {/* Desktop: unchanged Google fitBounds with the sidebar inset.
          Phones: MarketsChrome fits to the container's real size instead. */}
      {layout === "desktop" && fitGate !== "wait" ? (
        <MapEngineFitBounds coordinates={fitCoordinates} padding={fitPadding} skip={fitGate === "skip"} />
      ) : null}
      <MarketsChrome
        region={region}
        mobile={layout === "mobile"}
        basePins={enginePins}
        fitCoordinates={fitCoordinates}
        pins={pins}
        footer={usa ? t.markets.us.footer : t.markets.footer}
        selectedPinId={selectedPinId}
        setSelectedPinId={setSelectedPinId}
        beginFocusGuard={beginFocusGuard}
        recenterOnSelectRef={recenterOnSelectRef}
      />
    </MapEngineProvider>
  );
}

function MarketsChrome({
  region,
  mobile,
  basePins,
  fitCoordinates,
  pins,
  footer,
  selectedPinId,
  setSelectedPinId,
  beginFocusGuard,
  recenterOnSelectRef,
}: {
  region: MarketsRegion;
  mobile: boolean;
  basePins: MapEnginePin[];
  fitCoordinates: { latitude: number; longitude: number }[];
  pins: readonly TalisUMktsPin[];
  footer: string;
  selectedPinId: string | null;
  setSelectedPinId: (id: string | null) => void;
  beginFocusGuard: () => void;
  recenterOnSelectRef: MutableRefObject<boolean>;
}) {
  const {
    setViewport,
    setPins,
    setCameraOptions,
    setBoundaryOverlay,
    isReady,
    viewport,
    pins: enginePins,
  } = useMapEngine();
  const lastFocusedRef = useRef<string | null>(null);
  const mapRootRef = useRef<HTMLDivElement>(null);

  // ── Phones: fill the map, fit Canada to the real container size, no wrap,
  // smaller pins nudged apart so none overlap. Desktop never runs this. ──
  const cameraOptionsSetRef = useRef(false);
  const lastFitRef = useRef<{
    zoom: number;
    width: number;
    height: number;
  } | null>(null);
  const wasMobilePinsRef = useRef(false);
  const viewportZoomRef = useRef(viewport.zoom);
  const selectedPinIdRef = useRef(selectedPinId);
  useEffect(() => {
    viewportZoomRef.current = viewport.zoom;
    selectedPinIdRef.current = selectedPinId;
  }, [viewport.zoom, selectedPinId]);

  useEffect(() => {
    if (!isReady) return;
    let cancelled = false;
    const url = marketsBoundaryGeoJsonUrl(region);
    void fetch(url)
      .then((response) => {
        if (!response.ok) throw new Error("boundary fetch failed");
        return response.json() as Promise<MapBoundaryGeoJson>;
      })
      .then((geojson) => {
        if (!cancelled) setBoundaryOverlay(geojson);
      })
      .catch(() => {
        if (!cancelled) setBoundaryOverlay(null);
      });
    return () => {
      cancelled = true;
      setBoundaryOverlay(null);
    };
  }, [isReady, region, setBoundaryOverlay]);

  useEffect(() => {
    if (!isReady) return;
    if (mobile) {
      setCameraOptions({ fractionalZoom: true, restrictToWorld: true });
      cameraOptionsSetRef.current = true;
    } else if (cameraOptionsSetRef.current) {
      setCameraOptions({ fractionalZoom: false, restrictToWorld: false });
      cameraOptionsSetRef.current = false;
    }
  }, [isReady, mobile, setCameraOptions]);

  useEffect(() => {
    if (!isReady || !mobile) {
      lastFitRef.current = null;
      return;
    }
    const root = mapRootRef.current;
    if (!root) return;
    const refit = (force: boolean) => {
      const { width, height } = root.getBoundingClientRect();
      if (width < 50 || height < 50) return;
      const last = lastFitRef.current;
      if (!force && last) {
        const widthChanged = Math.abs(last.width - width) > 1;
        const heightChanged = Math.abs(last.height - height) > 1;
        if (!widthChanged && !heightChanged) return;
        // Height-only changes (Safari toolbar) keep a user's own pan/zoom.
        const userMoved =
          Math.abs(viewportZoomRef.current - last.zoom) > 0.01 ||
          selectedPinIdRef.current != null;
        if (!widthChanged && userMoved) return;
      }
      const fit = fitMktsViewport(fitCoordinates, width, height);
      if (!fit) return;
      lastFitRef.current = { zoom: fit.zoom, width, height };
      setViewport(fit);
    };
    const raf = window.requestAnimationFrame(() => refit(true));
    const observer = new ResizeObserver(() => refit(false));
    observer.observe(root);
    const onOrientation = () => window.setTimeout(() => refit(true), 250);
    window.addEventListener("orientationchange", onOrientation);
    return () => {
      window.cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener("orientationchange", onOrientation);
    };
  }, [isReady, mobile, fitCoordinates, setViewport]);

  const restoredRef = useRef(false);
  useEffect(() => {
    if (!isReady) return;
    if (!restoredRef.current) {
      restoredRef.current = true;
      const saved = readSavedMarketsViewport(region);
      if (saved) {
        setViewport(saved);
        return;
      }
    }
    writeSavedMarketsViewport(region, viewport);
  }, [isReady, region, viewport, setViewport]);

  const zoomKey = Math.round(viewport.zoom * 10) / 10;
  const spreadPins = useMemo(() => {
    if (!mobile) return null;
    const sized = basePins.map((pin) => ({
      pin,
      size:
        pin.metadata?.pinSize === TALISU_MKTS_DO_MORE_PIN_SIZE
          ? TALISU_MKTS_MOBILE_DO_MORE_PIN_SIZE
          : TALISU_MKTS_MOBILE_MARKET_PIN_SIZE,
    }));
    const spread = spreadMktsPins(
      sized.map(({ pin, size }) => ({
        id: pin.id,
        latitude: pin.latitude,
        longitude: pin.longitude,
        size,
      })),
      zoomKey,
    );
    return sized.map(({ pin, size }) => ({
      ...pin,
      ...(spread.get(pin.id) ?? {}),
      metadata: { ...pin.metadata, pinSize: size },
    }));
  }, [mobile, basePins, zoomKey]);

  useEffect(() => {
    if (spreadPins) {
      wasMobilePinsRef.current = true;
      // Also re-applies if the provider reset pins (e.g. locale switch).
      if (enginePins !== spreadPins) setPins(spreadPins);
      return;
    }
    if (wasMobilePinsRef.current) {
      wasMobilePinsRef.current = false;
      setPins(basePins);
    }
  }, [spreadPins, enginePins, basePins, setPins]);
  const cardBodyRef = useRef<HTMLDivElement>(null);
  const [placement, setPlacement] = useState<MktsPinCardPlacement | null>(null);
  const [cardHeight, setCardHeight] = useState(MKTS_PIN_CARD_EST_HEIGHT_PX);
  const [phoneOverlay, setPhoneOverlay] = useState(false);
  const phoneCameraKeyRef = useRef<string | null>(null);

  useEffect(() => {
    const syncPhone = () => {
      setPhoneOverlay(window.innerWidth <= MKTS_PIN_CARD_PHONE_MAX_WIDTH_PX);
    };
    syncPhone();
    window.addEventListener("resize", syncPhone);
    return () => window.removeEventListener("resize", syncPhone);
  }, []);

  const selectedPin = useMemo(
    () => pins.find((pin) => pin.id === selectedPinId) ?? null,
    [pins, selectedPinId],
  );

  useEffect(() => {
    setPlacement(null);
    phoneCameraKeyRef.current = null;
  }, [selectedPinId]);

  const focusPin = useCallback(
    (pinId: string) => {
      const pin = pins.find((item) => item.id === pinId);
      if (!pin) return;
      beginFocusGuard();
      lastFocusedRef.current = pinId;
      recenterOnSelectRef.current = true;
      setViewport({
        center: { latitude: pin.latitude, longitude: pin.longitude },
        zoom: pin.mapZoom,
      });
      setSelectedPinId(pinId);
    },
    [pins, beginFocusGuard, recenterOnSelectRef, setSelectedPinId, setViewport],
  );

  useEffect(() => {
    if (!selectedPinId) {
      lastFocusedRef.current = null;
      return;
    }
    if (lastFocusedRef.current === selectedPinId) return;
    if (!recenterOnSelectRef.current) {
      // Map click already left the pin in place.
      lastFocusedRef.current = selectedPinId;
      return;
    }
    const pin = pins.find((item) => item.id === selectedPinId);
    if (!pin) return;
    beginFocusGuard();
    setViewport({
      center: { latitude: pin.latitude, longitude: pin.longitude },
      zoom: pin.mapZoom,
    });
    lastFocusedRef.current = selectedPinId;
    recenterOnSelectRef.current = false;
  }, [pins, selectedPinId, beginFocusGuard, recenterOnSelectRef, setViewport]);

  const syncPlacement = useCallback(() => {
    const root = mapRootRef.current;
    if (!root || !selectedPin) return;

    const rootRect = root.getBoundingClientRect();
    const marker =
      root.querySelector<HTMLElement>(".talismaps-pin-icon--highlighted") ??
      root
        .querySelector<HTMLElement>(".talismaps-pin--selected")
        ?.closest(".talismaps-pin-icon") ??
      null;

    let pinX = rootRect.width / 2;
    let pinY = rootRect.height / 2;
    if (marker) {
      const markerRect = marker.getBoundingClientRect();
      pinX = markerRect.left + markerRect.width / 2 - rootRect.left;
      pinY = markerRect.top + markerRect.height / 2 - rootRect.top;
    }

    const pinRadius =
      (selectedPin.kind === "do-more"
        ? mobile
          ? TALISU_MKTS_MOBILE_DO_MORE_PIN_SIZE
          : TALISU_MKTS_DO_MORE_PIN_SIZE
        : mobile
          ? TALISU_MKTS_MOBILE_MARKET_PIN_SIZE
          : TALISU_MKTS_MARKET_PIN_SIZE) / 2;

    const measuredHeight =
      cardBodyRef.current?.getBoundingClientRect().height ?? cardHeight;
    if (measuredHeight > 0 && Math.abs(measuredHeight - cardHeight) > 1) {
      setCardHeight(measuredHeight);
    }

    const cardWidth = Math.min(MKTS_PIN_CARD_MAX_WIDTH_PX, rootRect.width * 0.92);
    const bodyHeight = measuredHeight > 0 ? measuredHeight : cardHeight;
    const phone = rootRect.width <= MKTS_PIN_CARD_PHONE_MAX_WIDTH_PX;

    if (phone) {
      const overlay = computeMktsPhonePinCardOverlay({
        rootWidth: rootRect.width,
        rootHeight: rootRect.height,
        cardWidth,
        cardHeight: bodyHeight,
        pinRadius,
      });
      setPlacement((prev) =>
        prev &&
        prev.left === overlay.left &&
        prev.top === overlay.top &&
        prev.placement === overlay.placement
          ? prev
          : overlay,
      );
      const livePin =
        enginePins.find((pin) => pin.id === selectedPin.id) ?? selectedPin;
      const cameraKey = `${selectedPin.id}|${viewport.zoom}|${overlay.pinOffsetY}|${Math.round(rootRect.height)}`;
      if (phoneCameraKeyRef.current !== cameraKey) {
        phoneCameraKeyRef.current = cameraKey;
        beginFocusGuard();
        setViewport({
          center: cameraCenterForScreenOffset(
            { latitude: livePin.latitude, longitude: livePin.longitude },
            viewport.zoom,
            { x: 0, y: overlay.pinOffsetY },
          ),
          zoom: viewport.zoom,
        });
      }
      return;
    }

    phoneCameraKeyRef.current = null;
    const next = computeMktsPinCardPlacement({
      pinX,
      pinY,
      rootWidth: rootRect.width,
      rootHeight: rootRect.height,
      cardWidth,
      cardHeight: bodyHeight,
      pinRadius,
    });

    setPlacement((prev) =>
      prev &&
      prev.left === next.left &&
      prev.top === next.top &&
      prev.placement === next.placement
        ? prev
        : next,
    );
  }, [selectedPin, cardHeight, mobile, viewport.zoom, beginFocusGuard, setViewport, enginePins]);

  useEffect(() => {
    if (!selectedPinId) return;
    const root = mapRootRef.current;
    if (!root) return;

    let cancelled = false;
    let raf = 0;
    const started = performance.now();

    const tick = () => {
      if (cancelled) return;
      syncPlacement();
      if (performance.now() - started < PIN_ANCHOR_POLL_MS) {
        raf = window.requestAnimationFrame(tick);
      }
    };
    raf = window.requestAnimationFrame(tick);

    const observer = new ResizeObserver(() => syncPlacement());
    observer.observe(root);
    window.addEventListener("resize", syncPlacement);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener("resize", syncPlacement);
    };
  }, [selectedPinId, syncPlacement]);

  useEffect(() => {
    if (!selectedPinId || !placement) return;
    const body = cardBodyRef.current;
    if (!body) return;
    const observer = new ResizeObserver(() => syncPlacement());
    observer.observe(body);
    return () => observer.disconnect();
  }, [selectedPinId, placement, syncPlacement]);

  return (
    <div className="relative flex min-h-0 flex-1 flex-col bg-neutral-900">
      <div className="relative flex flex-col lg:min-h-0 lg:flex-1">
        <div
          ref={mapRootRef}
          className={
            phoneOverlay && selectedPinId
              ? "relative h-[calc(100dvh-3.75rem)] min-h-[28rem] shrink-0 overflow-hidden lg:h-auto lg:min-h-0 lg:flex-1"
              : "relative h-[58dvh] min-h-[18rem] shrink-0 overflow-hidden lg:h-auto lg:min-h-0 lg:flex-1"
          }
          data-phone-pin-overlay={phoneOverlay && selectedPinId ? "true" : "false"}
        >
          <MapEngineCanvas className="h-full w-full" />
          <HomeMarketZoomControls resetCoordinates={fitCoordinates} />

          {selectedPin && placement ? (
            <TalisUMarketsPinCard
              pin={selectedPin}
              onClose={() => setSelectedPinId(null)}
              left={placement.left}
              top={placement.top}
              placement={placement.placement}
              cardBodyRef={cardBodyRef}
            />
          ) : null}
        </div>

        {/* lg+: floats over the map (top-left). Phones: stacks below the map. */}
        <TalisUMarketsSidebar
          region={region}
          pins={pins}
          selectedPinId={selectedPinId}
          onSelectPin={focusPin}
        />
      </div>

      <footer className="shrink-0 border-t border-black/10 bg-white px-4 py-3 text-center text-[14px] leading-snug text-neutral-700 sm:px-6 sm:text-[15px]">
        {footer}
      </footer>
    </div>
  );
}
