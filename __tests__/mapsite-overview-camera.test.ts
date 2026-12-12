import { describe, expect, it } from "vitest";
import {
  MAPSITE_OVERVIEW_MAX_ZOOM,
  viewportForMapsiteOverview,
  viewportForMapsiteShowAll,
} from "../lib/talispros/mapsite-initial-bounds";

// RM22: 160 Macs Rd and Nine Hour Walk, about 31 km apart.
const RM22 = [
  { latitude: 45.6617, longitude: -60.7035 },
  { latitude: 45.5588, longitude: -60.4124 },
];
const base = {
  fallbackCenter: RM22[0]!,
  mapWidth: 1920,
  mapHeight: 1016,
  padding: { top: 56, right: 56, bottom: 56, left: 380 },
};

describe("Mapsite overview camera (Dec 13)", () => {
  it("opens a multi-PIN Mapsite at the wide overview, no closer than level 9", () => {
    const showAll = viewportForMapsiteShowAll({ ...base, pins: RM22 });
    const overview = viewportForMapsiteOverview({ ...base, pins: RM22 });
    expect(showAll.zoom).toBeGreaterThan(MAPSITE_OVERVIEW_MAX_ZOOM);
    expect(overview.zoom).toBe(MAPSITE_OVERVIEW_MAX_ZOOM);
  });

  it("keeps the fit when the PINs are far apart and the fit is already wider", () => {
    const far = [
      { latitude: 44.6, longitude: -63.6 },
      { latitude: 46.2, longitude: -60.2 },
    ];
    const fitted = viewportForMapsiteShowAll({ ...base, pins: far });
    expect(viewportForMapsiteOverview({ ...base, pins: far }).zoom).toBe(fitted.zoom);
  });

  it("steps back in when level 9 would make nearby PINs overlap", () => {
    const near = [
      { latitude: 45.6617, longitude: -60.7035 },
      { latitude: 45.664, longitude: -60.699 },
    ];
    const overview = viewportForMapsiteOverview({ ...base, pins: near });
    expect(overview.zoom).toBeGreaterThan(MAPSITE_OVERVIEW_MAX_ZOOM);
  });

  it("leaves a single-PIN Mapsite on its Show All camera", () => {
    const one = [RM22[0]!];
    expect(viewportForMapsiteOverview({ ...base, pins: one })).toEqual(
      viewportForMapsiteShowAll({ ...base, pins: one }),
    );
  });
});

describe("Mapsite overview wiring", () => {
  it("uses the overview on load, for Show All and for a click on the empty map", async () => {
    const { readFileSync } = await import("node:fs");
    const app = readFileSync("components/talispros/mapsite/MapSiteApplication.tsx", "utf8");
    expect(app).toContain("visiblePins.length > 1 ? viewportForMapsiteOverview : viewportForMapsitePins");
    expect(app).toContain("visiblePins.length > 1 ? viewportForMapsiteOverview : viewportForMapsiteShowAll");
    expect(app).toContain("handleEmptyMapClick();");
    expect(app).toContain("pointerDraggedRef.current");
    expect(app).toContain("showAllPins();");
  });
});
