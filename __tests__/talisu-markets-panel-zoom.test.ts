import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { TALISU_MKTS_FIT_PADDING } from "@/lib/talisu/markets-pins";
import { TALISU_US_MKTS_VIEWPORT } from "@/lib/talisu/us-markets-pins";

const read = (p: string) => readFileSync(resolve(p), "utf8");

describe("Markets panel position and closer opening view", () => {
  it("places the desktop panel in the bottom-left corner and keeps the phone stack", () => {
    const sidebar = read("components/talisu/TalisUMarketsSidebar.tsx");
    const app = read("components/talisu/TalisUMarketsMapApp.tsx");
    expect(sidebar).toContain("lg:bottom-3");
    expect(sidebar).toContain("lg:left-3");
    expect(sidebar).toContain("lg:top-auto");
    expect(sidebar).not.toContain("lg:top-3");
    expect(sidebar).toContain("lg:w-[min(86vw,17rem)]");
    expect(sidebar).toContain("{t.nav.marketsMenu.usa}");
    expect(sidebar).toContain("{t.nav.marketsMenu.canada}");
    expect(sidebar).toContain("{m.termsLink}");
    expect(sidebar).toContain("{m.privacyLink}");
    expect(sidebar).toContain("m.marketBullets.map");
    expect(app).toContain("lg+: floats over the map (bottom-left). Phones: stacks below the map.");
  });

  it("opens and resets both Markets maps to the closer full-screen fit", () => {
    const app = read("components/talisu/TalisUMarketsMapApp.tsx");
    expect(TALISU_MKTS_FIT_PADDING).toEqual({
      top: 52,
      right: 64,
      bottom: 56,
      left: 72,
    });
    expect(TALISU_US_MKTS_VIEWPORT.zoom).toBeGreaterThan(4);
    expect(app).toContain("<MapEngineFitBounds coordinates={fitCoordinates} padding={fitPadding} />");
    expect(app).not.toContain("skip={fitGate");
    expect(app).toContain("fractionalZoom: true");
    expect(app).toContain("fitMktsViewport(fitCoordinates, width, height)");
    expect(app).toContain("clearMktsViewOfPanel");
    expect(read("components/talispros/home-market/HomeMarketMap.tsx")).toContain(
      "resetPadding ?? FIT_PADDING",
    );
  });
});
