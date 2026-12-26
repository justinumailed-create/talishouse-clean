import { describe, expect, it } from "vitest";
import {
  clearMktsViewOfPanel,
  mktsPinScreenPoint,
} from "@/lib/talisu/mkts-panel-clearance";

describe("Markets desktop panel clearance", () => {
  it("pans a PIN out from under the bottom-left panel without zooming out", () => {
    const pins = [
      { latitude: 37.77, longitude: -122.42 },
      { latitude: 47.6, longitude: -122.33 },
      { latitude: 25.76, longitude: -80.19 },
      { latitude: 42.36, longitude: -71.06 },
    ];
    const start = {
      center: { latitude: 39.5, longitude: -98.5 },
      zoom: 5.1,
    };
    const width = 1440;
    const height = 786;
    const panel = { left: 12, top: 420, right: 284, bottom: 774 };
    const covered = mktsPinScreenPoint(
      pins[0]!,
      start.center,
      start.zoom,
      width,
      height,
    );
    expect(covered.x).toBeLessThan(panel.right);
    expect(covered.y).toBeGreaterThan(panel.top);

    const next = clearMktsViewOfPanel({
      ...start,
      pins,
      width,
      height,
      panel,
      pinRadius: 20.5,
    });
    expect(next.zoom).toBe(start.zoom);
    for (const pin of pins) {
      const point = mktsPinScreenPoint(pin, next.center, next.zoom, width, height);
      const clearOfPanel =
        point.x + 20.5 <= panel.left ||
        point.x - 20.5 >= panel.right ||
        point.y + 20.5 <= panel.top ||
        point.y - 20.5 >= panel.bottom;
      expect(clearOfPanel).toBe(true);
      expect(point.x - 20.5).toBeGreaterThanOrEqual(6);
      expect(point.y - 20.5).toBeGreaterThanOrEqual(6);
      expect(point.x + 20.5).toBeLessThanOrEqual(width - 6);
      expect(point.y + 20.5).toBeLessThanOrEqual(height - 6);
    }
  });
});
