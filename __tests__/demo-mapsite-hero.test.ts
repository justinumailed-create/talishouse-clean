import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { en } from "../lib/i18n/dictionaries/en";
import { de } from "../lib/i18n/dictionaries/de";
import {
  DEMO_ADDRESS_INPUT_ID,
  DEMO_ADDRESS_INPUT_NAME,
  DEMO_DISPLAY_PIN,
  DEMO_PIN_CARD_ACTIONS,
  demoBuilderStartsOpen,
  demoHeroPinScreenOffset,
  demoInitialPinFromParams,
} from "../lib/talispros/demo-builder";

const read = (p: string) => readFileSync(resolve(p), "utf8");
const builder = read("components/talispros/demo-mapsite/DemoMapSiteBuilderClient.tsx");
const mapsites = read("components/talispros/demo-mapsite/DemoMapsitesPanel.tsx");
const map = read("components/talispros/demo-mapsite/DemoHeroMap.tsx");
const address = read("components/build-mapsite/GoogleAddressInput.tsx");
const section = read("components/build-mapsite/HomePinLocationSection.tsx");
const demoBranch = section.slice(section.indexOf("if (isDemo) {"), section.indexOf('<div className="space-y-6">'));

describe("Mapsites page hero + hidden builder card (Ralf, Oct 26)", () => {
  it("has no top strip line and no 'Build your Mapsite' pill (Ralf, Nov 3)", () => {
    expect(builder).not.toContain("headline={t.catalogueUi.mapsitesHeadline}");
    expect(builder).not.toContain("headlineAction=");
    expect(builder).not.toContain("d.buildYourMapsite");
    expect(builder).not.toContain('testId="mapsites-build-demo-link"');
    expect(builder).not.toContain("revealBuilder");
  });

  it("keeps the PDF upload on Build Mapsite and the panel on Mapsites", () => {
    expect(builder).toContain("<DemoPdfEntry />");
    expect(builder).not.toContain("<DemoHeroMap");
    expect(builder).not.toContain("<FastCodeSlotsPanel");
    expect(mapsites).not.toContain("DemoPdfEntry");
    expect(mapsites).not.toContain("DemoHeroMap");
    expect(mapsites).not.toContain("<FastCodeSlotsPanel");
    expect(mapsites).not.toContain("demo-hero__rail");
    expect(en.demo.pdfEntry.title).toBe("Upload your PDF to build your Mapsite");
    expect(de.demo.pdfEntry.title).toBe("Laden Sie Ihr PDF hoch, um Ihre Mapsite zu erstellen");
    const copy = `${en.demo.pdfEntry.title} ${en.demo.pdfEntry.hint} ${de.demo.pdfEntry.title} ${de.demo.pdfEntry.hint}`;
    expect(copy).not.toMatch(/—|Mapsites?™|FAST Code™/);
    expect(copy).not.toContain("Tsplits™");
    expect(read("components/talispros/demo-mapsite/DemoPdfEntry.tsx")).toContain("DemoEbookGenerateClient");
    expect(read("components/talispros/demo-mapsite/DemoPdfEntry.tsx")).toContain("inlineFinish");
    expect(read("app/talispros/demo-mapsite/ebook/page.tsx")).toContain("DemoEbookGenerateClient");
  });

  it("shows the hero first; deep links still open the step 1-3 card", () => {
    expect(builder).toContain("useState(initialOpen)");
    expect(builder).toContain("{!showCard ? (");
    expect(mapsites).toContain('data-testid="demo-hero"');
    expect(builder).toContain("<DemoPdfEntry />");
    expect(builder).not.toContain('data-testid="demo-hero-build"');
    expect(builder).not.toContain("d.hero.cta");
    expect(builder).toContain('addEventListener("popstate"');
    // Back from the eBook step (client router cache) re-reads ?build=1 on mount.
    expect(builder).toContain("if (demoBuilderStartsOpen(searchParamsObject())) syncFromUrl();");
  });

  it("fills the panel with the map and does not mount the week calendar", () => {
    expect(mapsites).not.toContain("<FastCodeSlotsPanel");
    expect(mapsites).not.toContain("demo-hero__rail");
    expect(mapsites).not.toContain("lg:grid-cols-[minmax(0,1fr)_19rem]");
    expect(mapsites).not.toContain("d.hero.body1");
    expect(mapsites).not.toContain("d.hero.body2");
    expect(mapsites.indexOf("{d.hero.headline}")).toBeLessThan(mapsites.indexOf("marketing-half-north-shore"));
    const page = read("app/mapsites/page.tsx");
    expect(page).not.toContain("loadFastCodeSlotsPanel()");
    expect(page).not.toContain("slotsPanel={slotsPanel}");
    expect(page).toContain("<DemoMapsitesPanel />");
    expect(page).toContain('pageMetadata("/mapsites")');
    expect(page).not.toContain("getAdminSessionAccount");
    expect(page).not.toContain("MarketsAdminGate");
    expect(page).toContain("index: false");
  });

  it("opens the card directly for deep links or Back that carry build/address/PIN state", () => {
    expect(demoBuilderStartsOpen({})).toBe(false);
    expect(demoBuilderStartsOpen({ utm_source: "x" })).toBe(false);
    expect(demoBuilderStartsOpen({ build: "1" })).toBe(true);
    expect(demoBuilderStartsOpen({ address: "1 Queen St W" })).toBe(true);
    expect(demoBuilderStartsOpen({ lat: "43.6", lng: "-79.4" })).toBe(true);
    expect(demoInitialPinFromParams({ address: " 1 Queen St W ", lat: "43.6", lng: "-79.4" })).toEqual({
      streetAddress: "1 Queen St W",
      latitude: "43.6",
      longitude: "-79.4",
      manualPlacement: true,
    });
    expect(demoInitialPinFromParams({ lat: "999", lng: "0" })).toEqual({});
    const page = read("app/talispros/demo-mapsite/page.tsx");
    expect(page).toContain("initialOpen={demoBuilderStartsOpen(params)}");
    expect(page).toContain('pageMetadata("/talispros/demo-mapsite")');
    expect(read("components/talispros/demo-mapsite/DemoEbookGenerateClient.tsx")).toContain(
      "href={`${DEMO_MAPSITE_PUBLIC_PATH}?build=1`}",
    );
  });

  it("shows one Mapsite display map and an open PIN card, with no slider or feature links", () => {
    expect(mapsites).not.toContain("DemoHeroMap");
    expect(builder).not.toContain("DemoMapsiteSlides");
    expect(builder).not.toContain("demo-hero-feature");
    expect(builder).not.toContain("<nav");
    const writeup = mapsites.slice(mapsites.indexOf('id="demo-hero-title"'), mapsites.indexOf("</section>"));
    expect(writeup).not.toContain("<a");
    expect(writeup).not.toContain("demo-hero__rail");
    expect(existsSync(resolve("components/talispros/demo-mapsite/DemoMapsiteSlides.tsx"))).toBe(false);
    for (const name of ["mapsite", "ebooks", "bookshelf", "knowledge", "pins"]) {
      expect(existsSync(resolve(`public/talispros/demo-slides/feature-${name}.webp`))).toBe(false);
    }

    expect(map).toContain('basemapView="satellite"');
    expect(map).toContain("MapEngineProvider");
    expect(map).toContain("interactive={false}");
    expect(map).toContain("selectedPinId={pin.id}");
    expect(map).toContain("data-testid={`${testId}-pin-card`}");
    expect(map).toContain('testId = "demo-hero"');
    // The open card hangs from the top of the map so its photo stays inside
    // the panel. The PIN is offset down to sit under the pointer.
    expect(map).toContain("top-4");
    expect(map).toContain("demoHeroPinScreenOffset");
    // The PIN, its photo and its TEB™ button open the 20 page Centrefolds
    // eBook (Ralf, Nov 22); the other actions stay display only.
    expect(map).toContain("data-testid={`${testId}-pin-link`}");
    expect(map).toContain("calc(50% + ${pinOffsetY}px)");
    expect(map.match(/href={CENTREFOLD_BOOK_HREF}/g)).toHaveLength(4);
    expect(map).toContain("pinImageSrc = CENTREFOLD_PIN_IMAGE");
    expect(map).toContain("src={pinImageSrc}");
    expect(map).not.toContain("img-11-1280x720");
    expect(map).toContain("pointer-events-none");
    expect(map).toContain("bg-[#046BD9]");
    expect(map).toContain("rounded-full");
    expect(map).toContain("0_6px_14px_rgba(4,107,217,0.3)");
    const pinActionClass = map.slice(
      map.indexOf("const PIN_ACTION_CLASS"),
      map.indexOf("export type DemoHeroMapPin"),
    );
    expect(pinActionClass).toContain("rounded-md");
    expect(pinActionClass).not.toContain("rounded-full");
    expect(pinActionClass).toContain("linear-gradient(180deg,#3a93e4_0%,#046bd9_46%,#0357b0_100%)");
    expect(DEMO_PIN_CARD_ACTIONS).toEqual(["URL", "TEB™", "TVA™", "TTV™"]);
    expect(map.match(/data-testid=\{\`\$\{testId\}-pin-action\`\}/g)).toHaveLength(2);
    // Bay St. Lawrence, Nova Scotia B0C 1R0 (near the North Shore Nature Centre).
    expect(DEMO_DISPLAY_PIN.latitude).toBeCloseTo(46.993, 2);
    expect(DEMO_DISPLAY_PIN.longitude).toBeCloseTo(-60.465, 2);
    expect(map).not.toMatch(/FAST Code|@[a-z]/i);
  });

  it("drops the sample PIN under the open card without leaving the panel", () => {
    expect(demoHeroPinScreenOffset(0, 200)).toBe(0);
    expect(demoHeroPinScreenOffset(672, 0)).toBe(0);
    const offset = demoHeroPinScreenOffset(672, 300);
    const pinCenter = 672 / 2 + offset;
    expect(pinCenter).toBeGreaterThan(300 + 39);
    expect(pinCenter + 39).toBeLessThan(672);
    const short = demoHeroPinScreenOffset(480, 300);
    expect(480 / 2 + short + 39).toBeLessThanOrEqual(480 - 16);
  });

  it("lets the map fill the whole panel", () => {
    expect(mapsites).not.toContain("demo-hero__rail");
    const css = read("app/globals.css");
    expect(css).toContain(".demo-hero__media {\n  height: 32rem;");
    expect(css).toContain("grid-template-columns: minmax(0, 1fr);");
    expect(css).not.toContain("minmax(0, 0.9fr) minmax(26rem, 1.15fr)");
    expect(css).not.toContain(".demo-hero__rail");
  });

  it("does not look like a login field to Safari / iCloud Keychain", () => {
    expect(DEMO_ADDRESS_INPUT_ID).not.toMatch(/pin|pass|code|user|login|email/i);
    expect(DEMO_ADDRESS_INPUT_NAME).not.toMatch(/pin|pass|code|user|login|email/i);
    expect(builder).not.toContain("<form");
    expect(builder).toContain("addressLabel: d.addressFieldLabel");
    expect(en.demo.addressFieldLabel).toBe("Street address");
    expect(de.demo.addressFieldLabel).toBe("Straßenadresse");
    expect(demoBranch).toContain('autoComplete="off"');
    expect(demoBranch).toContain("ignorePasswordManagers");
    expect(address).toContain('data-1p-ignore={ignorePasswordManagers ? "true" : undefined}');
    expect(address).toContain('data-lpignore={ignorePasswordManagers ? "true" : undefined}');
    expect(address).toContain('data-form-type={ignorePasswordManagers ? "other" : undefined}');
    // Other build-mapsite pages keep the street-address token.
    expect(address).toContain('autoComplete = "street-address"');
    expect(address).toContain('type="text"');
  });

  it("has EN + DE hero copy; Mapsite never carries ™", () => {
    function strings(value: unknown, out: string[] = []): string[] {
      if (typeof value === "string") out.push(value);
      else if (value && typeof value === "object") {
        for (const nested of Object.values(value)) strings(nested, out);
      }
      return out;
    }
    for (const dict of [en, de]) {
      const hero = dict.demo.hero;
      for (const value of strings(hero)) {
        expect(value).toBeTruthy();
        expect(value).not.toMatch(/Mapsite™/);
      }
      expect(hero.headline).not.toMatch(/\bkm\b|kilomet|Mapsite™|FAST Code™|USD|\$|miles?\b|TODO|TBD/i);
      expect(hero.pinCard.body).not.toMatch(/FAST Code|USD|\$|miles?\b/i);
    }
    expect(en.demo.hero.headline).toBe("Demo Mapsites");
    expect(de.demo.hero.headline).toBe("Demo-Mapsites");
    expect(en.demo.hero.headline).not.toBe(de.demo.hero.headline);
    expect("body1" in en.demo.hero).toBe(false);
    expect("body2" in de.demo.hero).toBe(false);
    expect(en.demo.hero.pinCard.body).toBe("Bay St. Lawrence, Nova Scotia");
    expect(de.demo.hero.pinCard.body).toBe("Bay St. Lawrence, Neuschottland");
    expect(en.demo.hero.pinCard.openEbook).toContain("TEB™");
    expect(de.demo.hero.pinCard.openEbook).toContain("TEB™");
  });
});

describe("Marketing page: two halves (Ralf Dec 11, Arun Dec 13)", () => {
  it("puts the North Shore eBook left and the listings eBook right, stacked on mobile", () => {
    expect(mapsites).toContain("grid-cols-1");
    expect(mapsites).toContain("lg:grid-cols-2");
    expect(mapsites.indexOf("marketing-half-north-shore")).toBeLessThan(mapsites.indexOf("marketing-half-listings"));
    expect(mapsites).not.toContain("DemoHeroMap");
    expect(mapsites).not.toContain("demo-hero__media");
    expect(mapsites.match(/<EbookCover/g)?.length).toBe(2);
    expect(mapsites).toContain("MARKETING_NORTH_SHORE.href");
    expect(mapsites).toContain("MARKETING_LISTINGS.href");
    expect(mapsites).toContain('data-testid="marketing-weekly-note"');
    expect(mapsites).toContain('data-testid="marketing-custom-teb-note"');
    expect(mapsites).toContain('data-testid="marketing-custom-teb-explore"');
    expect(mapsites).toContain('data-testid="marketing-auto-teb-assign-fast-code"');
    expect(mapsites).not.toContain("marketing-auto-teb-process");
    expect(mapsites).not.toContain("See how an Auto TEB is made");
    expect(mapsites).not.toContain("Assign your FAST Code");
  });

  it("opens the existing North Shore viewer and the Auto TEB sample book", () => {
    const lib = read("lib/talispros/marketing-ebooks.ts");
    expect(lib).toContain("NSNC_BOOK_HREF");
    expect(lib).toContain('"auto-teb-tidestone-residential"');
    expect(lib).not.toContain('"dw01-the-right-choice-realty-89dt"');
    expect(lib).not.toContain('"preview-dw01-system-ebook"');
    expect(existsSync(resolve("public/system-ebook-preview/auto-teb/market.png"))).toBe(true);
    expect(existsSync(resolve("public/talisbooks/marketing/north-shore-cover.webp"))).toBe(true);
    expect(existsSync(resolve("public/talisbooks/marketing/listings-cover.webp"))).toBe(true);
  });

  it("carries the matching sample notes and buttons in EN and DE with clean copy", () => {
    expect(en.demo.marketing.customTebNote).toBe("Agents, FSBO and Adpro see a custom eBook");
    expect(en.demo.marketing.autoTebNote).toBe(
      "Brokers: build a sample from your own website, like a weekly circular",
    );
    expect(en.demo.marketing.explore).toBe("Explore");
    expect(en.demo.marketing.fastCodeButton).toBe("FAST Code");
    expect(de.demo.marketing.customTebNote).toBe("Agenten, FSBO und Adpro sehen ein individuelles eBook");
    expect(de.demo.marketing.autoTebNote).toBe(
      "Makler: Erstellen Sie ein Muster von Ihrer eigenen Website, wie ein Wochenprospekt",
    );
    expect(de.demo.marketing.explore).toBe("Entdecken");
    expect(de.demo.marketing.fastCodeButton).toBe("FAST Code");
    const left = mapsites.slice(
      mapsites.indexOf("marketing-half-north-shore"),
      mapsites.indexOf("marketing-half-listings"),
    );
    const right = mapsites.slice(mapsites.indexOf("marketing-half-listings"));
    expect(left).toContain('data-testid="marketing-custom-teb-note"');
    expect(left).toContain('data-testid="marketing-custom-teb-explore"');
    expect(left).toContain("MARKETING_NORTH_SHORE.href");
    expect(right).toContain('data-testid="marketing-weekly-note"');
    expect(right).toContain('data-testid="marketing-auto-teb-assign-fast-code"');
    expect(mapsites.match(/marketing-weekly-note/g)?.length).toBe(1);
    expect(mapsites).toContain("rounded-md");
    expect(mapsites).not.toContain("rounded-full");
    const copy = Object.values({ ...en.demo.marketing, ...Object.fromEntries(Object.entries(de.demo.marketing).map(([k, v]) => ["de" + k, v])) }).join(" ");
    expect(copy).not.toMatch(/—|PLACEHOLDER|TODO|TBD/);
    expect(copy).not.toMatch(/scrap|gesammelt|Sammel/i);
    expect(en.demo.marketing.listingsTitle).toBe("Listings eBook");
    expect(en.demo.marketing.northShoreLabel).toBe("Custom TEB");
    expect(en.demo.marketing.listingsLabel).toBe("Auto TEB");
    expect(de.demo.marketing.northShoreLabel).toBe("Custom TEB");
    expect(de.demo.marketing.listingsLabel).toBe("Auto TEB");
    expect("northShoreBody" in en.demo.marketing).toBe(false);
    expect("listingsBody" in en.demo.marketing).toBe(false);
    expect("northShoreBody" in de.demo.marketing).toBe(false);
    expect("listingsBody" in de.demo.marketing).toBe(false);
    expect(mapsites).toContain("{m.northShoreLabel}");
    expect(mapsites).toContain("{m.listingsLabel}");
    expect(mapsites).not.toContain("northShoreBody");
    expect(mapsites).not.toContain("listingsBody");
    expect(mapsites).not.toContain("Bay St. Lawrence");
    expect(mapsites).not.toContain("Auckland");
    expect(de.demo.marketing.listingsTitle).toBe("Inserate-eBook");
    expect(mapsites).not.toMatch(/scrap/i);
  });

  it("shows the covers on the page background, with no white card behind the books or the note", () => {
    expect(mapsites).not.toContain("bg-white");
    expect(mapsites).not.toContain("HALF_CLASS");
    expect(mapsites).not.toContain("rounded-[20px]");
    expect(mapsites).not.toContain("rounded-2xl");
  });
});
