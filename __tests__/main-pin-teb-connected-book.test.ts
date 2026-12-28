import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { mainPinTebViewerHref, resolveMainPinTebSlug } from "@/lib/talispros/main-pin-teb";
import { viewerRealtimeSeoCopy } from "@/lib/talispros/mapsite-og-image";

const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

describe("Main PIN TEB opens its connected eBook (Arun, Dec 17)", () => {
  it("RM22: opens the book mapsites.teb_url points at although an older draft also exists", () => {
    const books = [
      { slug: "rm22-rm22-talisbook-b1mz", publish_status: "draft", created_at: "2026-09-10T12:03:38Z", metadata: {} },
      { slug: "rm22-ralf-meyer-nrj9", publish_status: "published", created_at: "2026-09-18T05:26:59Z", metadata: {} },
      { slug: "rm22-ralf-meyer-x3y7", publish_status: "published", created_at: "2026-12-16T19:00:46Z", metadata: { pinId: "pin-nine-hour-walk" } },
    ];
    expect(mainPinTebViewerHref(books, "/talisbooks/viewer/rm22-ralf-meyer-nrj9")).toBe(
      "/talisbooks/viewer/rm22-ralf-meyer-nrj9",
    );
  });

  it("DC06: opens its only own book", () => {
    expect(
      resolveMainPinTebSlug(
        [{ slug: "demo-0ed6f138-demo-mapsite-nhyj", publish_status: "published", metadata: {} }],
        "/talisbooks/viewer/demo-0ed6f138-demo-mapsite-nhyj",
      ),
    ).toBe("demo-0ed6f138-demo-mapsite-nhyj");
  });

  it("keeps the only own book even when teb_url names the shared sample", () => {
    expect(
      resolveMainPinTebSlug(
        [{ slug: "kk01-east-coast-realty-7re6", publish_status: "published", metadata: {} }],
        "/talisbooks/viewer/talispros-ebook-sample",
      ),
    ).toBe("kk01-east-coast-realty-7re6");
  });

  it("several own books without a matching teb_url: the single published one, else the newest", () => {
    expect(
      resolveMainPinTebSlug(
        [
          { slug: "old-draft", publish_status: "draft", created_at: "2026-01-01", metadata: {} },
          { slug: "live", publish_status: "published", created_at: "2026-02-01", metadata: {} },
        ],
        null,
      ),
    ).toBe("live");
    expect(
      resolveMainPinTebSlug(
        [
          { slug: "a", publish_status: "published", created_at: "2026-01-01", metadata: {} },
          { slug: "b", publish_status: "published", created_at: "2026-03-01", metadata: {} },
        ],
        null,
      ),
    ).toBe("b");
  });

  it("never uses an extra PIN's book or a shelf-only book; null when nothing is linked", () => {
    expect(
      mainPinTebViewerHref(
        [
          { slug: "pin-book", metadata: { pinId: "p1" } },
          { slug: "added", metadata: { shelfOnly: true } },
        ],
        null,
      ),
    ).toBeNull();
  });

  it("the PIN card TEB never falls back to the FAST Code shelf", () => {
    const popup = read("components/talispros/mapsite/MapSitePropertyPopup.tsx");
    expect(popup).not.toContain("${ROUTES.TALISBOOKS}/fast/");
    expect(read("lib/talispros/personal-home-map.ts")).toContain("mainPinTebViewerHref(allBooks, mapsite.teb_url)");
  });
});

