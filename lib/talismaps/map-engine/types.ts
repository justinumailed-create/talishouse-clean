export type MapProviderId = "google-maps" | "maplibre" | "mapbox" | "esri";

/**
 * Provider-agnostic map visual / style mode.
 * Providers translate these into Google map types or MapLibre style URLs.
 * Never pass vendor SDK types across this boundary.
 */
export type MapBasemapView =
  | "satellite"
  | "street"
  | "terrain"
  | "light"
  | "dark";

export type MapBasemapViewAvailability = "available" | "future" | "unavailable";

export interface MapBasemapViewOption {
  id: MapBasemapView;
  label: string;
  description: string;
  availability: MapBasemapViewAvailability;
}

export interface MapCoordinates {
  latitude: number;
  longitude: number;
}

/** Padding for fitBounds — number (uniform) or per-edge inset in CSS pixels. */
export type MapFitPadding =
  | number
  | { top?: number; right?: number; bottom?: number; left?: number };

export interface MapViewport {
  center: MapCoordinates;
  zoom: number;
}

export interface MapEnginePin {
  id: string;
  latitude: number;
  longitude: number;
  label?: string;
  color?: string;
  featured?: boolean;
  metadata?: Record<string, unknown>;
}

export interface MapMountOptions {
  center: MapCoordinates;
  zoom: number;
  pins?: MapEnginePin[];
  selectedPinId?: string | null;
  draggablePinIds?: string[];
  /** Preferred visual mode — providers map this to their own styles/tiles. */
  basemapView?: MapBasemapView;
  /**
   * Keep the map center fixed on `center` (zoom allowed, pan disabled).
   * Used by Mapsite so the pin stays under the floating card pointer.
   */
  lockCenter?: boolean;
  /**
   * When `lockCenter` is set, place the locked lat/lng at
   * `(viewportCenterX + x, viewportCenterY + y)` instead of dead center.
   * Used so the pin tracks a shifted popup tip on responsive layouts.
   */
  lockCenterOffset?: { x: number; y: number };
  /**
   * When false, pan / zoom / drag / scroll-wheel are disabled. Pin markers
   * stay clickable. Defaults to true.
   */
  interactive?: boolean;
  /**
   * Wheel / trackpad zoom. Defaults to true. Set false on overlay maps
   * (Mapsite) so page/sidebar scroll does not accidentally zoom the map.
   */
  scrollZoom?: boolean;
  /**
   * Keep the mounted center/zoom. Skip auto fit-to-pins on mount so a
   * caller-supplied zoom (e.g. Mapsite build-time `mapZoom`) is honored.
   */
  preserveViewport?: boolean;
  /**
   * Abort in-flight mounts (React Strict Mode remounts).
   * When aborted, the provider must not clear a container owned by a newer mount.
   */
  signal?: AbortSignal;
}

export type MapEngineEvent =
  | "viewportchange"
  | "pinclick"
  | "mapclick"
  | "pindrag"
  | "pindragstart"
  | "mapdragstart"
  | "mapzoom";

export interface MapViewportChangeEvent {
  viewport: MapViewport;
}

export interface MapPinClickEvent {
  pinId: string;
}

export interface MapMapClickEvent {
  coordinates: MapCoordinates;
}

export interface MapPinDragEvent {
  pinId: string;
  coordinates: MapCoordinates;
}

export interface MapPinDragStartEvent {
  pinId: string;
}

export type MapEngineEventPayload =
  | MapViewportChangeEvent
  | MapPinClickEvent
  | MapMapClickEvent
  | MapPinDragEvent
  | MapPinDragStartEvent
  | undefined;

export type MapEngineEventHandler = (payload?: MapEngineEventPayload) => void;

export interface MapCameraOptions {
  fractionalZoom?: boolean;
  /** Keep the camera inside one copy of the world (no horizontal repeat). */
  restrictToWorld?: boolean;
}

/** GeoJSON FeatureCollection drawn as non-interactive boundary lines. */
export type MapBoundaryGeoJson = {
  type: string;
  features?: unknown[];
};

export interface MapInstance {
  destroy(): void;
  setViewport(viewport: Partial<MapViewport>): void;
  getViewport(): MapViewport;
  setPins(pins: MapEnginePin[]): void;
  setSelectedPinId(pinId: string | null): void;
  setDraggablePinIds(pinIds: string[]): void;
  setBasemapView?(view: MapBasemapView): void;
  getBasemapView?(): MapBasemapView;
  /** Update locked-pin screen offset without remounting (Mapsite responsive layout). */
  setLockCenterOffset?(offset: { x: number; y: number }): void;
  /**
   * Optional camera constraints (used by phone layouts): fractional zoom so a
   * fit fills narrow screens, and a world restriction so the map never wraps.
   */
  setCameraOptions?(options: MapCameraOptions): void;
  /**
   * Draw thin administrative boundary lines. Pass null to clear.
   * Lines must not take clicks, so PIN taps and map taps still land.
   */
  setBoundaryOverlay?(geojson: MapBoundaryGeoJson | null): void;
  fitToPins(padding?: MapFitPadding): void;
  fitToCoordinates(coordinates: MapCoordinates[], padding?: MapFitPadding): void;
  on(event: MapEngineEvent, handler: MapEngineEventHandler): void;
  off(event: MapEngineEvent, handler: MapEngineEventHandler): void;
}

/**
 * Provider-agnostic map engine contract.
 * All Talismaps™ surfaces mount maps through this interface.
 * Implementations may use Google Maps, MapLibre, Mapbox GL, etc.
 */
export interface MapProvider {
  readonly id: MapProviderId;
  readonly label: string;
  readonly description: string;
  /** Basemap / style views this provider can render today. */
  readonly supportedBasemapViews: MapBasemapView[];
  isAvailable(): boolean;
  mount(container: HTMLElement, options: MapMountOptions): Promise<MapInstance>;
}

export interface MapProviderDescriptor {
  id: MapProviderId;
  label: string;
  description: string;
  isAvailable: boolean;
  supportedBasemapViews: MapBasemapView[];
}
