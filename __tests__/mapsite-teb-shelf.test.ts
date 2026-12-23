import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ROUTES } from "@/lib/routes";
import { mapsiteBackFromScheduleHref, mapsiteScheduleHref } from "@/lib/mapsite-layout";
import { TALISTV_LAUNCH_HEADLINE, TALISTV_LAUNCH_NOTICE } from "@/lib/talistv/guide-schedule";

/**
 * Mirrors MapSitePropertyPopup TEB™ href resolution.
 */
function resolveTebHref(site: {
  teb_url?: string | null;
  fast_code?: string | null;
}): string {
  const custom = site.teb_url?.trim() || "";
  const code = site.fast_code?.trim();
  if (custom && /^https?:\/\//i.test(custom)) return custom;
  if (code) {
    return `${ROUTES.TALISBOOKS}/fast/${encodeURIComponent(code.toLowerCase())}`;
  }
  if (custom.startsWith("/")) return custom;
  return ROUTES.TALISBOOKS;
}

describe("Mapsite TEB™ shelf href", () => {
  it("ignores a viewer URL in favor of the FAST-code bookshelf", () => {
    expect(
      resolveTebHref({
        fast_code: "rd02",
        teb_url: "/talisbooks/viewer/rd02-rd02-talisbook-sezg",
      }),
    ).toBe("/talisbooks/fast/rd02");
  });

  it("keeps absolute custom TEB overrides", () => {
    expect(
      resolveTebHref({
        fast_code: "lg01",
        teb_url: "https://example.com/custom-teb",
      })
    ).toBe("https://example.com/custom-teb");
  });

  it("falls back to the public bookshelf without FAST code", () => {
    expect(resolveTebHref({})).toBe("/talisbooks");
  });
});

describe("Mapsite TTV™ schedule href", () => {
  it("opens the FAST-code TV schedule, not a custom TTV override", () => {
    expect(mapsiteScheduleHref("rd02")).toBe("/talistv?fastCode=rd02");
  });

  it("returns to that FAST code’s listings Mapsite from the schedule", () => {
    expect(mapsiteBackFromScheduleHref("lg01")).toBe(
      "/map/lg01",
    );
    expect(mapsiteBackFromScheduleHref("RM22")).toBe(
      "/map/rm22",
    );
    expect(mapsiteBackFromScheduleHref("demo-d697325b")).toBe(
      "/map/demo-d697325b",
    );
    expect(mapsiteBackFromScheduleHref("")).toBe("/talispros/mapsite");
    expect(mapsiteBackFromScheduleHref("demo")).toBe("/talispros/mapsite");
  });
});

describe("Mapsite pin resource buttons", () => {
  it("shows URL, TEB™, TVA™ and TTV™, with URL grey until a listing link is set", () => {
    const popup = readFileSync(
      join(process.cwd(), "components/talispros/mapsite/MapSitePropertyPopup.tsx"),
      "utf8",
    );
    expect(popup).toContain('label: "URL"');
    expect(popup).toContain('label: "TEB™"');
    expect(popup).toContain('label: "TVA™"');
    expect(popup).toContain('label: "TTV™"');
    expect(popup).not.toContain('label: "URL 1"');
    expect(popup).not.toContain('label: "URL 2"');
    expect(popup).toContain("resolvePinListingUrl(site.mls_url, site.broker_url)");
    expect(popup).not.toContain("resolvePublishedUrlButtonHref");
    expect(popup).not.toContain("listingSearchHref");
    expect(popup).not.toContain("google.com/search");
    expect(popup).not.toContain("realtor.ca/map");
    expect(popup).toContain("bg-[#046BD9]");
    expect(popup).toContain("bg-neutral-300");
    const resourceButton = popup.slice(
      popup.indexOf("function ResourceButton("),
      popup.indexOf("const PIN_WRITEUP_ACTION_CLASS"),
    );
    expect(resourceButton).toContain("rounded-md");
    expect(resourceButton).not.toContain("rounded-full");
    expect(resourceButton).toContain("linear-gradient(180deg,#3a93e4_0%,#046bd9_46%,#0357b0_100%)");
    expect(resourceButton).toContain("linear-gradient(180deg,#ececec_0%,#d4d4d4_100%)");
    expect(popup).not.toContain('variant: "gold"');
    expect(popup).not.toContain("#ffc439");
    expect(popup).not.toContain("mapsiteScheduleHref");
    expect(popup).not.toContain("onOpenAdditionalPins={");

    const css = readFileSync(join(process.cwd(), "app/globals.css"), "utf8");
    expect(css).toContain(".mapsite-paypal-btn--gold");
    expect(css).not.toContain(".mapsite-paypal-btn:nth-child(even)");
  });
});

describe("TalisTV™ library return", () => {
  it("passes the FAST code so the bookshelf can return to Mapsite", () => {
    const source = readFileSync(join(process.cwd(), "app/talistv/page.tsx"), "utf8");
    expect(source).toContain(
      "`${ROUTES.TALISBOOKS_LIBRARY}?from=${encodeURIComponent(fastCode.trim())}`",
    );
  });
});

describe("TalisTV™ launch notice", () => {
  it("tells the first 20 registrants they will be upgraded when launched", () => {
    expect(TALISTV_LAUNCH_HEADLINE).toBe("In-House Online TV Station");
    expect(TALISTV_LAUNCH_NOTICE).toBe(
      "Requires a minimum of four hours of contents to be publicly available",
    );
  });
});


describe("Paid Mapsite TEB™ unlocks ebook admin", () => {
  it("FAST TEB shelf reuses canEditMapSite for owner/admin Manage + Edit book chrome", () => {
    const page = readFileSync(
      join(process.cwd(), "app/talisbooks/fast/[fastCode]/page.tsx"),
      "utf8",
    );
    expect(page).toContain("canManageMapSiteEbooks");
    expect(page).toContain("getTalisBooksBookshelf");
    expect(page).toContain("getPublicTalisBooksBookshelf");
    expect(page).toContain("canManageEbook");
    expect(page).toContain("Manage ebook");
    expect(page).toContain("Edit book");
    expect(page).toContain("/edit#ebook-editor");
    // Public visitors keep the read-only public shelf.
    expect(page).toMatch(/canManageEbook[\s\S]*getTalisBooksBookshelf[\s\S]*getPublicTalisBooksBookshelf/);
  });

  it("keeps ebook editing on the Mapsite editor, not the viewer", () => {
    const shell = readFileSync(
      join(process.cwd(), "components/talisbooks/viewer/TalisBooksViewerShell.tsx"),
      "utf8",
    );
    const viewerPage = readFileSync(
      join(process.cwd(), "app/talisbooks/viewer/[slug]/page.tsx"),
      "utf8",
    );
    expect(shell).not.toContain("TalisBooksViewerLiveEditor");
    expect(shell).not.toContain("canLiveEdit");
    expect(shell).not.toContain("TalisBooksViewerControls");
    expect(viewerPage).not.toContain("canLiveEdit");
    expect(viewerPage).toContain("TalisBooksViewerShell");
  });

  it("pin TEB™ still resolves to the FAST-code shelf for every Mapsite class", () => {
    expect(
      resolveTebHref({
        fast_code: "rm22",
        teb_url: "/talisbooks/viewer/rm22-some-book",
      }),
    ).toBe("/talisbooks/fast/rm22");
    expect(
      resolveTebHref({
        fast_code: "lg01",
        teb_url: null,
      }),
    ).toBe("/talisbooks/fast/lg01");
  });
});
