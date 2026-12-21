import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { listingUrlForPin } from "@/lib/talispros/mapsite-pin-urls";
import { en } from "@/lib/i18n/dictionaries/en";
import { de } from "@/lib/i18n/dictionaries/de";

const A = "pin-a";
const B = "pin-b";
const LEASE = "https://talispros.mysamcart.com/checkout/33first";
const CHAGA = "https://talispros.mysamcart.com/checkout/dep-chagatown";
const read = (file: string) => readFileSync(path.resolve(__dirname, "..", file), "utf8");

describe("editing extra PIN URLs from the Dashboard links editor", () => {
  it("editing one extra PIN URL changes only that PIN", () => {
    const pins = [
      { id: A, listingUrl: LEASE as string | null },
      { id: B, listingUrl: "https://example.com/b" as string | null },
    ];
    const edited = pins.map((pin) => (pin.id === A ? { ...pin, listingUrl: "https://example.com/new" } : pin));
    expect(listingUrlForPin({ target: { kind: "extra", pinId: A }, mainListingUrl: CHAGA, extraPins: edited })).toBe(
      "https://example.com/new",
    );
    expect(listingUrlForPin({ target: { kind: "extra", pinId: B }, mainListingUrl: CHAGA, extraPins: edited })).toBe(
      "https://example.com/b",
    );
    expect(listingUrlForPin({ target: { kind: "main" }, mainListingUrl: CHAGA, extraPins: edited })).toBe(CHAGA);
  });

  it("clearing one extra PIN URL turns only that PIN grey", () => {
    const pins = [
      { id: A, listingUrl: LEASE as string | null },
      { id: B, listingUrl: "https://example.com/b" as string | null },
    ];
    const cleared = pins.map((pin) => (pin.id === A ? { ...pin, listingUrl: null } : pin));
    expect(listingUrlForPin({ target: { kind: "extra", pinId: A }, mainListingUrl: LEASE, extraPins: cleared })).toBeNull();
    expect(listingUrlForPin({ target: { kind: "extra", pinId: B }, mainListingUrl: LEASE, extraPins: cleared })).toBe(
      "https://example.com/b",
    );
    expect(listingUrlForPin({ target: { kind: "main" }, mainListingUrl: LEASE, extraPins: cleared })).toBe(LEASE);
  });

  it("the editor saves and clears with the extra PIN id", () => {
    const editor = read("components/talispros/mapsite/MapSiteExtraPinUrlsEditor.tsx");
    expect(editor).toContain("pinId: pin.id");
    expect(editor).toContain('submit(emptyPinPresentationEditorValue(""), true)');
    expect(editor).toContain('data-testid="mapsite-extra-pin-url-save"');
    expect(editor).toContain('data-testid="mapsite-extra-pin-url-clear"');
    const links = read("components/talispros/mapsite/MapSiteListingLinksEditor.tsx");
    expect(links).toContain("<MapSiteExtraPinUrlsEditor");
    const app = read("components/talispros/mapsite/MapSiteApplication.tsx");
    expect(app).toContain("onExtraPinUrlSaved=");
  });

  it("the server save for an extra PIN writes only that PIN row and revalidates", () => {
    const actions = read("app/talispros/mapsite/dashboard-actions.ts");
    const fn = actions.slice(actions.indexOf("async function saveExtraPinListingUrl"));
    expect(fn).toContain(".update({ listing_url: url");
    expect(fn).toContain('.eq("id", pinId)');
    expect(fn).toContain('.eq("mapsite_id", mapsiteId)');
    expect(fn).toContain("revalidateOwnerSurfaces(fastCode)");
    expect(fn).not.toContain("updateMapSiteResources");
  });

  it("has English and German copy without em dashes", () => {
    const keys = [
      "extraPinUrls",
      "extraPinUrlsIntro",
      "extraPinFallback",
      "extraPinUrlSave",
      "extraPinUrlClear",
      "extraPinUrlSaved",
      "extraPinUrlCleared",
    ] as const;
    for (const key of keys) {
      const e = (en.mapsite.dashboardPage as Record<string, string>)[key];
      const d = (de.mapsite.dashboardPage as Record<string, string>)[key];
      expect(e, key).toBeTruthy();
      expect(d, key).toBeTruthy();
      expect(e + d).not.toMatch(/[\u2014\u2013]/);
    }
  });
});
