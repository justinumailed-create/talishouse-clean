import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { en } from "@/lib/i18n/dictionaries/en";
import { de } from "@/lib/i18n/dictionaries/de";
import {
  pinHasTebEbook,
  pinTebHrefsFromBooks,
  resolvePinCardTebHref,
  showsPinActionExplainer,
} from "@/lib/talispros/mapsite-pin-teb";
import { ownerPinEbookCreatePath } from "@/lib/talispros/owner-ebook-routes";

const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");
const noEmDash = (value: unknown) => expect(JSON.stringify(value)).not.toContain("\u2014");

describe("Each PIN has its own TEB (Arun, Dec 16)", () => {
  it("maps eBooks linked through metadata.pinId to viewer links, one per PIN", () => {
    const hrefs = pinTebHrefsFromBooks([
      { slug: "main-book", metadata: {} },
      { slug: "pin-a-book", metadata: { pinId: "pin-a" } },
      { slug: "pin-a-second", metadata: { pinId: "pin-a" } },
    ]);
    expect(hrefs.get("pin-a")).toBe("/talisbooks/viewer/pin-a-book");
    expect(hrefs.size).toBe(1);
  });

  it("never falls back to the main PIN's TEB on an extra PIN", () => {
    expect(resolvePinCardTebHref({ extraPin: true, pinTebHref: null, mainTebHref: "/talisbooks/viewer/main" })).toBeNull();
    expect(resolvePinCardTebHref({ extraPin: false, mainTebHref: "/talisbooks/viewer/main" })).toBe("/talisbooks/viewer/main");
    const popup = read("components/talispros/mapsite/MapSitePropertyPopup.tsx");
    expect(popup).toContain('if (key === "teb" && extraPinTeb) return extraPinTeb.tebHref?.trim() || null;');
    const app = read("components/talispros/mapsite/MapSiteApplication.tsx");
    expect(app).toContain("tebHref: extra.tebHref ?? null");
  });

  it("knows when a PIN already has a TEB so the viewer can hide Add a new eBook", () => {
    const books = [
      { slug: "main-book", metadata: {} },
      { slug: "pin-a-book", metadata: { pinId: "pin-a" } },
      { slug: "shelf-extra", metadata: { pinId: "pin-b", shelfOnly: true } },
    ];
    expect(pinHasTebEbook({ books, tebUrl: "/talisbooks/viewer/main-book" })).toBe(true);
    expect(pinHasTebEbook({ pinId: "pin-a", books })).toBe(true);
    expect(pinHasTebEbook({ pinId: "pin-b", books })).toBe(false);
    expect(pinHasTebEbook({ pinId: "pin-missing", books })).toBe(false);
    expect(pinHasTebEbook({ books: [{ slug: "added", metadata: { shelfOnly: true } }] })).toBe(false);
  });

  it("main PIN TEB ignores eBooks that belong to an extra PIN", () => {
    const own = read("lib/talispros/main-pin-teb.ts");
    expect(own).toContain("!bookLinkedPinId(book.metadata)");
    const draft = read("lib/talisbooks/auto-draft-ebook.ts");
    expect(draft).toContain("if (input.forPin || !input.mapsiteId");
  });

  it("uploads a new eBook as PDF through the existing Create eBook builder, linked to the PIN", () => {
    expect(ownerPinEbookCreatePath("DC06", "abc", "/map/dc06")).toBe(
      "/talispros/mapsites/dc06/ebooks/new?back=%2Fmap%2Fdc06&pin=abc&mode=upload",
    );
    const page = read("app/talispros/mapsites/[fastCode]/ebooks/new/page.tsx");
    expect(page).toContain("readMapSitePinLabel");
    expect(page).toContain("pinId={pin?.id ?? null}");
    expect(read("components/talispros/EbookGenerateClient.tsx")).toContain('if (pinId) fd.set("pinId", pinId);');
    expect(read("app/api/talispros/ebook-generate/route.ts")).toContain('pinId: String(formData.get("pinId") || "").trim() || null');
    const pipeline = read("lib/talispros/ebook-generation-pipeline.ts");
    expect(pipeline).toContain("mapsitePinExists({ mapsiteId: ctx.mapsiteId, pinId })");
    expect(pipeline).toContain("setMapSitePinEbookLink({");
    const popup = read("components/talispros/mapsite/MapSitePropertyPopup.tsx");
    // Dec 17: the upload option moved into the TEB hover write-up.
    expect(popup).not.toContain('data-testid="mapsite-pin-upload-ebook"');
    expect(popup).toContain('data-testid="pin-teb-upload-ebook"');
    const dash = read("components/talispros/mapsite/MapSitePinDashboard.tsx");
    expect(dash).toContain('data-testid="pin-edit-upload-ebook"');
    expect(en.mapsite.popup.uploadEbookPdf).toBe("Upload a new eBook as PDF");
    expect(de.mapsite.popup.uploadEbookPdf).toBeTruthy();
    expect(de.ebookUpload.forPin).toContain("{pin}");
  });
});

