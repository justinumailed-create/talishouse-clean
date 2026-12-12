import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { TALISU_MKTS_PINS } from "../lib/talisu/markets-pins";
import { TALISU_US_MKTS_PINS } from "../lib/talisu/us-markets-pins";
import { HOME_MARKET_TALISHOUSE_PIN } from "../lib/talisu/north-america-markets";

const appSource = readFileSync(
  join(__dirname, "../components/talisu/TalisUMarketsMapApp.tsx"),
  "utf8",
);

describe("Do More maps without the Talishouse™ Modular Spaces logo pin", () => {
  it("keeps the Modular Spaces pin in the shared pin data for Home Market", () => {
    expect(TALISU_MKTS_PINS.some((pin) => pin.id === "modular-spaces")).toBe(true);
    expect(TALISU_US_MKTS_PINS.some((pin) => pin.id === "modular-spaces")).toBe(true);
    expect(HOME_MARKET_TALISHOUSE_PIN).not.toBeNull();
  });

  it("shows only market pins on the Canada and USA Do More maps", () => {
    expect(appSource).toContain('.filter((pin) => pin.kind === "market")');
    const canada = TALISU_MKTS_PINS.filter((pin) => pin.kind === "market");
    const usa = TALISU_US_MKTS_PINS.filter((pin) => pin.kind === "market");
    expect(canada).toHaveLength(15);
    expect(usa).toHaveLength(30);
    expect(canada.some((pin) => pin.id === "modular-spaces")).toBe(false);
    expect(usa.some((pin) => pin.id === "modular-spaces")).toBe(false);
  });

  it("fits the map to the pins it shows, not the removed logo pin", () => {
    expect(appSource).not.toContain("talisuMktsMapCoordinates()");
    expect(appSource).not.toContain("talisuUsMktsMapCoordinates()");
  });

  it("keeps every market pin pointing at Claim a market", () => {
    for (const pin of TALISU_MKTS_PINS.filter((p) => p.kind === "market")) {
      expect(pin.nextHref).toBe("/home-market?country=CA");
    }
    for (const pin of TALISU_US_MKTS_PINS.filter((p) => p.kind === "market")) {
      expect(pin.nextHref).toBe("/home-market?country=US");
    }
  });
});
