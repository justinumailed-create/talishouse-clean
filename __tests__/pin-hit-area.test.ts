import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { buildPinMarkerHtml } from "../lib/talismaps/map-engine/pin-marker-icon";
import type { MapEnginePin } from "../lib/talismaps/map-engine/types";

const read = (path: string) => readFileSync(resolve(path), "utf8");

const pin = (id: string): MapEnginePin => ({
  id,
  latitude: 45.6,
  longitude: -60.7,
  color: "#1da1e6",
  label: id,
});

/**
 * RM22 (Dec 13): at the zoomed-out overview the two PINs are about 63px apart,
 * but every marker box is 200px wide (room for the label). With the whole box
 * clickable, the top marker covered the other PIN and both clicks opened
 * "Nine Hour Walk". Only the round body may take clicks.
 */
describe("PIN hit area", () => {
  it("overview PINs overlap as boxes but not as round bodies", () => {
    const { iconSize, html } = buildPinMarkerHtml(pin("a"), false);
    const body = Number(/class="talismaps-pin-body" style="width:(\d+)px/.exec(html)?.[1]);
    const gap = Math.hypot(62, 8); // measured on live RM22 at the overview zoom
    expect(iconSize[0]).toBeGreaterThanOrEqual(150);
    expect(gap).toBeLessThan(iconSize[0]); // boxes overlap, so a box hit area is wrong
    expect(body).toBeGreaterThan(0);
    expect(gap).toBeGreaterThan(body); // round bodies do not overlap
  });

  it("the marker box ignores clicks and only the PIN body takes them (CSS)", () => {
    const css = read("app/globals.css");
    expect(css).toMatch(/\.talismaps-pin-icon \.talismaps-pin-body \{[^}]*pointer-events: auto/);
    expect(css).toMatch(/\.talismaps-pin-marker \{[^}]*pointer-events: none/);
  });

  it("Google overlay and MapLibre marker containers never set pointer-events auto", () => {
    const google = read("lib/talismaps/map-engine/providers/google-maps-provider.ts");
    const maplibre = read("lib/talismaps/map-engine/providers/maplibre-provider.ts");
    expect(google).toContain('this.container.style.pointerEvents = "none"');
    expect(google).not.toContain('pointerEvents = "auto"');
    expect(maplibre).toContain('el.style.pointerEvents = "none"');
  });
});

