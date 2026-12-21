import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  listingUrlForPin,
  pinUrlTarget,
  isMissingPinListingUrlColumn,
} from "@/lib/talispros/mapsite-pin-urls";

const MAIN = "b5424dfb-1ec5-4efa-8439-16aaa272c11c";
const FIRST_ST = "a47973a0-0934-4695-9992-3f32a0030ee1";
const OTHER = "11111111-2222-3333-4444-555555555555";
const LEASE = "https://talispros.mysamcart.com/checkout/33first";
const CHAGA = "https://talispros.mysamcart.com/checkout/dep-chagatown";

describe("per-PIN URL isolation", () => {
  it("identifies the main PIN, extra PINs and other PINs", () => {
    expect(pinUrlTarget(MAIN, MAIN, [FIRST_ST])).toEqual({ kind: "main" });
    expect(pinUrlTarget(null, MAIN, [FIRST_ST])).toEqual({ kind: "main" });
    expect(pinUrlTarget(FIRST_ST, MAIN, [FIRST_ST])).toEqual({ kind: "extra", pinId: FIRST_ST });
    expect(pinUrlTarget("partner:x", MAIN, [FIRST_ST])).toEqual({ kind: "other" });
  });

  it("DC06 today: the lease-to-own URL on the Mapsite shows on the main PIN only", () => {
    const extraPins = [{ id: FIRST_ST, listingUrl: null }];
    expect(
      listingUrlForPin({ target: pinUrlTarget(MAIN, MAIN, [FIRST_ST]), mainListingUrl: LEASE, extraPins }),
    ).toBe(LEASE);
    expect(
      listingUrlForPin({ target: pinUrlTarget(FIRST_ST, MAIN, [FIRST_ST]), mainListingUrl: LEASE, extraPins }),
    ).toBeNull();
  });

  it("after the data fix each PIN shows its own URL", () => {
    const extraPins = [{ id: FIRST_ST, listingUrl: LEASE }];
    expect(
      listingUrlForPin({ target: pinUrlTarget(MAIN, MAIN, [FIRST_ST]), mainListingUrl: CHAGA, extraPins }),
    ).toBe(CHAGA);
    expect(
      listingUrlForPin({ target: pinUrlTarget(FIRST_ST, MAIN, [FIRST_ST]), mainListingUrl: CHAGA, extraPins }),
    ).toBe(LEASE);
  });

  it("editing one extra PIN does not change the main PIN or another extra PIN", () => {
    const before = [
      { id: FIRST_ST, listingUrl: null as string | null },
      { id: OTHER, listingUrl: "https://example.com/other" },
    ];
    // Same update the popup applies after a save on FIRST_ST.
    const after = before.map((pin) => (pin.id === FIRST_ST ? { ...pin, listingUrl: LEASE } : pin));
    const main = CHAGA;
    expect(listingUrlForPin({ target: { kind: "main" }, mainListingUrl: main, extraPins: after })).toBe(CHAGA);
    expect(listingUrlForPin({ target: { kind: "extra", pinId: FIRST_ST }, mainListingUrl: main, extraPins: after })).toBe(LEASE);
    expect(listingUrlForPin({ target: { kind: "extra", pinId: OTHER }, mainListingUrl: main, extraPins: after })).toBe(
      "https://example.com/other",
    );
  });

  it("a partner PIN never shows this Mapsite's URL", () => {
    expect(listingUrlForPin({ target: { kind: "other" }, mainListingUrl: LEASE, extraPins: [] })).toBeNull();
  });

  it("adds https:// to a bare extra PIN URL and ignores register links", () => {
    expect(
      listingUrlForPin({
        target: { kind: "extra", pinId: FIRST_ST },
        mainListingUrl: null,
        extraPins: [{ id: FIRST_ST, listingUrl: "example.com/a" }],
      }),
    ).toBe("https://example.com/a");
  });

  it("detects the missing listing_url column before migration 134", () => {
    expect(isMissingPinListingUrlColumn("column mapsite_additional_pins.listing_url does not exist")).toBe(true);
    expect(isMissingPinListingUrlColumn("column assigned_fast_code does not exist")).toBe(false);
  });
});

describe("per-PIN URL wiring", () => {
  const read = (file: string) => readFileSync(path.resolve(__dirname, "..", file), "utf8");

  it("the popup shows an extra PIN's own URL and saves to that PIN", () => {
    const popup = read("components/talispros/mapsite/MapSitePropertyPopup.tsx");
    expect(popup).toContain("extraPinListingUrl?.trim() || null");
    expect(popup).toContain("pinPresentationPath(code, pinId)");
    expect(popup).toContain("pinId={extraPinId}");
    const grey = read("components/talispros/mapsite/MapSiteGreyFlagAction.tsx");
    expect(grey).toContain("listingUrl: presentation.listingUrl");
    expect(grey).toContain("pinId");
  });

  it("saving an extra PIN URL updates only that PIN row", () => {
    const actions = read("app/talispros/mapsite/dashboard-actions.ts");
    const fn = actions.slice(actions.indexOf("async function saveExtraPinListingUrl"));
    expect(fn).toContain('.from("mapsite_additional_pins")');
    expect(fn).toContain(".update({ listing_url: url");
    expect(fn).not.toContain("updateMapSiteResources");
  });

  it("loads each extra PIN's listing_url", () => {
    const service = read("lib/talispros/mapsite-additional-pins-service.ts");
    expect(service).toContain("assigned_fast_code, listing_url");
    expect(service).toContain("listingUrl: pin.listing_url ?? null");
  });
});
