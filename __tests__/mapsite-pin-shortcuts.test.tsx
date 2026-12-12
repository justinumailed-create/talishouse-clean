import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import MapSitePinShortcuts from "../components/talispros/mapsite/MapSitePinShortcuts";
import { LocaleProvider } from "../lib/i18n/client";
import type { MapEnginePin } from "../lib/talismaps/map-engine";
import {
  PIN_FOCUS_MAX_ZOOM,
  PIN_FOCUS_MULTI_MIN_ZOOM,
  pinFocusZoom,
} from "../lib/talismaps/map-engine/pin-focus-camera";

const read = (path: string) => readFileSync(resolve(path), "utf8");

const pin = (id: string, label: string, metadata: Record<string, unknown> = {}): MapEnginePin =>
  ({ id, label, latitude: 45.6, longitude: -60.5, color: "#046BD9", featured: false, metadata }) as MapEnginePin;

const render = (selected: string | null, pins: MapEnginePin[], locale: "en" | "de" = "en") =>
  renderToStaticMarkup(
    <LocaleProvider locale={locale}>
      <MapSitePinShortcuts pins={pins} selectedPinId={selected} onPick={() => {}} />
    </LocaleProvider>,
  );

describe("Mapsite pin click zoom with several PINs (Dec 13)", () => {
  it("zooms any Mapsite in on a PIN click, never out, single PIN included", () => {
    expect(pinFocusZoom(13, true)).toBe(PIN_FOCUS_MULTI_MIN_ZOOM);
    expect(pinFocusZoom(11, true)).toBe(PIN_FOCUS_MULTI_MIN_ZOOM);
    expect(pinFocusZoom(6, true)).toBeGreaterThan(8);
    expect(pinFocusZoom(17, true)).toBe(17);
    expect(pinFocusZoom(25, true)).toBe(PIN_FOCUS_MAX_ZOOM);
    expect(pinFocusZoom(Number.NaN, true)).toBe(PIN_FOCUS_MULTI_MIN_ZOOM);
    expect(pinFocusZoom(13)).toBe(PIN_FOCUS_MULTI_MIN_ZOOM);
    expect(pinFocusZoom(13, false)).toBe(PIN_FOCUS_MULTI_MIN_ZOOM);
    expect(pinFocusZoom(10, false)).toBe(PIN_FOCUS_MULTI_MIN_ZOOM);
  });

  it("passes the visible PIN count to the click zoom", () => {
    const app = read("components/talispros/mapsite/MapSiteApplication.tsx");
    expect(app).toContain("pinFocusZoom(viewportZoomRef.current, visiblePins.length > 1)");
    expect(app).toContain("<MapSitePinShortcuts");
  });
});

describe("MapSitePinShortcuts", () => {
  const pins = [pin("a", "Home PIN"), pin("b", "Nine Hour Walk"), pin("c", "Partner", { partner: true })];

  it("lists every other PIN as a clickable shortcut, never the open one or partner PINs", () => {
    const html = render("a", pins);
    expect(html).toContain("Nine Hour Walk");
    expect(html).not.toContain("Home PIN");
    expect(html).not.toContain("Partner");
    expect(html).toContain('data-testid="mapsite-pin-shortcut"');
    expect(html).toContain("Other PINs");
  });

  it("follows the open PIN so switching back and forth always offers the other one", () => {
    expect(render("b", pins)).toContain("Home PIN");
    expect(render("b", pins)).not.toContain("Nine Hour Walk</button>");
  });

  it("renders nothing when there is no other PIN, and is translated to German", () => {
    expect(render("a", [pin("a", "Home PIN")])).toBe("");
    expect(render("a", pins, "de")).toContain("Weitere PINs");
  });
});
