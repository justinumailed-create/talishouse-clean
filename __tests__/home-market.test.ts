import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { en } from "@/lib/i18n/dictionaries/en";
import { de } from "@/lib/i18n/dictionaries/de";
import { TALISU_MKTS_PINS } from "@/lib/talisu/markets-pins";
import { TALISU_US_MKTS_FLAG } from "@/lib/talisu/us-markets-pins";
import {
  HOME_MARKET_MAP_PINS,
  HOME_MARKET_MARKETS,
  HOME_MARKET_PATH,
  HOME_MARKET_TALISHOUSE_PIN,
  HOME_MARKET_US_ROWS,
  homeMarketById,
  homeMarketDisplayName,
  homeMarketEnginePins,
} from "@/lib/talisu/north-america-markets";
import {
  EMPTY_HOME_MARKET_DRAFT,
  HOME_MARKET_AGENT_CODE,
  HOME_MARKET_PHOTO_FALLBACK,
  HOME_MARKET_REQUIRED_STEPS,
  HOME_MARKET_AISHA_ENTRY_CONTEXT,
  HOME_MARKET_PREVIEW_MIN_OPACITY,
  homeMarketAishaDynamicVariables,
  homeMarketAishaFirstMessage,
  homeMarketGoodJob,
  homeMarketPreviewOpacity,
  homeMarketRegisterHref,
  homeMarketStage,
  homeMarketStepsDone,
} from "@/lib/talispros/home-market-flow";
import { TALISPROS_HOME_SYSTEM_DEMO_HREF } from "@/lib/talispros/start-content";
import {
  CENTREFOLD_BOOK_HREF,
  CENTREFOLD_SLIDE_COUNT,
  centrefoldSlideHref,
  createCentrefoldViewerBook,
} from "@/lib/talispros/centrefold-book";
import pages from "@/lib/seo/pages.json";

const read = (p: string) => readFileSync(resolve(p), "utf8");

describe("Home Market map (Ralf, Nov 22)", () => {
  it("has 15 Canada + 30 US market PINs and one Talishouse™ PIN in Canada", () => {
    const canada = HOME_MARKET_MARKETS.filter((pin) => pin.country === "CA");
    const usa = HOME_MARKET_MARKETS.filter((pin) => pin.country === "US");
    expect(canada).toHaveLength(15);
    expect(usa).toHaveLength(30);
    expect(HOME_MARKET_MARKETS).toHaveLength(45);
    const talishouse = HOME_MARKET_MAP_PINS.filter((pin) => pin.kind === "talishouse");
    expect(talishouse).toHaveLength(1);
    const source = TALISU_MKTS_PINS.find((pin) => pin.id === "modular-spaces");
    expect(HOME_MARKET_TALISHOUSE_PIN?.latitude).toBe(source?.latitude);
    expect(HOME_MARKET_TALISHOUSE_PIN?.longitude).toBe(source?.longitude);
    expect(homeMarketEnginePins()).toHaveLength(46);
    expect(new Set(HOME_MARKET_MAP_PINS.map((pin) => pin.id)).size).toBe(46);
  });

  it("uses Arun's 30 rural US anchors with US-flag pins", () => {
    expect(HOME_MARKET_US_ROWS[0]).toMatchObject({
      id: "us01",
      name: "Pacific Northwest & Alaska",
      anchor: "Ellensburg, WA",
      latitude: 46.996,
      longitude: -120.547,
    });
    expect(HOME_MARKET_US_ROWS[29]).toMatchObject({ anchor: "Brooksville, FL" });
    for (const row of HOME_MARKET_US_ROWS) {
      expect(row.latitude).toBeGreaterThan(24);
      expect(row.latitude).toBeLessThan(50);
      expect(row.longitude).toBeLessThan(-66);
      expect(row.longitude).toBeGreaterThan(-125);
    }
    const us = homeMarketById("us07");
    expect(us?.flagUrl).toBe(TALISU_US_MKTS_FLAG);
    expect(us && homeMarketDisplayName(us)).toBe("Rocky Mountain Region");
    expect(homeMarketById("ca-nl")?.name).toBe("Newfoundland & Labrador");
    expect(homeMarketById("talishouse")).toBeNull();
  });

  it("shows no population figures in the data or the page copy", () => {
    expect(JSON.stringify(HOME_MARKET_MAP_PINS)).not.toMatch(/population|million/i);
    for (const dict of [en, de]) {
      expect(JSON.stringify(dict.homeMarket)).not.toMatch(/million|Millionen|Einwohner|population/i);
      expect(JSON.stringify(dict.markets)).not.toMatch(/\d+ (to|bis) \d+ (million|Millionen)/i);
    }
    expect(read("lib/talisu/north-america-markets.ts")).not.toMatch(/population:\s*\d/);
  });

  it("is public, linked from the homepage Build Mapsite button, with SEO", () => {
    expect(HOME_MARKET_PATH).toBe("/home-market");
    expect(TALISPROS_HOME_SYSTEM_DEMO_HREF).toBe(HOME_MARKET_PATH);
    const page = read("app/home-market/page.tsx");
    expect(page).not.toContain("MarketsMapOrGate");
    expect(page).not.toContain("getAdminSessionAccount");
    expect(page).toContain('pageMetadata("/home-market")');
    const entry = (pages as unknown as { pages: Record<string, { en: { title: string; description: string }; de: { description: string } }> }).pages["/home-market"];
    expect(entry.en.title).toContain("Build Mapsite"); // Ralf, Dec 3: page renamed from Claim your Home Market
    expect(entry.en.description).toContain("50 miles / 80 kilometres");
    expect(entry.de.description).toContain("50 Meilen / 80 Kilometern");
    expect(entry.en.description).not.toMatch(/100,000 people/);
    expect(en.homeMarket.selectPin).toBe("Your Home Pin will be the geographic centre to about 50 miles / 80 kilometres.");
    expect(en.meta.talisuMarkets.description).toContain("50 miles / 80 kilometres");
    expect(de.meta.talisuMarkets.description).toContain("50 Meilen / 80 Kilometern");
  });

  it("opens Personalize straight from the visitor's own PIN, without Aisha's script", () => {
    const map = read("components/talispros/home-market/HomeMarketMap.tsx");
    expect(map).toContain("onPersonalize(selectedPlaced)");
    expect(map).not.toContain("AishaConvaiWidget");
    expect(read("components/talispros/home-market/HomeMarketPage.tsx")).not.toContain("AishaConvaiWidget");
  });

  it("keeps site copy free of internal notes and em dashes", () => {
    for (const dict of [en, de]) {
      const values: string[] = [];
      const walk = (node: unknown) => {
        if (typeof node === "string") values.push(node);
        else if (node && typeof node === "object") Object.values(node).forEach(walk);
      };
      walk(dict.homeMarket);
      for (const value of values) expect(value).not.toMatch(/TODO|PLACEHOLDER|lorem|\u2014/i);
    }
  });
});

