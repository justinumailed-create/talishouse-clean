import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  PIN_FOCUS_CLICK_MIN_ZOOM,
  pinFocusZoom,
} from "../lib/talismaps/map-engine/pin-focus-camera";
import { systemMapsiteOpeningZoom } from "../lib/talispros/system-mapsite-zoom";
import { viewportForMapsitePins } from "../lib/talispros/mapsite-initial-bounds";

const read = (path: string) => readFileSync(resolve(path), "utf8");

// DC06 (FSBO, single PIN, Loch Lomond Rd, Nova Scotia).
const dc06 = { latitude: 45.6906, longitude: -60.6228 };

describe("single-PIN Mapsite: a PIN click zooms in (Arun, Dec 13)", () => {
  it("opens DC06 wider than the click zoom, so the old level 8 click zoomed out", () => {
    const opening = viewportForMapsitePins({
      pins: [dc06],
      fallbackCenter: dc06,
      mapWidth: 1440,
      mapHeight: 840,
      singlePinZoom: systemMapsiteOpeningZoom(dc06.latitude),
    });
    expect(opening.mode).toBe("single");
    expect(opening.zoom).toBeGreaterThan(8);
    expect(opening.zoom).toBeLessThan(PIN_FOCUS_CLICK_MIN_ZOOM);
  });

  it("zooms in from the single-PIN opening view to level 15 on desktop and mobile", () => {
    for (const minSide of [390, 780, 840, 900, 1440]) {
      const opening = systemMapsiteOpeningZoom(dc06.latitude, minSide);
      const clicked = pinFocusZoom(opening, false);
      expect(clicked).toBeGreaterThan(opening);
      expect(clicked).toBe(PIN_FOCUS_CLICK_MIN_ZOOM);
    }
  });

  it("uses the same click zoom for one PIN and for several PINs", () => {
    for (const z of [5, 8, 9, 10, 12, 15, 16, 19]) {
      expect(pinFocusZoom(z, false)).toBe(pinFocusZoom(z, true));
    }
  });

  it("applies the shared click zoom in the Mapsite app for every PIN count", () => {
    const app = read("components/talispros/mapsite/MapSiteApplication.tsx");
    expect(app).toContain("pinFocusZoom(viewportZoomRef.current, visiblePins.length > 1)");
    const src = read("lib/talismaps/map-engine/pin-focus-camera.ts");
    expect(src).not.toContain("if (!multiPin) return PIN_FOCUS_TARGET_ZOOM");
  });
});
