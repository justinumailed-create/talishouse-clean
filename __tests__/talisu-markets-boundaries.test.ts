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

function readGeoJson(url: string) {
  const path = resolve("public", url.slice(1));
  expect(existsSync(path)).toBe(true);
  return JSON.parse(readFileSync(path, "utf8")) as {
    type: string;
    features: { geometry?: { type?: string } }[];
  };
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
