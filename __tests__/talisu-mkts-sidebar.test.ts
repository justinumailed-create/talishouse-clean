import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { en } from "@/lib/i18n/dictionaries/en";
import { de } from "@/lib/i18n/dictionaries/de";
import { METAL_TAB } from "@/components/talisu/metal-tab";

const source = readFileSync(
  join(process.cwd(), "components/talisu/TalisUMarketsSidebar.tsx"),
  "utf8",
);
const tabsSource = readFileSync(
  join(process.cwd(), "components/talisu/RegisterStructureTabs.tsx"),
  "utf8",
);

describe("Do More sidebar card", () => {
  it("shows the country buttons above the PMC bullets, stacked full width", () => {
    const nav = source.indexOf('data-testid="mkts-site-links"');
    const bullets = source.indexOf("m.pmcBullets.map");
    expect(source).not.toContain("mkts-windswept-logo");
    expect(source).not.toContain("do-more-title");
    expect(source).not.toContain("m.pmcTitle");
    expect(source).not.toContain("m.pmcTagline");
    expect(nav).toBeGreaterThan(-1);
    expect(nav).toBeLessThan(bullets);
    expect(source).toContain('className="flex flex-col gap-2.5"');
    expect(METAL_TAB).toContain("w-full");
  });

  it("styles USA and Canada as metal tabs that open their own pins maps, then links the existing Service Agreement", () => {
    expect(tabsSource).toContain("isSelected ? `${METAL_TAB_SELECTED} ${TAB_CHECKED}` : METAL_TAB_UNSELECTED");
    expect(source).toContain("const MARKET_BUTTON = `${METAL_TAB} ${METAL_TAB_UNSELECTED}`");
    expect(source).not.toContain('data-testid="do-more-title"');
    expect(source).toContain('href={menuHref("usa")}');
    expect(source).toContain('if (menuKey === "usa") return ROUTES.TALISU_US_MARKETS;');
    expect(source).toContain('if (menuKey === "canada") return ROUTES.TALISU_MARKETS;');
    expect(source).not.toContain("TALISU_MKTS_CLAIM");
    expect(source).toContain('href={menuHref("canada")}');
    expect(source).toContain('data-testid="mkts-link-usa"');
    expect(source).toContain('data-testid="mkts-link-canada"');
    expect(source).toContain("{t.nav.marketsMenu.usa}");
    expect(source).toContain("{t.nav.marketsMenu.canada}");
    expect(source).toContain('data-testid="mkts-link-service-agreement"');
    expect(source).toContain("{t.pmc.contract.title}");
    expect(source).not.toContain("ContractSignForm");
    expect(source).not.toContain("mkts-claim-market");
    expect(source).not.toContain("m.claimMarket");
    expect(source.match(/className=\{METAL_TAB_LABEL\}/g)).toHaveLength(2);
    expect(en.nav.markets).toBe("Do More");
    expect(de.nav.markets).toBe("Do More");
    expect(en.nav.marketsMenu.usa).toBe("USA Pins");
    expect(en.nav.marketsMenu.canada).toBe("Canada Pins");
    expect(de.nav.marketsMenu.usa).toBe("USA-PINs");
    expect(de.nav.marketsMenu.canada).toBe("Kanada-PINs");
    expect(en.pmc.contract.notABrokerage).toContain("Tsplits™ is not a brokerage");
  });
});