describe("PIN button explainers only while the button is empty", () => {
  it("hides the explainer once a button is filled, on every PIN", () => {
    expect(showsPinActionExplainer(null)).toBe(true);
    expect(showsPinActionExplainer("  ")).toBe(true);
    expect(showsPinActionExplainer("/talisbooks/viewer/x")).toBe(false);
    const popup = read("components/talispros/mapsite/MapSitePropertyPopup.tsx");
    // Dec 17: every PIN button has its hover write-up, filled or empty.
    expect(popup).not.toContain("showsPinActionExplainer(href) ? (");
    expect(popup).toContain("<PinActionExplainer");
  });
});

describe("Add PIN flow, success note and fitted map", () => {
  const dash = read("components/talispros/mapsite/MapSitePinDashboard.tsx");
  const app = read("components/talispros/mapsite/MapSiteApplication.tsx");
  it("shows three named steps and keeps Assign to Mapsite optional unless required", () => {
    expect(dash).toContain('data-testid="pin-how-steps"');
    expect(dash).toContain("const PIN_FLOW_STEPS = 3;");
    expect(dash).toContain("open={assignRule.required || Boolean(assignFastCode) || undefined}");
    expect(en.mapsite.pinDashboard.howSteps).toHaveLength(3);
    expect(de.mapsite.pinDashboard.howSteps).toHaveLength(3);
    noEmDash(en.mapsite.pinDashboard);
    noEmDash(de.mapsite.pinDashboard);
  });
  it("closes the Dashboard, shows a success note, then fits every PIN", () => {
    expect(dash).toContain("if (advanceToReview && onPinSaved) onPinSaved(savedLabel);");
    expect(app).toContain("onPinSaved={(label) => {");
    expect(app).toContain('data-testid="mapsite-pin-saved"');
    expect(app).toContain("showAllPinsRef.current()");
    expect(en.mapsite.pinDashboard.savedBody).toContain("{count}");
    expect(de.mapsite.pinDashboard.savedBody).toContain("{count}");
  });
});

describe("Unlink & Move PINs (Arun, Dec 16)", () => {
  it("is hidden while the owner Dashboard is open and looks like the Other PINs chip", () => {
    const app = read("components/talispros/mapsite/MapSiteApplication.tsx");
    expect(app).toContain("onDashboardOpenChange?.(dashboardOpen);");
    const toolbar = read("components/talispros/mapsite/MapSitePinMoveToolbar.tsx");
    const chip = read("components/talispros/mapsite/MapSitePinShortcuts.tsx");
    for (const cls of ["rounded-2xl", "bg-white/95", "shadow-[0_8px_24px_rgba(0,0,0,0.28)]", "ring-black/10"]) {
      expect(chip).toContain(cls);
      expect(toolbar).toContain(cls);
    }
    expect(toolbar).not.toContain("rounded-full px-5");
  });
});
