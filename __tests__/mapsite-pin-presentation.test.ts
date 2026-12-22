import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { en } from "@/lib/i18n/dictionaries/en";
import { de } from "@/lib/i18n/dictionaries/de";
import {
  parsePinPresentation,
  pinPresentationHasFields,
  mapsitePinsPath,
  pinPresentationPath,
  pinUrlButtonIsFilled,
  serializePinPresentation,
} from "@/lib/talispros/mapsite-pin-presentation";

const read = (file: string) => readFileSync(path.resolve(__dirname, "..", file), "utf8");

describe("PIN Presentation Page", () => {
  it("treats every field as optional and fills the URL button from a URL or any field", () => {
    expect(pinUrlButtonIsFilled({ listingUrl: "https://example.com/listing" })).toBe(true);
    expect(pinUrlButtonIsFilled({ presentation: parsePinPresentation({ headline: "Waterfront Property" }) })).toBe(true);
    expect(pinUrlButtonIsFilled({ listingUrl: "", presentation: parsePinPresentation({}) })).toBe(false);
    expect(pinPresentationHasFields(parsePinPresentation({ askingPrice: "$695,000" }))).toBe(true);
    expect(serializePinPresentation(parsePinPresentation({}))).toBeNull();
  });

  it("builds a shared Presentation Page path for every FAST Code", () => {
    expect(pinPresentationPath("RM22", "pin-1")).toBe("/mapsite/rm22/pin/pin-1");
    expect(mapsitePinsPath("RM22")).toBe("/map/rm22");
    expect(mapsitePinsPath("DC06")).toBe("/map/dc06");
    const popup = read("components/talispros/mapsite/MapSitePropertyPopup.tsx");
    expect(popup).toContain("pinPresentationPath(code, pinId)");
    expect(popup).toContain("pinUrlButtonIsFilled");
    expect(read("app/mapsite/[slug]/pin/[pinId]/page.tsx")).toContain("PinPresentationPage");
    expect(read("supabase/migrations/136_mapsite_pin_presentation.sql")).toContain("main_pin_presentation");
    expect(read("supabase/migrations/136_mapsite_pin_presentation.sql")).toContain("presentation jsonb");
  });

  it("renders only filled Presentation Page fields and keeps inquiry copy in EN and DE", () => {
    const page = read("components/mapsite/PinPresentationPage.tsx");
    expect(page).toContain("copy.backToMapsite");
    expect(page).toContain("mapsitePinsPath");
    expect(page).toContain("pin-presentation-external-url");
    expect(page).toContain("copy.inquiryInvite");
    expect(page).toContain("copy.inquire");
    expect(page).toContain("MapSiteContactForm");
    expect(page).toContain("pin-presentation-inquiry-form");
    expect(page).not.toContain("setInquireOpen");
    expect(en.mapsite.presentation.backToMapsite).toBe("← Back to Mapsite");
    expect(de.mapsite.presentation.backToMapsite).toBe("← Zurück zur Mapsite");
    expect(en.mapsite.presentation.inquire).toBe("Inquire About This Property");
    expect(en.mapsite.presentation.inquiryInvite).toContain("Request additional photographs");
    for (const value of [...Object.values(en.mapsite.presentation), ...Object.values(de.mapsite.presentation)]) {
      expect(value).not.toMatch(/[\u2014\u2013]|TODO|PLACEHOLDER|scraped|Kyptronix/i);
    }
  });
});
