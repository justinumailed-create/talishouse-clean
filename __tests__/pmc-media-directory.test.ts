import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { en } from "@/lib/i18n/dictionaries/en";
import { de } from "@/lib/i18n/dictionaries/de";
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
    expect(pageSrc).toContain("t.media.activityLink");
    expect(pageSrc).not.toContain("pmcMediaRows");
    expect(pageSrc).not.toContain("t.media.intro");
    expect(pageSrc).not.toContain("t.media.syndicationNote");
    expect(clientSrc).toContain("pmc-media-countries");
    expect(clientSrc).not.toMatch(/outlet|Properstar|Syndicated/);
    expect(en.pmc.media.activityLink).toBe("View recent Syndication Activity By FAST Code");
    expect(en.pmc.media.pageHeading).toBe("Media Directory");
    expect(de.pmc.media.activityLink).not.toBe(en.pmc.media.activityLink);
  });

  it("each country opens a panel with real FAST Code PINs and no invented circulation", () => {
    expect(clientSrc).toContain("pmc-media-country-panel");
    expect(clientSrc).toContain("pmc-media-country");
    expect(clientSrc).toContain("t.countryNoLog");
    expect(clientSrc).toContain("t.countryPinsLead");
    expect(pageSrc).toContain("loadPinPlacementsForFastCode");
    expect(pageSrc).toContain("resolveVisitorFastCode");
    expect(pageSrc).not.toContain("pmcMediaRows");
    expect(clientSrc).not.toMatch(/7 days on|3 days off|TODO|PLACEHOLDER|scraped|Kyptronix/);
    expect(en.pmc.media.countryNoLog).toContain("does not yet record");
    expect(en.pmc.media.countryNoLog).not.toMatch(/\d/);
    expect(de.pmc.media.countryNoLog).not.toMatch(/\d/);
    expect(en.pmc.media.countryListed).toContain("Tsplits™");
    expect(de.pmc.media.countryListed).toContain("Tsplits™");
    for (const value of [
      en.pmc.media.countryHint,
      en.pmc.media.countryListed,
      en.pmc.media.countryNoLog,
      en.pmc.media.countryNeedCode,
      en.pmc.media.countryPinsLead,
      en.pmc.media.countryPinsHint,
      en.pmc.media.countryPlacedOn,
      de.pmc.media.countryHint,
      de.pmc.media.countryListed,
      de.pmc.media.countryNoLog,
      de.pmc.media.countryNeedCode,
      de.pmc.media.countryPinsLead,
      de.pmc.media.countryPinsHint,
      de.pmc.media.countryPlacedOn,
    ]) {
      expect(value).not.toMatch(/\u2014|\u2013/);
      expect(value).not.toMatch(/TODO|PLACEHOLDER|scraped|Kyptronix/i);
    }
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
