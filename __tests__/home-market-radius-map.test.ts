import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const read = (file: string) => readFileSync(path.resolve(__dirname, "..", file), "utf8");

describe("Home Market Personalize radius map", () => {
  it("uses a circular 80 km map without scroll-wheel zoom hijacking", () => {
    const personalize = read("components/talispros/home-market/HomeMarketPersonalize.tsx");
    const section = read("components/build-mapsite/HomePinLocationSection.tsx");
    const picker = read("components/build-mapsite/TalisMapsPinPicker.tsx");
    expect(personalize).toContain("homeMarketMap");
    expect(personalize).toContain("HOME_MARKET_RADIUS_KM = 80");
    expect(section).toContain("home-market-radius-map");
    expect(section).toContain("scrollZoom={!homeMarketMap}");
    expect(section).toContain("circular={homeMarketMap}");
    expect(picker).toContain("scrollZoom={scrollZoom}");
    expect(picker).toContain('data-circular-map={props.circular ? "true" : undefined}');
    expect(picker).toContain("home-market-radius-ring");
    expect(picker).toContain("pin-picker-zoom-controls");
    expect(picker).toContain("pin-picker-zoom-in");
    expect(picker).toContain("pin-picker-zoom-out");
    expect(picker).toContain("bottom-[11%]");
  });
});
