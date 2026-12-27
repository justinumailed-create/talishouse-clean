import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { en } from "@/lib/i18n/dictionaries/en";
import { de } from "@/lib/i18n/dictionaries/de";
import pages from "@/lib/seo/pages.json";
import { PMC_MEDIA_DIRECTORY, pmcMediaCountries, pmcMediaRows } from "@/lib/talisu/pmc-media-directory";

const clientSrc = readFileSync(
  path.resolve(__dirname, "../components/talisu/pmc/MediaDirectoryClient.tsx"),
  "utf8",
);
const pageSrc = readFileSync(path.resolve(__dirname, "../app/talisu/media-directory/page.tsx"), "utf8");
const activitySrc = readFileSync(
  path.resolve(__dirname, "../app/talisu/media-directory/activity/page.tsx"),
  "utf8",
);

const EN_PLACEMENT =
  "PINs in {country} are placed in 10 day cycles, one week on, three days off. We are using exposure automation, which means our bots probe for open syndication slots and place listings automatically. About 70% of our actionable prospect contacts come to us this way.";
const EN_PLACEMENT_GLOBAL =
  "PINs worldwide are placed in 10 day cycles, one week on, three days off. We are using exposure automation, which means our bots probe for open syndication slots and place listings automatically. About 70% of our actionable prospect contacts come to us this way.";
const EN_PLACEMENT_PLAIN =
  "PINs are placed in 10 day cycles, one week on, three days off. We are using exposure automation, which means our bots probe for open syndication slots and place listings automatically. About 70% of our actionable prospect contacts come to us this way.";