describe("Personalize flow", () => {
  const market = homeMarketById("us01")!;
  const full = {
    ...EMPTY_HOME_MARKET_DRAFT,
    firstName: "  Sam ",
    accountType: "agent" as const,
    pinPlaced: true,
  };

  it("builds the Home Page up from faint to fully visible", () => {
    expect(homeMarketStepsDone(EMPTY_HOME_MARKET_DRAFT)).toBe(0);
    expect(homeMarketPreviewOpacity(EMPTY_HOME_MARKET_DRAFT, false)).toBe(HOME_MARKET_PREVIEW_MIN_OPACITY);
    const half = homeMarketPreviewOpacity({ ...EMPTY_HOME_MARKET_DRAFT, firstName: "Sam" }, false);
    expect(half).toBeGreaterThan(HOME_MARKET_PREVIEW_MIN_OPACITY);
    expect(half).toBeLessThan(1);
    expect(homeMarketPreviewOpacity(full, false)).toBe(1);
    expect(homeMarketPreviewOpacity(EMPTY_HOME_MARKET_DRAFT, true)).toBe(1);
  });

  it("goes Personalize → Build Mapsite → Register this Market", () => {
    expect(homeMarketStage(EMPTY_HOME_MARKET_DRAFT, false)).toBe("personalize");
    expect(homeMarketStage(full, false)).toBe("build");
    expect(homeMarketStage(full, true)).toBe("register");
    expect(en.homeMarket.personalize).toBe("Personalize");
    expect(en.homeMarket.registerMarket).toBe("Register this Market");
  });

  it("greets by first name after Build Mapsite", () => {
    expect(homeMarketGoodJob(full.firstName, en.homeMarket.goodJob)).toBe(
      "Good job, Sam. Your market is available. We look forward to working with you.",
    );
  });

  it("opens the matching Register button with Aisha's code filled in", () => {
    for (const type of ["broker", "agent", "fsbo", "adpro"] as const) {
      const href = new URL(homeMarketRegisterHref(type, market), "https://x.invalid");
      expect(href.pathname).toBe("/register");
      expect(href.searchParams.get("product")).toBe(type);
      expect(href.searchParams.get("locked")).toBe("code");
      expect(href.searchParams.get("code")).toBe(HOME_MARKET_AGENT_CODE);
      expect(href.searchParams.get("market")).toBe("us01");
    }
    expect(HOME_MARKET_AGENT_CODE).toBe("Aishaa");
    const register = read("app/register/page.tsx");
    expect(register).toContain("initialCode={prefillCode}");
    expect(register).toContain("/^[A-Za-z0-9]{1,24}$/");
    expect(read("components/talisu/RegisterActions.tsx")).toContain("useState(initialCode)");
  });

  it("saves nothing on the server", () => {
    const flow = read("components/talispros/home-market/HomeMarketPersonalize.tsx");
    expect(flow).not.toMatch(/from "@\/app\//);
    expect(flow).not.toContain("fetch(");
    expect(flow).not.toContain("createDemoMapSiteAction");
  });

  it("passes Aisha's v9 Build Mapsite variables and opening line", () => {
    expect(HOME_MARKET_AISHA_ENTRY_CONTEXT).toBe("build_complete");
    const vars = JSON.parse(homeMarketAishaDynamicVariables("  Sam ", market, "agent"));
    expect(vars).toEqual({
      signed_in: "no",
      first_name: "Sam",
      home_market: homeMarketDisplayName(market),
      account_type: "agent",
      entry_context: "build_complete",
    });
    expect(JSON.parse(homeMarketAishaDynamicVariables("", market, null)).account_type).toBe("");
    expect(homeMarketAishaDynamicVariables("<Sam>", market, null)).not.toContain("<");
    expect(homeMarketAishaFirstMessage("Sam")).toBe(
      "Good job, Sam. Your market is available. We look forward to working with you.",
    );
    expect(homeMarketAishaFirstMessage("  ")).toMatch(/^Good job\. Your market is available\./);
    expect(homeMarketAishaFirstMessage("Ralf Meyer")).toBe(
      "Good job, Ralf. Your market is available. We look forward to working with you.",
    );
    expect(homeMarketAishaFirstMessage("Ralf Meyer")).not.toContain("Meyer");
    expect(JSON.parse(homeMarketAishaDynamicVariables(" Ralf  Meyer ", market, null)).first_name).toBe("Ralf");
    expect(homeMarketGoodJob("Ralf Meyer", en.homeMarket.goodJob)).toBe(
      "Good job, Ralf. Your market is available. We look forward to working with you.",
    );
    expect(homeMarketAishaFirstMessage("Sam")).not.toMatch(/[—–]/);
  });

  it("starts the live call from the Build Mapsite click and keeps the text", () => {
    const flow = read("components/talispros/home-market/HomeMarketPersonalize.tsx");
    expect(flow).not.toContain("home-market-hear-aisha");
    expect(flow).toMatch(/setBuiltEdit\(true\);[\s\S]{0,200}setAishaLive\(true\);/);
    expect(flow.match(/setAishaLive\(true\)/g)).toHaveLength(1);
    expect(flow).toMatch(/aishaLive \? \(/);
    expect(flow).toContain("firstMessage={homeMarketAishaFirstMessage(firstName)}");
    expect(flow).toContain('data-testid="home-market-good-job-text"');
    const widget = read("components/talispros/AishaConvaiWidget.tsx");
    expect(widget.match(/override-first-message=\{firstMessage \|\| undefined\}/g)).toHaveLength(2);
    expect("hearAisha" in en.homeMarket).toBe(false);
  });

  it("keeps the start and end call controls fully visible", () => {
    const flow = read("components/talispros/home-market/HomeMarketPersonalize.tsx");
    const live = flow.slice(
      flow.indexOf('data-testid="home-market-aisha-live"') - 180,
      flow.indexOf('data-testid="home-market-aisha-live"') + 80,
    );
    expect(live).toContain("h-[36rem]");
    expect(live).toContain("min-h-[36rem]");
    expect(live).toContain("overflow-visible");
    expect(live).not.toContain("h-[26rem]");
    expect(live).not.toContain("overflow-hidden");
    const banner = read("lib/talispros/hide-elevenlabs-banner.ts");
    const inline = banner.slice(
      banner.indexOf("POWERED_BY_INLINE_STYLE"),
      banner.indexOf("const OPEN_LABEL"),
    );
    expect(inline).toContain('div:has(> [data-pane="speech"]) .sheet');
    expect(inline).toContain("padding-bottom: 6rem");
    expect(inline).toContain("min-height: 5.5rem");
    expect(inline).toContain('data-pane="speech"');
    expect(inline).not.toContain("right: 4.5rem");
    expect(inline).not.toContain("bottom: 1.15rem");
    expect(inline).not.toContain("width: 3.25rem");
    expect(inline).not.toContain("height: 3.25rem");
  });

  it("builds their Mapsite preview with the Home PIN card open", () => {
    const preview = read("components/talispros/home-market/HomePagePreview.tsx");
    const flow = read("components/talispros/home-market/HomeMarketPersonalize.tsx");
    expect(preview).toContain("DemoHeroMap");
    expect(preview).toContain('testId="home-market-preview"');
    expect(preview).toContain("accountLabel={account}");
    expect(preview).not.toContain("TALISU_MKTS_MARKET_HERO");
    expect(preview).not.toContain("previewBookshelf");
    expect(preview).not.toContain("previewManager");
    expect(flow).toContain("pin={pin}");
    expect(preview).not.toMatch(/TODO|PLACEHOLDER|lorem/i);
    expect(HOME_MARKET_PHOTO_FALLBACK).toBe("/talisbooks/centrefold/pages/page-08.webp");
    expect(existsSync(resolve("public", HOME_MARKET_PHOTO_FALLBACK.slice(1)))).toBe(true);
    expect(preview).toContain("HOME_MARKET_PHOTO_FALLBACK");
    expect(preview).toContain('data-testid="home-market-preview-photo"');
    expect(preview).toContain('data-testid="home-market-preview-brokerage"');
    expect(preview).toContain('data-testid="home-market-update-picture"');
    expect(flow).toContain('data-testid="home-market-photo"');
    expect(flow).toContain('data-testid="home-market-photo-thumb"');
    expect(flow).toContain('data-testid="home-market-photo-choose"');
    expect(flow).toContain("h.photoChooseFile");
    expect(flow).toContain("h.photoReplaceFile");
    expect(flow).toContain("h.photoNoFileSelected");
    expect(flow).toContain("photoUrl ? h.photoReplaceFile : h.photoChooseFile");
    expect(flow).toContain("photoUrl ?");
    expect(flow).toContain("onUpdatePicture");
    expect(homeMarketStepsDone({ ...EMPTY_HOME_MARKET_DRAFT, photoUrl: "/tmp/photo.jpg" })).toBe(0);
    expect(HOME_MARKET_REQUIRED_STEPS).toBe(3);
    expect(en.homeMarket.photoLabel.toLowerCase()).toContain("optional");
    expect(de.homeMarket.photoLabel.toLowerCase()).toContain("optional");
    expect(en.homeMarket.photoChooseFile).toBe("Choose File");
    expect(en.homeMarket.photoReplaceFile).toBe("Replace");
    expect(en.homeMarket.photoNoFileSelected).toBe("no file selected");
    expect(de.homeMarket.photoChooseFile).toBe("Datei auswählen");
    expect(de.homeMarket.photoReplaceFile).toBe("Ersetzen");
    expect(de.homeMarket.photoNoFileSelected).toBe("Keine Datei ausgewählt");
    expect(en.homeMarket.photoSelectedAlt).toBe("Selected photo");
    expect(de.homeMarket.photoSelectedAlt).toBe("Ausgewähltes Foto");
    const hero = read("components/talispros/demo-mapsite/DemoHeroMap.tsx");
    expect(hero).toContain("gm-err-container");
    expect(hero).toContain("map-idle-backdrop");
    expect(hero).toContain("map-idle-pin");
    expect(hero).toContain("border border-[#046BD9]/40");
    expect(hero).toContain("text-[#035bb8]");
    expect(hero).toContain("bg-[linear-gradient(180deg,#ffffff_0%,#f4f4f5_100%)]");
    expect(flow).toContain("h-[38rem]");
    expect(en.homeMarket.previewLabel).toBe("Your Mapsite");
    expect(de.homeMarket.previewLabel).toBe("Ihre Mapsite");
  });
});


describe("Centrefolds demo eBook (20 pages)", () => {
  it("has 20 slides on disk and opens in the viewer", () => {
    expect(CENTREFOLD_SLIDE_COUNT).toBe(20);
    for (let slide = 1; slide <= 20; slide += 1) {
      expect(existsSync(resolve("public", centrefoldSlideHref(slide).slice(1)))).toBe(true);
    }
    for (const file of ["front-cover.webp", "back-cover.webp", "pin.webp", "Centrefolds.pdf"]) {
      expect(existsSync(resolve("public/talisbooks/centrefold", file))).toBe(true);
    }
    const book = createCentrefoldViewerBook("en");
    expect(book.pages).toHaveLength(2 + 19 * 2);
    expect(CENTREFOLD_BOOK_HREF).toBe("/talisbooks/viewer/centrefolds");
    expect(read("lib/talisbooks/viewer/load-book.ts")).toContain("createCentrefoldViewerBook(locale)");
  });

  it("replaces North Shore Nature Centre on the demo Mapsite PIN", () => {
    const hero = read("components/talispros/demo-mapsite/DemoHeroMap.tsx");
    expect(hero).toContain("CENTREFOLD_BOOK_HREF");
    expect(hero).not.toContain("NSNC_");
    expect(en.demo.hero.pinCard.openEbook).toBe("Open the Centrefolds TEB™");
  });
});

describe("Ralf, Nov 23: place your own PIN, zoom, Webster book, celebration, Mapsites Built", () => {
  it("shows no fixed market PINs on the public map, only the Talishouse™ PIN", async () => {
    const mod = await import("@/lib/talisu/north-america-markets");
    expect(mod.HOME_MARKET_PUBLIC_PINS.map((pin) => pin.id)).toEqual(["talishouse"]);
    expect(mod.homeMarketPublicEnginePins(null)).toEqual([]);
    const map = read("components/talispros/home-market/HomeMarketMap.tsx");
    expect(map).toContain("homeMarketPublicEnginePins");
    expect(map).not.toContain("HOME_MARKET_MAP_PINS");
  });

  it("turns a placed PIN into the visitor's Home Market and back from the URL", async () => {
    const mod = await import("@/lib/talisu/north-america-markets");
    const placed = mod.placedHomeMarket({
      latitude: 46.0878123,
      longitude: -64.7782456,
      address: "123 Main St, Moncton, NB E1C 1A1, Canada",
    })!;
    expect(placed.id).toBe("pin-46.08781_-64.77825");
    expect(placed.country).toBe("CA");
    expect(placed.name).toBe("Moncton, NB E1C 1A1");
    expect(mod.isPlacedHomeMarket(placed)).toBe(true);
    const back = mod.homeMarketFromParams(placed.id, placed.address);
    expect(back?.latitude).toBe(46.08781);
    expect(back?.name).toBe("Moncton, NB E1C 1A1");
    expect(mod.homeMarketFromParams("pin-99_-500", "")).toBeNull();
    expect(mod.homeMarketFromParams("us07", null)?.name).toBe("Rocky Mountain Region");
    expect(mod.placedHomeMarket({ latitude: 40.7, longitude: -74, address: "Newark, NJ 07102, USA" })?.country).toBe("US");
    const href = new URL(homeMarketRegisterHref("broker", placed), "https://x.invalid");
    expect(href.searchParams.get("market")).toBe(placed.id);
  });

  it("counts the placed PIN as a done step in Personalize", () => {
    const flow = read("components/talispros/home-market/HomeMarketPersonalize.tsx");
    expect(flow).toContain("if (isPlacedHomeMarket(market)) return true;");
    expect(flow).toContain('streetAddress: market.address ?? ""');
  });

  it("has always-visible zoom in, zoom out and reset buttons", () => {
    const map = read("components/talispros/home-market/HomeMarketMap.tsx");
    for (const id of ["home-market-zoom-in", "home-market-zoom-out", "home-market-zoom-reset"]) {
      expect(map).toContain(`data-testid="${id}"`);
    }
    expect(en.homeMarket.zoomOut).toBe("Zoom out");
    expect(de.homeMarket.zoomOut).toBe("Verkleinern");
  });

  it("keeps one headline, the Tsplits™ Mapsites header, and drops the old left line", () => {
    const page = read("components/talispros/home-market/HomeMarketPage.tsx");
    expect(page).not.toContain("aishaLine");
    expect("aishaLine" in en.homeMarket).toBe(false);
    expect(en.homeMarket.kicker).toBe("Tsplits™ Mapsites");
    expect(en.homeMarket.selectPin).toBe(
      "Your Home Pin will be the geographic centre to about 50 miles / 80 kilometres.",
    );
    expect(de.homeMarket.selectPin).toBe(
      "Ihr Home-PIN wird der geografische Mittelpunkt von etwa 50 Meilen / 80 Kilometern sein.",
    );
    expect(en.homeMarket.intro).toContain("50 miles / 80 kilometres");
    expect(de.homeMarket.intro).toContain("50 Meilen / 80 Kilometern");
    expect(en.homeMarket.aishaName).toBe("Aisha C.");
    expect(de.homeMarket.aishaName).toBe("Aisha C.");
    expect(en.homeMarket).not.toHaveProperty("aishaRole");
    expect(de.homeMarket).not.toHaveProperty("aishaRole");
    expect(en.homeMarket).not.toHaveProperty("aishaFootnote");
    expect(de.homeMarket).not.toHaveProperty("aishaFootnote");
    expect(en.homeMarket.previewManager).toBe("Your Marketing Manager");
    expect(JSON.stringify(en.homeMarket)).not.toMatch(/100,000 people/);
    expect(JSON.stringify(de.homeMarket)).not.toMatch(/100\.000 Menschen/);
    for (const dict of [en, de]) {
      expect(dict.homeMarket.intro).not.toMatch(/Each PIN is one market|Jeder PIN ist ein Markt/);
    }
  });

  it("keeps one Address field on the left with the PIN slot right under it and no Contact Us form", () => {
    const page = read("components/talispros/home-market/HomeMarketPage.tsx");
    const searchAt = page.indexOf("<HomeMarketPlaceFields");
    const pinAt = page.indexOf('data-testid="home-market-pin-slot"');
    expect(searchAt).toBeGreaterThan(-1);
    expect(searchAt).toBeLessThan(pinAt);
    expect(page).not.toContain("ContactColumn");
    expect(page).not.toContain("RequestContactForm");
    expect(page).toContain("addressLabel");
    expect(page).toContain("lookupHomeMarketQuery");
    expect(page).not.toContain("home-market-postal");
    expect(page).not.toContain("postalLabel");
    expect(page).not.toContain("orClaimBelow");
    expect(page).not.toContain('data-testid="claim-fast-code-entry"');
    expect(page).not.toContain("haveFastCode");
    expect(page).not.toContain("TalisprosHomeFastCodeEntry");
    expect(page).not.toContain("generateFastCode");
    expect(page).not.toContain("checkRegisterPinAction");
    expect("haveFastCode" in en.homeMarket).toBe(false);
    expect("orClaimBelow" in en.homeMarket).toBe(false);
    expect("orClaimBelow" in de.homeMarket).toBe(false);
    expect(en.homeMarket.addressLabel).toBe("Address");
    expect("postalLabel" in en.homeMarket).toBe(false);
    // The Catalogue link moved with the Income Units card to Space Capsules (Arun, Dec 14).
    expect(read("components/talispros/space-capsules/IncomeUnitsCard.tsx")).toContain('href="/catalogue"');
  });

  it("uses Zip / Postal Code wording on the Home Market search (Ralf, Nov 23)", () => {
    expect(en.homeMarket.intro).toContain("zip / postal code");
    expect(en.homeMarket.searchLabel).toBe("Search your address or zip / postal code");
    expect(en.homeMarket.searchPlaceholder).toBe("Your address or zip / postal code");
    expect(en.homeMarket.searchNotFound).toContain("zip / postal code");
    expect(de.homeMarket.intro).toContain("PLZ / Postleitzahl");
    expect(de.homeMarket.searchLabel).toBe("Suchen Sie Ihre Adresse oder PLZ / Postleitzahl");
    expect(de.homeMarket.searchPlaceholder).toBe("Ihre Adresse oder PLZ / Postleitzahl");
    expect(de.homeMarket.searchNotFound).toContain("PLZ / Postleitzahl");
  });

  it("draws the visitor's own PIN as solid red with a white circular centre", async () => {
    const mod = await import("@/lib/talisu/north-america-markets");
    const placed = mod.placedHomeMarket({
      latitude: 46.08,
      longitude: -64.78,
      address: "Moncton, NB, Canada",
    })!;
    const engine = mod.homeMarketPlacedEnginePin(placed);
    expect(mod.HOME_MARKET_OWN_PIN_COLOR).toBe("#E53935");
    expect(engine.color).toBe(mod.HOME_MARKET_OWN_PIN_COLOR);
    expect(engine.metadata).not.toHaveProperty("customLogoUrl");
    expect(engine.metadata?.icon).toBe("none");
    expect(engine.metadata?.whiteCenter).toBe(true);
    expect(read("components/talisu/MarketsMapsitesMap.tsx")).toContain("HOME_MARKET_OWN_PIN_COLOR");
    expect(read("components/talispros/home-market/HomePagePreview.tsx")).toContain("HOME_MARKET_OWN_PIN_COLOR");
  });

  it("opens Webster's Income Units book from the Talishouse™ PIN, Catalogue next", async () => {
    const book = await import("@/lib/talispros/webster-book");
    expect(book.WEBSTER_BOOK_HREF).toBe("/income-units");
    expect(book.websterBookPages()).toHaveLength(8);
    for (const page of book.websterBookPages()) {
      expect(existsSync(resolve("public", page.src.slice(1)))).toBe(true);
    }
    // The Income Units card moved from the Build Mapsite map to Space Capsules (Arun, Dec 14).
    const map = read("components/talispros/home-market/HomeMarketMap.tsx");
    expect(map).not.toContain("TalishouseCard");
    const card = read("components/talispros/space-capsules/IncomeUnitsCard.tsx");
    expect(card).toContain("WEBSTER_BOOK_HREF");
    expect(card).toContain('href="/catalogue"');
    const viewer = read("components/talispros/webster-book/WebsterBook.tsx");
    expect(viewer).toContain("CATALOGUE_HREF");
    expect(viewer).toContain("WEBSTER_CALL_HREF");
    expect(book.WEBSTER_CALL_HREF).toBe("/webster/project?call=1");
    expect(en.homeMarket.bookCallCta).toBe("Talk to Webster about a project");
    expect(de.homeMarket.bookCallCta).toBe("Mit Webster über ein Projekt sprechen");
    expect(viewer).toContain("IncomeLostBand");
    expect(viewer).toContain("100cqh");
    expect(viewer).toContain('aspectRatio: "792 / 612"');
    expect(viewer).not.toContain("100dvh-15rem");
    expect(en.homeMarket.bookLossTitle).not.toMatch(/\d/);
    expect(en.homeMarket.bookLossBody).not.toMatch(/\$\s?\d/);
    expect(en.homeMarket.seeCatalogue).toBe("See the Catalogue");
    expect(de.homeMarket.seeCatalogue).toBe("Zum Katalog");
    expect(en.homeMarket.proposeProject).toBe("Propose a Project");
    expect(de.homeMarket.proposeProject).toBe("Projekt vorschlagen");
    expect(viewer).toContain('data-testid="webster-book-catalogue"');
    expect(viewer).toContain('data-testid="webster-book-propose-end"');
    expect(viewer).toContain('data-testid="webster-book-call-cta"');
    expect(viewer).not.toContain("webster-book-catalogue-end");
  });

  it("celebrates Build Mapsite and keeps a single Register this Market pill", () => {
    const flow = read("components/talispros/home-market/HomeMarketPersonalize.tsx");
    expect(flow).toMatch(/setAishaLive\(true\);\s*setCelebrate\(true\);/);
    expect(flow).toContain("<HomeMarketCelebration");
    const preview = read("components/talispros/home-market/HomePagePreview.tsx");
    expect(preview).not.toContain('data-testid="home-market-add-pins"');
    expect(preview).not.toContain("home-market-add-pins-register");
    expect(preview).not.toContain("addPinsKicker");
    expect(preview).not.toContain("addPinsCta");
    expect(en.homeMarket.congratsTitleName).toBe("Congratulations, {name}!");
  });

  it("removes US anchor-city names from public market names and map cards", () => {
    expect(read("lib/talisu/us-markets-pins.ts")).not.toContain("copy.us.anchorsLabel}: ${pin.anchors");
  });
});


describe("Home Market listing labels", () => {
  it("uses Desired Mapsite Name and keeps the built Mapsite preview free of a second Register card", async () => {
    const { en } = await import("../lib/i18n/dictionaries/en");
    const { de } = await import("../lib/i18n/dictionaries/de");
    expect(en.homeMarket.sampleRole).toBe("Desired Mapsite Name");
    expect(de.homeMarket.sampleRole).toBe("Gewünschter Mapsite-Name");
    expect("addListingId" in en.homeMarket).toBe(false);
    expect("addListingId" in de.homeMarket).toBe(false);
    expect("addPinsKicker" in en.homeMarket).toBe(false);
    expect("addPinsTitle" in en.homeMarket).toBe(false);
    expect("addPinsBody" in en.homeMarket).toBe(false);
    expect("addPinsCta" in en.homeMarket).toBe(false);
    expect("addPinsKicker" in de.homeMarket).toBe(false);
    expect("addPinsTitle" in de.homeMarket).toBe(false);
    expect("addPinsBody" in de.homeMarket).toBe(false);
    expect("addPinsCta" in de.homeMarket).toBe(false);
    const preview = read("components/talispros/home-market/HomePagePreview.tsx");
    expect(preview).not.toContain("t.addListingId");
    expect(preview).not.toContain("home-market-add-listing-id");
    expect(preview).not.toContain("Register and add PINs");
  });
});

describe("Ralf, Dec 21: one Register pill and Claim draft survives Back", () => {
  const pin = {
    streetAddress: "123 Main St, Moncton, NB",
    latitude: "46.08781",
    longitude: "-64.77825",
    manualPlacement: true,
    reverseGeocodedAddress: "123 Main St, Moncton, NB",
    mapZoom: 12,
    mlsUrl: "",
    brokerUrl: "",
    pinWriteup: "",
    futurePinColor: "#1A73E8",
    futurePinIcon: "none",
    futurePinBorder: "none",
    futurePinLabel: "",
    futurePinWhiteCenter: false,
    futurePinAnimated: false,
    futurePinCategoryBadge: null,
  };

  function memoryStorage(): {
    getItem: (key: string) => string | null;
    setItem: (key: string, value: string) => void;
    removeItem: (key: string) => void;
    data: Map<string, string>;
  } {
    const data = new Map<string, string>();
    return {
      data,
      getItem: (key) => data.get(key) ?? null,
      setItem: (key, value) => {
        data.set(key, value);
      },
      removeItem: (key) => {
        data.delete(key);
      },
    };
  }

  it("keeps only the left-hand Register this Market pill after Build Mapsite", () => {
    const preview = read("components/talispros/home-market/HomePagePreview.tsx");
    const flow = read("components/talispros/home-market/HomeMarketPersonalize.tsx");
    expect(preview).not.toContain("home-market-add-pins");
    expect(preview).not.toContain("addPinsCta");
    expect(preview).not.toContain("registerHref");
    expect(flow).toContain('data-testid="home-market-action"');
    expect(flow).toContain("h.registerMarket");
    expect(flow).toContain("homeMarketRegisterHref(accountType, market)");
    expect(flow).not.toContain("registerHref={registerHref}");
    expect(en.homeMarket.registerMarket).toBe("Register this Market");
    expect(de.homeMarket.registerMarket).toBe("Diesen Markt registrieren");
    const market = homeMarketById("us01")!;
    for (const type of ["broker", "agent", "fsbo", "adpro"] as const) {
      const href = new URL(homeMarketRegisterHref(type, market), "https://x.invalid");
      expect(href.pathname).toBe("/register");
      expect(href.searchParams.get("product")).toBe(type);
      expect(href.searchParams.get("locked")).toBe("code");
      expect(href.searchParams.get("code")).toBe(HOME_MARKET_AGENT_CODE);
      expect(href.searchParams.get("market")).toBe("us01");
    }
  });

  it("saves and restores the Claim form and built Mapsite from localStorage", async () => {
    const {
      HOME_MARKET_CLAIM_DRAFT_LATEST_KEY,
      clearHomeMarketClaimDraft,
      homeMarketClaimDraftKey,
      readHomeMarketClaimDraft,
      parseHomeMarketClaimDraft,
      readLatestHomeMarketClaimDraft,
      writeHomeMarketClaimDraft,
    } = await import("@/lib/talispros/home-market-claim-draft");
    const storage = memoryStorage();
    writeHomeMarketClaimDraft(
      {
        marketId: "pin-46.08781_-64.77825",
        place: "123 Main St, Moncton, NB",
        firstName: "Ralf",
        accountType: "broker",
        brokerage: "Meyer Realty",
        photoUrl: "",
        pin,
        built: true,
      },
      storage,
    );
    expect(storage.getItem(HOME_MARKET_CLAIM_DRAFT_LATEST_KEY)).toBe("pin-46.08781_-64.77825");
    const restored = readHomeMarketClaimDraft("pin-46.08781_-64.77825", storage);
    expect(restored).toMatchObject({
      firstName: "Ralf",
      accountType: "broker",
      brokerage: "Meyer Realty",
      built: true,
      place: "123 Main St, Moncton, NB",
    });
    expect(restored?.pin.streetAddress).toBe("123 Main St, Moncton, NB");
    expect(readLatestHomeMarketClaimDraft(storage)?.firstName).toBe("Ralf");
    expect(readHomeMarketClaimDraft("us01", storage)).toBeNull();
    expect(parseHomeMarketClaimDraft("{not json")).toBeNull();
    expect(parseHomeMarketClaimDraft(JSON.stringify({ version: 1, marketId: "us01" }))).toBeNull();
    expect(restored?.savedAt).toBeGreaterThan(0);
    const expired = parseHomeMarketClaimDraft(
      JSON.stringify({ ...restored, savedAt: Date.now() - 25 * 60 * 60 * 1000 }),
    );
    expect(expired).toBeNull();
    const kept = parseHomeMarketClaimDraft(
      JSON.stringify({ ...restored, savedAt: Date.now() - 23 * 60 * 60 * 1000 }),
    );
    expect(kept?.firstName).toBe("Ralf");

    writeHomeMarketClaimDraft(
      {
        marketId: "pin-46.08781_-64.77825",
        place: "123 Main St, Moncton, NB",
        firstName: "Ralf",
        accountType: "broker",
        brokerage: "Meyer Realty",
        photoUrl: "",
        pin,
        built: false,
      },
      storage,
    );
    expect(readHomeMarketClaimDraft("pin-46.08781_-64.77825", storage)?.built).toBe(false);
    expect(readHomeMarketClaimDraft("pin-46.08781_-64.77825", storage)?.firstName).toBe("Ralf");

    clearHomeMarketClaimDraft("pin-46.08781_-64.77825", storage);
    expect(storage.getItem(homeMarketClaimDraftKey("pin-46.08781_-64.77825"))).toBeNull();
    expect(readLatestHomeMarketClaimDraft(storage)).toBeNull();
  });

  it("wires localStorage restore into the Claim page and keeps it after Back to the map", () => {
    const flow = read("components/talispros/home-market/HomeMarketPersonalize.tsx");
    const page = read("components/talispros/home-market/HomeMarketPage.tsx");
    expect(flow).toContain("getHomeMarketClaimDraftSnapshot(market.id)");
    expect(flow).toContain("writeHomeMarketClaimDraft");
    expect(flow).toContain("persistDraft(true)");
    expect(flow).toContain("useSyncExternalStore");
    expect(flow).toContain("h.registerHint");
    expect(flow).not.toContain("homeMarketGoodJob(firstName, h.goodJob)");
    expect(page).toContain("getLatestHomeMarketClaimDraftSnapshot");
    expect(page).not.toContain("clearHomeMarketClaimDraft(activeMarket.id)");
    expect(page).toContain("setMapOnly(true)");
    expect(read("lib/talispros/home-market-claim-draft.ts")).toContain("localStorage");
    expect(read("lib/talispros/home-market-claim-draft.ts")).toContain("HOME_MARKET_CLAIM_DRAFT_TTL_MS");
  });
});

describe("Ralf, Dec 21: Claim Market, account levels, preview flag and GEB label", () => {
  it("renames the homepage and Claim submit CTA to Claim Market", () => {
    expect(en.home.systemDemo).toBe("Claim Market");
    expect(de.home.systemDemo).toBe("Markt sichern");
    expect(en.homeMarket.buildMapsite).toBe("Claim Market");
    expect(de.homeMarket.buildMapsite).toBe("Markt sichern");
    expect(en.homeMarket.brokerageLabel).toBe("Business Name");
    expect(de.homeMarket.brokerageLabel).toBe("Firmenname");
  });

  it("shows Root, Derivative, FSBO and Adpro labels while keeping broker/agent routes", () => {
    expect(en.homeMarket.accountLabel).toBe("What best describes you?");
    expect(de.homeMarket.accountLabel).toBe("Was beschreibt Sie am besten?");
    expect(en.homeMarket.accountLabel).not.toBe("Account type");
    expect(de.homeMarket.accountLabel).not.toBe("Kontotyp");
    const personalize = read("components/talispros/home-market/HomeMarketPersonalize.tsx");
    const firstNameAt = personalize.indexOf('data-testid="home-market-first-name"');
    const brokerageAt = personalize.indexOf('data-testid="home-market-brokerage"');
    const accountAt = personalize.indexOf("{h.accountLabel}");
    const photoAt = personalize.indexOf('data-testid="home-market-photo"');
    expect(firstNameAt).toBeGreaterThan(-1);
    expect(brokerageAt).toBeGreaterThan(firstNameAt);
    expect(accountAt).toBeGreaterThan(brokerageAt);
    expect(photoAt).toBeGreaterThan(accountAt);
    expect(en.homeMarket.accountTypes.broker).toBe("Root - others use your Mapsite to advertise");
    expect(en.homeMarket.accountTypes.agent).toBe("Derivative - you are using Root Mapsites to advertise");
    expect(en.homeMarket.accountTypes.fsbo).toBe("FSBO - you are selling your own assets");
    expect(en.homeMarket.accountTypes.adpro).toBe("Adpro - you are establishing virtual markets");
    expect(en.homeMarket.accountLevels).toEqual({
      broker: "Root",
      agent: "Derivative",
      fsbo: "FSBO",
      adpro: "Adpro",
    });
    expect(de.homeMarket.accountLevels).toEqual(en.homeMarket.accountLevels);
    const flow = read("components/talispros/home-market/HomeMarketPersonalize.tsx");
    expect(flow).toContain("{h.accountLabel}");
    expect(flow).toContain("h.accountTypes[type]");
    expect(flow).toContain('data-testid="home-market-aisha-label"');
    expect(flow).toContain("{h.aishaName}");
    expect(flow).not.toContain("h.aishaFootnote");
    expect(flow).not.toContain("h.aishaRole");
    expect(flow).toContain("homeMarketMap");
    const market = homeMarketById("us01")!;
    expect(new URL(homeMarketRegisterHref("broker", market), "https://x.invalid").searchParams.get("product")).toBe("broker");
    expect(new URL(homeMarketRegisterHref("agent", market), "https://x.invalid").searchParams.get("product")).toBe("agent");
  });

  it("uses a 16:9 green-screen flag, left-column pointer text, and uniform explainers", async () => {
    const { HOME_MARKET_FLAG_IMAGE } = await import("@/lib/talispros/home-market-flow");
    expect(HOME_MARKET_FLAG_IMAGE).toBe("/talisbooks/centrefold/green-screen-16x9.webp");
    expect(existsSync(resolve("public", HOME_MARKET_FLAG_IMAGE.slice(1)))).toBe(true);
    const preview = read("components/talispros/home-market/HomePagePreview.tsx");
    expect(preview).toContain("HOME_MARKET_FLAG_IMAGE");
    expect(preview).toContain("pinImageWide");
    expect(preview).toContain("t.previewContinue");
    expect(preview).toContain("t.accountLevels");
    expect(preview).toContain("explainerUniform");
    expect(preview).not.toContain("draft.homeAddress");
    expect(en.homeMarket.previewContinue).toBe(
      "Please continue to register this market by proceeding on the left",
    );
    expect(de.homeMarket.previewContinue).toBe(
      "Bitte fahren Sie links fort, um diesen Markt zu registrieren",
    );
    expect(en.homeMarket.pinActions.url).toBe(en.mapsite.pinActions.url);
    expect(en.homeMarket.pinActions.teb).toContain("Tsplits™ eBook");
    expect(en.homeMarket.pinActions.tva).toContain("(up to) 10-scene presentation narrated by you");
    expect(en.homeMarket.pinActions.ttv).toContain("your very own in-house online TV Channel");
    expect(en.homeMarket.pinActions.teb).not.toMatch(/Mapsite™/);
    const explainer = read("components/talispros/mapsite/PinActionExplainer.tsx");
    expect(explainer).toContain("uniform");
    expect(explainer).toContain("bg-neutral-950");
    expect(explainer).toContain("text-[12px]");
    expect(explainer).toContain('color: "#ffffff"');
    expect(explainer).toContain('placement === "right"');
    expect(explainer).toContain("maxWidth: maxWidthPx");
    const hero = read("components/talispros/demo-mapsite/DemoHeroMap.tsx");
    expect(hero).toContain("aspect-video");
    expect(hero).toContain("explainerCopy");
    expect(hero).toContain('action="banner"');
    expect(hero).toContain('placement="right"');
    expect(hero).toContain("whitespace-nowrap");
    expect(en.homeMarket.pinActions.banner).toBe(
      "Update your cover image that best describes your PIN",
    );
    expect(de.homeMarket.pinActions.banner).toBe(
      "Aktualisieren Sie Ihr Titelbild, das Ihren PIN am besten beschreibt",
    );
    expect(en.mapsite.pinActions.banner).toBe(en.homeMarket.pinActions.banner);
    expect(de.mapsite.pinActions.banner).toBe(de.homeMarket.pinActions.banner);
    expect(en.homeMarket.pinActions.banner).not.toContain("\u2014");
    expect(de.homeMarket.pinActions.banner).not.toContain("\u2014");
  });
});