describe("Talisbooks viewer link preview metadata (Arun, Dec 17)", () => {
  it("RM22: stored title, and the Draft description is replaced by the subtitle", () => {
    expect(
      viewerRealtimeSeoCopy({
        title: "Ralf Meyer",
        subtitle: "160 Macs Rd, Richmond County, NS B0E 3B0, Canada",
        description: "Draft Talisbook™ for FAST Code RM22.",
        fastCode: "rm22",
      }),
    ).toEqual({
      title: "Ralf Meyer",
      description: "160 Macs Rd, Richmond County, NS B0E 3B0, Canada",
    });
  });

  it("DC06: stored title and description unchanged", () => {
    expect(
      viewerRealtimeSeoCopy({
        title: "Loch Lomond Rd, Nova Scotia, Canada",
        subtitle: "Loch Lomond Rd, Nova Scotia, Canada",
        description: "Demonstration Mapsite with the pinned Tsplits™ eBook. No FAST Code is issued.",
        fastCode: "dc06",
      }),
    ).toEqual({
      title: "Loch Lomond Rd, Nova Scotia, Canada",
      description: "Demonstration Mapsite with the pinned Tsplits™ eBook. No FAST Code is issued.",
    });
  });

  it("falls back only when there is no title, and never shows Draft wording", () => {
    expect(viewerRealtimeSeoCopy({ title: "", subtitle: "12 Main St", fastCode: "ab01" }).title).toBe("12 Main St");
    expect(viewerRealtimeSeoCopy({ title: "Draft", fastCode: "ab01" }).title).toBe("Talisbook™ AB01");
    const copy = viewerRealtimeSeoCopy({ title: "Book", description: "Draft Talisbook™ for FAST Code AB01.", fastCode: "ab01" });
    expect(copy.description).not.toMatch(/draft/i);
  });

  it("the viewer page title, Open Graph and Twitter tags come from the same copy", () => {
    const page = read("lib/talisbooks/viewer/open-viewer.tsx");
    expect(page).toContain("title: copy.title,");
    expect(page).not.toContain("title: book.title || copy.title,");
  });
});

describe("Viewer link preview title is the PIN label (Arun, Dec 17: The pin label)", () => {
  it("uses the linked extra PIN label", () => {
    expect(
      viewerRealtimeSeoCopy({
        pinLabel: "Nine Hour Walk",
        title: "Ralf Meyer",
        subtitle: "160 Macs Rd, Richmond County, NS B0E 3B0, Canada",
        description: "Draft Talisbook™ for FAST Code RM22.",
        fastCode: "rm22",
        ownerNames: ["Ralf Meyer"],
      }),
    ).toEqual({ title: "Nine Hour Walk", description: "160 Macs Rd, Richmond County, NS B0E 3B0, Canada" });
  });

  it("uses the main PIN label", () => {
    expect(
      viewerRealtimeSeoCopy({
        pinLabel: "160 Macs Rd, Richmond County, NS B0E 3B0, Canada",
        title: "Ralf Meyer",
        fastCode: "rm22",
        ownerNames: ["Ralf Meyer"],
      }).title,
    ).toBe("160 Macs Rd, Richmond County, NS B0E 3B0, Canada");
  });

  it("FAST Code fallback PIN label uses the ebook title", () => {
    expect(
      viewerRealtimeSeoCopy({
        pinLabel: "Akr01",
        title: "An Executive Introduction to Tsplits™",
        fastCode: "akr01",
      }).title,
    ).toBe("An Executive Introduction to Tsplits™");
  });

  it("no PIN link: stored title unless Draft or the owner name, then subtitle/address, then Talisbook code", () => {
    expect(viewerRealtimeSeoCopy({ title: "Harbour View", ownerNames: ["Ralf Meyer"] }).title).toBe("Harbour View");
    expect(
      viewerRealtimeSeoCopy({ title: "Ralf Meyer", subtitle: "160 Macs Rd", ownerNames: ["ralf  meyer"] }).title,
    ).toBe("160 Macs Rd");
    expect(viewerRealtimeSeoCopy({ title: "Draft", address: "5 King St", fastCode: "ab01" }).title).toBe("5 King St");
    expect(viewerRealtimeSeoCopy({ title: "", fastCode: "ab01" }).title).toBe("Talisbook™ AB01");
  });

  it("the viewer metadata loads the PIN label in shared server code", () => {
    const page = read("lib/talisbooks/viewer/open-viewer.tsx");
    expect(page).toContain("loadViewerPinLabelTitle");
    const loader = read("lib/talisbooks/viewer/pin-label-title.ts");
    expect(loader).toContain("mapsitePublicPinLabel");
    expect(loader).toContain("additionalPinCardCopy");
    expect(loader).not.toMatch(/\.(insert|update|upsert|delete)\(/);
  });

  it("the visible viewer header still shows the stored book title", () => {
    expect(read("components/talisbooks/viewer/TalisBooksViewerShell.tsx")).toContain(
      'talisbooks-viewer__title">{book.title}',
    );
  });
});
