import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { en } from "@/lib/i18n/dictionaries/en";
import { de } from "@/lib/i18n/dictionaries/de";
import { DEMO_PIN_CARD_ACTIONS } from "@/lib/talispros/demo-builder";
import { TALISU_REGISTER } from "@/lib/talisu/content";
import { TALISU_MKTS_HEADER_MARKETS_DROPDOWN } from "@/lib/talisu/markets-pins";

const read = (file: string) => readFileSync(path.resolve(__dirname, "..", file), "utf8");

describe("Ralf Dec 13: Claim, Personalize, Register link, Contact Us", () => {
  it("Claim page has no Contact Us form, and the PIN slot sits right under the Address field", () => {
    const page = read("components/talispros/home-market/HomeMarketPage.tsx");
    expect(page).not.toContain("ContactColumn");
    expect(page).not.toContain("RequestContactForm");
    expect(page.indexOf("<HomeMarketPlaceFields")).toBeLessThan(page.indexOf('data-testid="home-market-pin-slot"'));
    // Phone: the Address and PIN card column comes before the map.
    expect(page).toMatch(/<aside className="order-1 /);
    expect(page).toMatch(/<section className="order-2 /);
  });

  it("the Personalize preview flag shows URL, TEB, TVA and TTV, like the live Mapsite pin card", () => {
    expect(DEMO_PIN_CARD_ACTIONS).toEqual(["URL", "TEB™", "TVA™", "TTV™"]);
    const popup = read("components/talispros/mapsite/MapSitePropertyPopup.tsx");
    for (const label of ["URL", "TEB™", "TVA™", "TTV™"]) expect(popup).toContain("label: \"" + label + "\"");
  });

  it("Register: 'promote them globally' links to the Media Directory in a new tab (EN and DE)", () => {
    expect(TALISU_REGISTER.adviserTitle).toContain(TALISU_REGISTER.adviserTitleLink);
    expect(de.talisu.register.adviserTitle).toContain(de.talisu.register.adviserTitleLink);
    const layout = read("components/talisu/AdviserLayout.tsx");
    expect(layout).toContain('target="_blank"');
    expect(layout).toContain('rel="noopener noreferrer"');
    const page = read("app/register/page.tsx");
    expect(page.match(/titleLink=\{\{ text: TALISU_REGISTER\.adviserTitleLink, href: PMC_PATHS\.mediaDirectory \}\}/g)).toHaveLength(2);
    expect(page.match(/titleAsList/g)).toHaveLength(2);
  });

  it("Media Directory is not in any navigation: Do More, mobile menu, header or footers (Arun, Dec 13)", () => {
    expect(TALISU_MKTS_HEADER_MARKETS_DROPDOWN.some((entry) => entry.href.includes("media-directory"))).toBe(false);
    expect(TALISU_MKTS_HEADER_MARKETS_DROPDOWN.map((entry) => entry.label)).toEqual([
      "Markets",
      "Marketing",
      "Service Agreement",
      "Adminland",
    ]);
    for (const file of [
      "components/talisu/MarketsNavDropdown.tsx",
      "components/talisu/TalisUMktsHeader.tsx",
      "components/Footer.tsx",
      "components/mapsite/MapSiteFooter.tsx",
      "components/talispros/TalisprosFooter.tsx",
      "components/talisu/pmc/PmcFooter.tsx",
    ]) {
      expect(read(file), file).not.toMatch(/media-directory|mediaDirectory/);
    }
  });

  it("Navbar has Contact Us / Kontakt between Register and Do More, desktop and mobile", () => {
    expect(en.nav.contact).toBe("Contact");
    expect(de.nav.contact).toBe("Kontakt");
    const header = read("components/talisu/TalisUMktsHeader.tsx");
    const desktop = header.slice(header.indexOf("<nav className=\"hidden"));
    expect(desktop.indexOf('data-testid="nav-register-link"')).toBeLessThan(desktop.indexOf('data-testid="nav-contact-link"'));
    expect(desktop.indexOf('data-testid="nav-contact-link"')).toBeLessThan(desktop.indexOf("<MarketsNavDropdown"));
    expect(header).toContain("renderMobileLink(CONTACT_PATH, t.nav.contact, contactActive)");
  });

  it("/contact reuses ContactColumn and its existing submission route", () => {
    expect(read("app/contact/page.tsx")).toContain("ContactColumn");
    const column = read("components/talispros/ContactColumn.tsx");
    expect(column).toContain("RequestContactForm");
    expect(column).toContain('channel="contact-us"');
    expect(read("components/talispros/RequestContactForm.tsx")).toContain("/api/ownership-contact");
  });

  it("new copy has no em dashes and keeps the brand rules", () => {
    const copy = [en.nav.contact, de.nav.contact, TALISU_REGISTER.adviserTitleLink, de.talisu.register.adviserTitleLink].join(" ");
    expect(copy).not.toMatch(/—|PLACEHOLDER|TODO|TBD|scraped/i);
  });
});

describe("Ralf Dec 13: flag labels URL, TEB, TVA, TTV in visitor-facing explainer copy", () => {
  const files = [
    "lib/talisu/content.ts",
    "lib/i18n/dictionaries/de.ts",
    "lib/talispros/market-pages.ts",
    "lib/talispros/start-content.ts",
    "lib/talispros/talisbot-knowledge.ts",
  ];
  it("no longer says URL 1 or URL 2 outside admin editors", () => {
    for (const file of files) expect(read(file), file).not.toMatch(/URL ?[12]/);
  });
  it("names URL, TEB™, TVA™ and TTV™", () => {
    expect(read("lib/talisu/content.ts")).toContain("URL, TEB™, TVA™ and TTV™ links");
    expect(read("lib/i18n/dictionaries/de.ts")).toContain("URL, TEB™, TVA™ und TTV™");
    expect(read("lib/talispros/market-pages.ts")).toContain("URL, TEB™, TVA™, and TTV™");
    expect(read("lib/talispros/start-content.ts")).toContain("URL, TEB™, TVA™, and TTV™");
    expect(read("lib/talispros/talisbot-knowledge.ts")).toContain("URL, TEB™, TVA™ and TTV™");
  });
});

describe("Arun Dec 13: Media Directory is standalone, outside the step flow", () => {
  it("the Media Directory page has no step bar, no step label and no Back / Next", () => {
    const page = read("app/talisu/media-directory/page.tsx");
    expect(page).not.toContain("PmcStepper");
    expect(page).not.toContain("PmcFooter");
    expect(page).not.toContain("t.media.kicker");
    expect(page).toContain("t.media.pageHeading");
  });

  it("the step flow is Tsplits™, Contract, Register (EN and DE)", async () => {
    const { en } = await import("@/lib/i18n/dictionaries/en");
    const { de } = await import("@/lib/i18n/dictionaries/de");
    expect(en.pmc.steps).toEqual(["Tsplits™", "Contract", "Register"]);
    expect(de.pmc.steps).toEqual(["Tsplits™", "Vertrag", "Registrieren"]);
    const stepper = read("components/talisu/pmc/PmcStepper.tsx");
    expect(stepper).not.toContain("mediaDirectory");
    expect(read("app/talisu/talispros/page.tsx")).toContain("<PmcStepper");
  });

  it("the pitch page has no in-page link to the Media Directory, and Next goes to the Contract", () => {
    const pitch = read("app/talisu/talispros/page.tsx");
    expect(pitch).not.toContain("mediaDirectory");
    expect(pitch).not.toContain("ctaPrimary");
    expect(pitch).not.toContain("mediaCta");
    expect(pitch).toContain("PMC_PATHS.contract");
    expect(pitch).toContain("t.nextContract");
  });
});
