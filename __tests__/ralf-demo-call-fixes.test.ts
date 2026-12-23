import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { en } from "@/lib/i18n/dictionaries/en";
import { de } from "@/lib/i18n/dictionaries/de";
import {
  REGISTER_PIN_WRITEUP,
  REGISTER_PIN_WRITEUP_DE,
  REGISTER_TEB_WRITEUP,
  REGISTER_TEB_WRITEUP_DE,
  REGISTER_TVA_WRITEUP,
  REGISTER_TVA_WRITEUP_DE,
  REGISTER_TTV_WRITEUP,
  REGISTER_TTV_WRITEUP_DE,
} from "@/lib/talisu/register-checkout-writeups";
import { mapsitePinsPath } from "@/lib/talispros/mapsite-pin-presentation";

const read = (file: string) => readFileSync(resolve(file), "utf8");

const flat = (
  blocks: ReadonlyArray<{ kind: string; text?: string; items?: readonly string[] }>,
) => blocks.flatMap((block) => (block.kind === "list" ? (block.items ?? []) : [block.text ?? ""])).join("\n");

describe("Ralf demo call fixes", () => {
  it("keeps Media Directory Aisha at the short Register crop and lets the right side scroll", () => {
    const page = read("app/talisu/media-directory/page.tsx");
    const activity = read("app/talisu/media-directory/activity/page.tsx");
    const layout = read("components/talisu/AdviserLayout.tsx");
    expect(page).toContain('photoSize="short"');
    expect(activity).toContain('photoSize="short"');
    expect(layout).toContain("talis-adviser__photo--short");
    expect(read("app/globals.css")).toContain(".talis-adviser__photo--short");
  });

  it("enlarges the Register Account policy text and keeps Aisha at 240px", () => {
    const checkout = read("components/talisu/RegisterProductCheckout.tsx");
    expect(checkout).toContain("lg:h-[240px]");
    expect(checkout).toContain("text-[14px]");
    expect(checkout).not.toContain("lg:text-[9px]");
    expect(checkout).toContain("lg:overflow-y-auto");
  });

  it("removes left-side prices from PIN, TEB, TVA and TTV write-ups in EN and DE", () => {
    for (const writeup of [
      REGISTER_PIN_WRITEUP,
      REGISTER_TEB_WRITEUP,
      REGISTER_TVA_WRITEUP,
      REGISTER_TTV_WRITEUP,
      REGISTER_PIN_WRITEUP_DE,
      REGISTER_TEB_WRITEUP_DE,
      REGISTER_TVA_WRITEUP_DE,
      REGISTER_TTV_WRITEUP_DE,
    ]) {
      const text = flat(writeup);
      expect(text).toMatch(/TOS Summary|AGB-Zusammenfassung/);
      expect(text).toMatch(/ACCOUNT POLICIES|KONTORICHTLINIEN/);
      expect(text).toMatch(/DELIVERABLES|LEISTUNGEN/);
      expect(text).not.toMatch(/\$\s*\d|\d+\s*\$/);
    }
  });

  it("shows the main PIN photo upload on the shared PIN Dashboard for every Mapsite", () => {
    const dash = read("components/talispros/mapsite/MapSitePinDashboard.tsx");
    const app = read("components/talispros/mapsite/MapSiteApplication.tsx");
    expect(dash).toContain('data-testid="pin-main-photo"');
    expect(dash).toContain('testIdPrefix="pin-main-media"');
    expect(dash).toContain("updateMapSiteMainPinDetailsAction");
    expect(dash).toContain('data-testid="pin-dashboard-max-pins"');
    expect(app).toContain("mainPinPhotoUrl={mapsite.pin_photo_url ?? null}");
    expect(app).toContain("cardMapSite.pin_photo_url");
    expect(en.mapsite.pinDashboard.maxPins).toBe("Max pins: {count}");
    expect(de.mapsite.pinDashboard.maxPins).toBe("Max. PINs: {count}");
    expect(en.mapsite.pinDashboard.mainPinPhotoTitle).toBe("Main PIN photo");
    expect(de.mapsite.pinDashboard.mainPinPhotoTitle).toBe("Haupt-PIN-Foto");
  });

  it("colours Vital Data blue when the PIN has data and gray when it does not", () => {
    const popup = read("components/talispros/mapsite/MapSitePropertyPopup.tsx");
    expect(popup).toContain("pinHasVitalData");
    expect(popup).toContain('data-vital={pinHasVitalData ? "filled" : "empty"}');
    expect(popup).toContain("bg-[#046BD9]");
    expect(popup).toContain("bg-neutral-200");
  });

  it("returns Back to Mapsite to the FAST Code pins page", () => {
    expect(mapsitePinsPath("rm22")).toBe("/map/rm22");
    expect(read("components/mapsite/PinPresentationPage.tsx")).toContain(
      "mapsitePinsPath(mapsiteFastCode || fastCode)",
    );
  });

  it("shows the Vital Data inquiry form without a click", () => {
    const page = read("components/mapsite/PinPresentationPage.tsx");
    expect(page).toContain('data-testid="pin-presentation-inquiry-form"');
    expect(page).toContain("MapSiteContactForm");
    expect(page).not.toContain("setInquireOpen");
    expect(en.mapsite.presentation.inquire).toBe("Inquire About This Property");
  });
});