describe("PMC Media Directory", () => {
  it("internal rows still carry no outlet URLs", () => {
    const rows = pmcMediaRows();
    expect(rows).toHaveLength(PMC_MEDIA_DIRECTORY.length);
    for (const row of rows) {
      expect(JSON.stringify(row)).not.toMatch(/https?:\/\/|www\./);
    }
  });

  it("public directory lists countries only, with no outlet identities or old write-up", () => {
    const countries = pmcMediaCountries();
    expect(countries.length).toBeGreaterThan(10);
    expect(countries.length).toBeLessThan(PMC_MEDIA_DIRECTORY.length);
    const names = countries.map((row) => row.location);
    expect(new Set(names).size).toBe(names.length);
    expect(JSON.stringify(countries)).not.toMatch(/Properstar|Fang\.com|99acres/i);
    expect(pageSrc).toContain("pmcMediaCountries");
    expect(pageSrc).toContain("AdviserLayout");
    expect(pageSrc).not.toContain("t.media.activityLink");
    expect(pageSrc).not.toContain("pmc-media-activity-link");
    expect(pageSrc).toContain("t.media.pageHeading");
    expect(pageSrc).not.toContain("pmcMediaRows");
    expect(pageSrc).not.toContain("t.media.intro");
    expect(pageSrc).not.toContain("t.media.syndicationNote");
    expect(clientSrc).toContain("pmc-media-countries");
    expect(clientSrc).not.toMatch(/outlet|Properstar|Syndicated/);
    expect(en.pmc.media.pageHeading).toBe("Media Directory");
    expect(de.pmc.media.activityLink).not.toBe(en.pmc.media.activityLink);
  });

  it("asks for a FAST Code at the top and shows that account's real PINs with the placement note", () => {
    expect(clientSrc).toContain("pmc-media-fastcode-form");
    expect(clientSrc).toContain("pmc-media-fastcode-code");
    expect(clientSrc).toContain("t.pinsPlacementNote");
    expect(clientSrc).toContain("t.countryPinsLead");
    expect(clientSrc).toContain("PMC_PATHS.mediaDirectory");
    expect(pageSrc).toContain("loadPinPlacementsForFastCode");
    expect(pageSrc).toContain("firstParam(params.fastCode)");
    expect(pageSrc).not.toContain("resolveVisitorFastCode");
    expect(pageSrc).not.toContain("pmcMediaRows");
    expect(clientSrc).toContain("defaultValue={pinState.typed}");
    expect(en.pmc.media.pinsPlacementNote).toBe(EN_PLACEMENT_PLAIN);
    expect(en.pmc.media.pinsPlacementNote).not.toMatch(/\{country\}|China|Canada|Global/);
    expect(de.pmc.media.pinsPlacementNote).toContain("handlungsrelevanten");
    expect(de.pmc.media.pinsPlacementNote).not.toBe(en.pmc.media.pinsPlacementNote);
    expect(clientSrc).toContain("<strong>{boldWord}</strong>");
    expect(en.pmc.media.countryNoLogActionable).toBe("actionable");
    expect(de.pmc.media.countryNoLogActionable).toBe("handlungsrelevanten");
  });

  it("each country opens a panel with the placement note and no second FAST Code form", () => {
    expect(clientSrc).toContain("pmc-media-country-panel");
    expect(clientSrc).toContain("pmc-media-country");
    expect(clientSrc).toContain("t.countryNoLog");
    expect(clientSrc).toContain("t.countryNoLogGlobal");
    expect(clientSrc).not.toContain("pmc-media-country-form");
    expect(clientSrc).not.toContain("t.countryNeedCode");
    expect(clientSrc).not.toMatch(/TODO|PLACEHOLDER|scraped|Kyptronix/);
    expect(en.pmc.media.countryNoLog).toBe(EN_PLACEMENT);
    expect(en.pmc.media.countryNoLogGlobal).toBe(EN_PLACEMENT_GLOBAL);
    expect(en.pmc.media.countryNoLog).toContain("actionable");
    expect(en.pmc.media.countryNoLog).not.toContain("Actionable");
    expect(en.pmc.media.countryNoLog).not.toContain("does not yet record");
    expect(de.pmc.media.countryNoLog).toContain("{country}");
    expect(de.pmc.media.countryNoLogGlobal).toContain("PINs weltweit");
    expect(de.pmc.media.countryNoLog).toContain("handlungsrelevanten");
    expect(en.pmc.media.countryListed).toContain("Tsplits™");
    expect(de.pmc.media.countryListed).toContain("Tsplits™");
    expect(en.pmc.media.countryHint).not.toMatch(/what is recorded/i);
    expect(de.pmc.media.countryHint).not.toMatch(/Aufzeichnungsstand/);
    const seo = (
      pages as unknown as {
        pages: Record<string, { en: { description: string }; de: { description: string } }>;
      }
    ).pages["/talisu/media-directory"];
    expect(seo.en.description).not.toMatch(/what is recorded/i);
    expect(seo.de.description).not.toMatch(/Aufzeichnungsstand/);
    for (const value of [
      en.pmc.media.countryHint,
      en.pmc.media.countryListed,
      en.pmc.media.countryNoLog,
      en.pmc.media.countryNoLogGlobal,
      en.pmc.media.pinsPlacementNote,
      en.pmc.media.countryNeedCode,
      en.pmc.media.countryPinsLead,
      en.pmc.media.countryPinsHint,
      en.pmc.media.countryPlacedOn,
      de.pmc.media.countryHint,
      de.pmc.media.countryListed,
      de.pmc.media.countryNoLog,
      de.pmc.media.countryNoLogGlobal,
      de.pmc.media.pinsPlacementNote,
      de.pmc.media.countryNeedCode,
      de.pmc.media.countryPinsLead,
      de.pmc.media.countryPinsHint,
      de.pmc.media.countryPlacedOn,
      seo.en.description,
      seo.de.description,
    ]) {
      expect(value).not.toMatch(/\u2014|\u2013/);
      expect(value).not.toMatch(/TODO|PLACEHOLDER|scraped|Kyptronix/i);
    }
  });

  it("opens with an empty FAST Code box unless the lookup form submitted a code", () => {
    expect(pageSrc).not.toContain("resolveVisitorFastCode");
    expect(pageSrc).toContain("const typed = firstParam(params.fastCode);");
    expect(pageSrc).toContain("typed,");
    expect(clientSrc).toContain('name="fastCode"');
    expect(clientSrc).toContain("defaultValue={pinState.typed}");
    expect(clientSrc).toContain("action={PMC_PATHS.mediaDirectory}");
    const inbound = [
      readFileSync(path.resolve(__dirname, "../app/register/page.tsx"), "utf8"),
      readFileSync(path.resolve(__dirname, "../components/talisu/RegisterProductCheckout.tsx"), "utf8"),
      readFileSync(path.resolve(__dirname, "../lib/talisu/markets-pins.ts"), "utf8"),
      readFileSync(path.resolve(__dirname, "../app/talisu/media-directory/activity/page.tsx"), "utf8"),
    ].join("\n");
    expect(inbound).toContain('href: PMC_PATHS.mediaDirectory');
    expect(inbound).toContain("href={PMC_PATHS.mediaDirectory}");
    expect(inbound).toContain('href: "/talisu/media-directory"');
    expect(inbound).not.toMatch(/media-directory\?[^"'`\s]*fastCode/);
    expect(inbound).not.toMatch(/pmcHref\(\s*PMC_PATHS\.mediaDirectory/);
  });

  it("activity view asks for one FAST Code and shows only that account's PIN placements", () => {
    expect(activitySrc).toContain("loadPinPlacementsForFastCode");
    expect(activitySrc).toContain("pmc-media-activity-form");
    expect(activitySrc).toContain("t.activityHeading");
    expect(activitySrc).not.toContain("loadPinPlacementsByFastCode");
    expect(activitySrc).not.toContain("not confirmed posts");
    expect(en.pmc.media.activityHeading).toBe("Recent PIN Placements by FAST Code");
    expect(de.pmc.media.activityHeading).toBe("Aktuelle PIN-Platzierungen nach FAST Code");
    expect(activitySrc).not.toMatch(/Properstar|TODO|PLACEHOLDER|scraped/i);
    expect(en.pmc.media.activityHeading).not.toMatch(/\u2014/);
    expect(de.pmc.media.activityHeading).not.toMatch(/\u2014/);
    const loader = readFileSync(path.resolve(__dirname, "../lib/talisu/pin-placement-activity.ts"), "utf8");
    expect(loader).toContain("assigned_fast_code");
    expect(loader).toContain("property_title");
    expect(loader).toContain("loadPinPlacementsForFastCode");
    expect(loader).not.toContain("property_address");
    expect(loader).not.toMatch(/email|phone|agent_name/);
  });
});
