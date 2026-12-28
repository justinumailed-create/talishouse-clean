import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { en } from "@/lib/i18n/dictionaries/en";
import { de } from "@/lib/i18n/dictionaries/de";

const read = (p: string) => readFileSync(resolve(p), "utf8");

describe("Ralf Dec 13 batch 3: Service Agreement, Markets copy and Markets menu", () => {
  it("Do More keeps Service Agreement after TEB Samples; the Markets sidebar no longer links it", () => {
    const pins = read("lib/talisu/markets-pins.ts");
    expect(pins.indexOf('label: "Marketing"')).toBeLessThan(pins.indexOf('label: "Service Agreement"'));
    expect(pins.indexOf('label: "Service Agreement"')).toBeLessThan(pins.indexOf('label: "Adminland"'));
    expect(read("components/talisu/TalisUMarketsSidebar.tsx")).not.toContain("mkts-link-service-agreement");
    // Space Capsules: unlocked, links to its page, between TEB Samples and Service Agreement (EN and DE).
    const nav = read("components/talisu/MarketsNavDropdown.tsx");
    // Service Agreement: locked in Do More, not clickable; the page itself stays (Arun, Dec 14).
    expect(nav).toContain('testId="nav-markets-agreement-locked"');
    expect(nav).not.toContain('data-testid="nav-markets-agreement"');
    expect(read("components/talisu/TalisUMktsHeader.tsx")).toContain("mobile-markets-agreement-locked");
    expect(nav.indexOf('data-testid="nav-markets-capsules"')).toBeLessThan(nav.indexOf('testId="nav-markets-agreement-locked"'));
    expect(read("components/talisu/TalisUMktsHeader.tsx")).toContain("SPACE_CAPSULES_PATH");
    expect(en.nav.marketsMenu.capsules).toBe("Space Capsules");
    expect(de.nav.marketsMenu.capsules).toBe("Space Capsules");
    expect(read("app/talisu/contract/page.tsx")).toContain("ContractSession");
  });

  it("Markets sidebar: Terms of Service and Privacy Policy side by side (EN and DE)", () => {
    const ui = read("components/talisu/TalisUMarketsSidebar.tsx");
    expect(ui).toContain("ROUTES.TERMS");
    expect(ui).toContain("ROUTES.PRIVACY");
    expect(en.markets.termsLink).toBe("Terms of Service");
    expect(en.markets.privacyLink).toBe("Privacy Policy");
    expect(de.markets.termsLink).toBe("Nutzungsbedingungen");
    expect(de.markets.privacyLink).toBe("Datenschutz");
  });

  it("Markets copy defines markets by location and size, no Root/Derivative/FSBO/Adpro lines", () => {
    for (const d of [en, de]) {
      const text = d.markets.marketBullets.join(" ");
      expect(text).not.toMatch(/Root|Derivative|FSBO|Adpro/);
      expect(text).not.toMatch(/\u2014|PLACEHOLDER|TODO|TBD|scraped/i);
      expect(d.markets.marketBullets.join(" ")).toContain("{radius}");
    }
    expect(en.markets.marketRadius).toEqual({ ca: "80 km", us: "50 miles" });
    expect(de.markets.marketRadius).toEqual({ ca: "80 km", us: "50 Meilen" });
  });

  it("Markets in Do More is a hover/tap menu with USA and Canada (desktop and phone)", () => {
    const nav = read("components/talisu/MarketsNavDropdown.tsx");
    expect(nav).toContain("onMouseEnter");
    expect(nav).toContain("HOVER_CLOSE_MS");
    expect(nav).toContain("setPinned(true)");
    expect(nav).toContain('href: "/markets/usa"');
    expect(nav).toContain('href: "/markets"');
    expect(nav).toContain("export function MobileMarketsSubmenu");
    expect(read("components/talisu/TalisUMktsHeader.tsx")).toContain("<MobileMarketsSubmenu");
  });
});

