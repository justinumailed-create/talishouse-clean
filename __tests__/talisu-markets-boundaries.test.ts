import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  TALISU_CA_PROVINCE_BOUNDARIES_URL,
  TALISU_US_STATE_BOUNDARIES_URL,
  marketsBoundaryGeoJsonUrl,
} from "@/lib/talisu/markets-boundaries";
import { TALISU_US_MARKETS } from "@/lib/talisu/us-markets-pins";

const read = (p: string) => readFileSync(resolve(p), "utf8");

type BoundaryPoint = [number, number];

function readGeoJson(url: string) {
  const path = resolve("public", url.slice(1));
  expect(existsSync(path)).toBe(true);
  return JSON.parse(readFileSync(path, "utf8")) as {
    type: string;
    features: {
      geometry?: { type?: string; coordinates?: unknown };
    }[];
  };
}

function collectPoints(coordinates: unknown, into: BoundaryPoint[]) {
  if (!Array.isArray(coordinates) || coordinates.length === 0) return;
  if (typeof coordinates[0] === "number") {
    into.push([coordinates[0] as number, coordinates[1] as number]);
    return;
  }
  for (const part of coordinates) collectPoints(part, into);
}

function geoJsonPoints(url: string) {
  const data = readGeoJson(url);
  const points: BoundaryPoint[] = [];
  for (const feature of data.features) {
    collectPoints(feature.geometry?.coordinates, points);
  }
  return { data, points, path: resolve("public", url.slice(1)) };
}

function hasPointNear(
  points: BoundaryPoint[],
  predicate: (lng: number, lat: number) => boolean,
) {
  return points.some(([lng, lat]) => predicate(lng, lat));
}

describe("Markets map state and provincial boundaries", () => {
  it("bundles compact Natural Earth lines for USA states and Canada provinces", () => {
    expect(marketsBoundaryGeoJsonUrl("us")).toBe(TALISU_US_STATE_BOUNDARIES_URL);
    expect(marketsBoundaryGeoJsonUrl("ca")).toBe(TALISU_CA_PROVINCE_BOUNDARIES_URL);

    const usa = readGeoJson(TALISU_US_STATE_BOUNDARIES_URL);
    const canada = readGeoJson(TALISU_CA_PROVINCE_BOUNDARIES_URL);
    expect(usa.type).toBe("FeatureCollection");
    expect(canada.type).toBe("FeatureCollection");
    expect(usa.features.length).toBeGreaterThan(50);
    expect(canada.features.length).toBeGreaterThan(10);
    for (const feature of [...usa.features, ...canada.features]) {
      expect(["LineString", "MultiLineString"]).toContain(feature.geometry?.type);
    }
  });

  it("closes USA states and Canada provinces with national boundary lines", () => {
    const usa = geoJsonPoints(TALISU_US_STATE_BOUNDARIES_URL);
    const canada = geoJsonPoints(TALISU_CA_PROVINCE_BOUNDARIES_URL);

    expect(readFileSync(usa.path).byteLength).toBeLessThan(500_000);
    expect(readFileSync(canada.path).byteLength).toBeLessThan(500_000);

    // Internal admin-1 lines stay in place.
    expect(
      hasPointNear(
        usa.points,
        (lng, lat) => lng > -111 && lng < -104 && Math.abs(lat - 45) < 0.08,
      ),
    ).toBe(true);
    expect(
      hasPointNear(
        canada.points,
        (lng, lat) => Math.abs(lng + 110) < 0.08 && lat > 50 && lat < 59,
      ),
    ).toBe(true);

    // USA national outline: 49th parallel, Mexico border, and Pacific coast.
    expect(
      hasPointNear(
        usa.points,
        (lng, lat) => lng > -123 && lng < -95 && Math.abs(lat - 49) < 0.15,
      ),
    ).toBe(true);
    expect(
      hasPointNear(
        usa.points,
        (lng, lat) => lng > -117 && lng < -106 && lat > 31.2 && lat < 32.9,
      ),
    ).toBe(true);
    expect(
      hasPointNear(
        usa.points,
        (lng, lat) => lng < -123.5 && lat > 34 && lat < 41,
      ),
    ).toBe(true);

    // Canada national outline: 49th parallel, Alaska border, and both coasts.
    expect(
      hasPointNear(
        canada.points,
        (lng, lat) => lng > -123 && lng < -95 && Math.abs(lat - 49) < 0.15,
      ),
    ).toBe(true);
    expect(
      hasPointNear(
        canada.points,
        (lng, lat) => lng < -140.3 && lat > 60 && lat < 70,
      ),
    ).toBe(true);
    expect(
      hasPointNear(
        canada.points,
        (lng, lat) => lng < -126 && lat > 49 && lat < 54,
      ),
    ).toBe(true);
    expect(
      hasPointNear(
        canada.points,
        (lng, lat) => lng > -64 && lat > 44 && lat < 48,
      ),
    ).toBe(true);
  });

  it("draws those lines only on the Markets maps, without taking PIN clicks", () => {
    const app = read("components/talisu/TalisUMarketsMapApp.tsx");
    const google = read("lib/talismaps/map-engine/providers/google-maps-provider.ts");
    const mapsite = read("components/talispros/mapsite/MapSiteApplication.tsx");
    expect(app).toContain("marketsBoundaryGeoJsonUrl(region)");
    expect(app).toContain("setBoundaryOverlay(geojson)");
    expect(app).toContain('basemapView="satellite"');
    expect(google).toContain("clickable: false");
    expect(google).toContain("setBoundaryOverlay");
    expect(google).toContain('strokeColor: "#F4F7FB"');
    expect(read("app/globals.css")).toContain(".talismaps-map-canvas .gm-style canvas");
    expect(read("app/globals.css")).toContain("max-width: none !important");
    expect(mapsite).not.toContain("setBoundaryOverlay");
    expect(mapsite).not.toContain("us-state-boundaries");
  });

  it("adds M31 to M45 with Ralf's names and coordinates, and keeps M37 as Montana & Wyoming", () => {
    expect(TALISU_US_MARKETS.find((market) => market.code === "M31")).toMatchObject({
      name: "West Virginia & Appalachia",
      latitude: 38.386815,
      longitude: -81.628509,
    });
    expect(TALISU_US_MARKETS.find((market) => market.code === "M37")).toMatchObject({
      name: "Montana & Wyoming",
      latitude: 46.780123,
      longitude: -114.006962,
    });
    expect(TALISU_US_MARKETS.find((market) => market.code === "M45")).toMatchObject({
      name: "Northern New York",
      latitude: 43.153771,
      longitude: -76.154134,
    });
    expect(TALISU_US_MARKETS.some((market) => market.name.includes("Montana, Idaho"))).toBe(false);
    for (const market of TALISU_US_MARKETS.filter((row) => Number(row.code.slice(1)) >= 31)) {
      expect(market.population).toBe(0);
      expect(market.anchors).toEqual([]);
      expect(market.mapZoom).toBe(7);
    }
  });
});
