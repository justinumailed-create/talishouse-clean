import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  PIN_ADDRESS_MAX_LENGTH,
  PIN_CAPTION_MAX_LENGTH,
  formatPlaceSelectionAddress,
  isMissingPinPhotoCaptionColumn,
  normalizePinAddress,
  normalizePinCaption,
  normalizePinPhotoUrl,
} from "@/lib/talispros/mapsite-pin-details";
import { normalizePinLabel } from "@/lib/talispros/mapsite-additional-pins";

describe("PIN full address, standalone photo, and short caption helpers", () => {
  it("supports complete street addresses up to 160 characters", () => {
    const full = "33 First St., Howie Centre, Nova Scotia B1L 1G8, Canada";
    expect(normalizePinAddress(full)).toBe(full);
    expect(normalizePinLabel(full)).toBe(full);

    const long = "  1234   Long   Road,   " + "A".repeat(200);
    expect(normalizePinAddress(long).length).toBe(PIN_ADDRESS_MAX_LENGTH);
    expect(normalizePinLabel(long).length).toBe(PIN_ADDRESS_MAX_LENGTH);
    expect(normalizePinAddress("  33 First St.,   Howie Centre, NS  ")).toBe(
      "33 First St., Howie Centre, NS",
    );
  });

  it("keeps full formatted address when selecting a Google Place", () => {
    expect(
      formatPlaceSelectionAddress({
        name: "33 First St",
        formattedAddress: "33 First St, Howie Centre, NS B1L 1G8, Canada",
      }),
    ).toBe("33 First St, Howie Centre, NS B1L 1G8, Canada");

    expect(
      formatPlaceSelectionAddress({
        name: "Nine Hour Walk",
        formattedAddress: "160 Macs Rd, Richmond County, NS B0E 3B0, Canada",
      }),
    ).toBe("Nine Hour Walk, 160 Macs Rd, Richmond County, NS B0E 3B0, Canada");

    expect(
      formatPlaceSelectionAddress({
        name: "33 First St",
        formattedAddress: "",
      }),
    ).toBe("33 First St");
  });

  it("normalizes short captions and clears blank captions to null", () => {
    expect(normalizePinCaption("  Ocean-view lot,   5 min from town  ")).toBe(
      "Ocean-view lot, 5 min from town",
    );
    expect(normalizePinCaption("   ")).toBeNull();
    expect(normalizePinCaption(null)).toBeNull();
    expect(normalizePinCaption("x".repeat(250))?.length).toBe(PIN_CAPTION_MAX_LENGTH);
  });

  it("validates standalone PIN photo URLs and rejects unsafe schemes", () => {
    expect(
      normalizePinPhotoUrl("https://vmdcptktlzauhowplyny.supabase.co/storage/v1/object/public/talisbooks-assets/mapsite-pins/1/a.webp"),
    ).toBe("https://vmdcptktlzauhowplyny.supabase.co/storage/v1/object/public/talisbooks-assets/mapsite-pins/1/a.webp");
    expect(normalizePinPhotoUrl("/images/pin.jpg")).toBe("/images/pin.jpg");
    expect(normalizePinPhotoUrl("   ")).toBeNull();
    expect(normalizePinPhotoUrl("javascript:alert(1)")).toBeNull();
    expect(normalizePinPhotoUrl("data:image/png;base64,abc")).toBeNull();
    expect(normalizePinPhotoUrl("//evil.example/img.png")).toBeNull();
  });

  it("detects missing migration 135 columns for graceful pre-migration fallback", () => {
    expect(
      isMissingPinPhotoCaptionColumn('column mapsite_additional_pins.photo_url does not exist'),
    ).toBe(true);
    expect(
      isMissingPinPhotoCaptionColumn("Could not find the 'caption' column of 'mapsite_additional_pins' in the schema cache"),
    ).toBe(true);
    expect(
      isMissingPinPhotoCaptionColumn('column mapsites.pin_photo_url does not exist'),
    ).toBe(true);
    expect(
      isMissingPinPhotoCaptionColumn('column mapsites.pin_caption does not exist'),
    ).toBe(true);
    expect(isMissingPinPhotoCaptionColumn("permission denied for table mapsites")).toBe(false);
    expect(isMissingPinPhotoCaptionColumn(null)).toBe(false);
  });

  it("wires standalone PIN photo and caption into MapSitePropertyPopup without eBook fallback", () => {
    const popupSrc = readFileSync(
      path.join(process.cwd(), "components/talispros/mapsite/MapSitePropertyPopup.tsx"),
      "utf8",
    );
    expect(popupSrc).toContain("pinPhotoUrl");
    expect(popupSrc).toContain("pinCaption");
    expect(popupSrc).toContain("mapsite-pin-card-photo");
    expect(popupSrc).toContain('data-testid="mapsite-pin-card-caption"');

    const dashSrc = readFileSync(
      path.join(process.cwd(), "components/talispros/mapsite/MapSitePinDashboard.tsx"),
      "utf8",
    );
    expect(dashSrc).toContain("formatPlaceSelectionAddress");
    expect(dashSrc).toContain("MapSitePinMediaFields");
    expect(dashSrc).toContain("updateMapSiteMainPinDetailsAction");
    expect(dashSrc).toContain('data-testid="pin-edit-address"');
    expect(dashSrc).toContain('data-testid="pin-edit-home-details"');
  });
});
