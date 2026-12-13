import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  viewportForMapsitePins,
  viewportForMapsiteShowAll,
} from "../lib/talispros/mapsite-initial-bounds";
import { systemMapsiteOpeningZoom } from "../lib/talispros/system-mapsite-zoom";

const read = (path: string) => readFileSync(resolve(path), "utf8");

// DC06 (FSBO, single PIN, Loch Lomond Rd, Nova Scotia).
const dc06 = { latitude: 45.6906, longitude: -60.6228 };

describe("single-PIN Mapsite: empty-map click returns to the opening view (Arun, Dec 13)", () => {
  it("the 10 mile Show All box is not the opening view of a single-PIN Mapsite", () => {
    for (const [mapWidth, mapHeight] of [[1440, 840], [390, 780]] as const) {
      const opening = viewportForMapsitePins({
        pins: [dc06],
        fallbackCenter: dc06,
        mapWidth,
        mapHeight,
        singlePinZoom: systemMapsiteOpeningZoom(dc06.latitude),
      });
      const showAll = viewportForMapsiteShowAll({ pins: [dc06], fallbackCenter: dc06, mapWidth, mapHeight });
      expect(opening.zoom).not.toBe(showAll.zoom);
    }
  });

  it("routes the empty-map request to the opening camera for one PIN and to Show All for several", () => {
    const app = read("components/talispros/mapsite/MapSiteApplication.tsx");
    const start = app.indexOf("const returnToOpeningView = useCallback");
    expect(start).toBeGreaterThan(-1);
    const body = app.slice(start, app.indexOf("const handledOverviewRequestRef", start));
    expect(body).toContain("if (visiblePins.length > 1) {");
    expect(body).toContain("showAllPins();");
    expect(body).toContain("const next = openingViewport();");
    expect(app).toContain("returnToOpeningView();\n  }, [overviewRequest, returnToOpeningView]);");
  });

  it("keeps the Show All button on the Show All camera", () => {
    const app = read("components/talispros/mapsite/MapSiteApplication.tsx");
    expect(app).toContain("onShowAll={showAllPins}");
  });
});
