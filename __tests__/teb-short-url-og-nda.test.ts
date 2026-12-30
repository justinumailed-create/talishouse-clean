import { readFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { createMetadata } from "@/lib/seo";
import {
  fastCodeTebPath,
  isFastCodeTebPublicPath,
  isTalisBooksViewerChromePath,
  viewerSlugFromTebUrl,
} from "@/lib/talispros/fast-code-teb";
import {
  isFastCodeFallbackPinLabel,
  viewerRealtimeSeoCopy,
} from "@/lib/talispros/mapsite-og-image";
import { renderCoverOgCard } from "@/lib/share/render-cover-og";
import {
  TEB_NDA_TEXT,
  TEB_NDA_TITLE,
  bookRequiresNda,
  isSafeTebReturnPath,
  withRequireNda,
} from "@/lib/talisbooks/teb-nda";
import { SHARE_OG_HEIGHT, SHARE_OG_WIDTH } from "@/lib/share/og-card";

const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

describe("FAST Code TEB short URL", () => {
  it("builds /<fastCode>/teb and reads the viewer slug from teb_url", () => {
    expect(fastCodeTebPath("AKR01")).toBe("/akr01/teb");
    expect(fastCodeTebPath("rm22")).toBe("/rm22/teb");
    expect(viewerSlugFromTebUrl("/talisbooks/viewer/akr01-cn6f")).toBe("akr01-cn6f");
    expect(
      viewerSlugFromTebUrl("https://www.tsplits.com/talisbooks/viewer/rm22-ralf-meyer-nrj9"),
    ).toBe("rm22-ralf-meyer-nrj9");
    expect(viewerSlugFromTebUrl("https://example.com/custom-teb")).toBeNull();
    expect(viewerSlugFromTebUrl(null)).toBeNull();
  });

  it("rewrites the short URL onto the shared TEB viewer path", () => {
    const config = read("next.config.ts");
    const middleware = read("middleware.ts");
    expect(config).toContain('source: "/:fastCode([a-zA-Z]{2,3}[0-9]{2})/teb"');
    expect(config).toContain('destination: "/talisbooks/teb/:fastCode"');
    expect(middleware).toContain("`/talisbooks/teb/${shortCode[0].toLowerCase()}`");
    expect(read("app/talisbooks/teb/[fastCode]/page.tsx")).toContain("openTalisBooksViewer");
    expect(read("app/talisbooks/viewer/[slug]/page.tsx")).toContain("openTalisBooksViewer");
    expect(read("lib/talispros/fast-code-teb-server.ts")).toContain("tebUrl");
    expect(read("app/talisbooks/teb/[fastCode]/page.tsx")).toContain("notFound");
  });

  it("treats the short URL as viewer chrome and keeps /<fastCode> as the home link", () => {
    expect(isFastCodeTebPublicPath("/akr01/teb")).toBe(true);
    expect(isFastCodeTebPublicPath("/akr01")).toBe(false);
    expect(isTalisBooksViewerChromePath("/talisbooks/viewer/akr01-cn6f")).toBe(true);
    expect(isTalisBooksViewerChromePath("/rm22/teb")).toBe(true);
  });
});

describe("TEB viewer SEO copy", () => {
  it("uses the ebook title when the PIN label is only the FAST Code fallback", () => {
    expect(isFastCodeFallbackPinLabel("Akr01", "akr01")).toBe(true);
    expect(
      viewerRealtimeSeoCopy({
        pinLabel: "Akr01",
        title: "An Executive Introduction to Tsplits™",
        description:
          "This Pre-Call Orientation and Platform Guide introduces executives and partners to the Tsplits™ ecosystem.",
        fastCode: "akr01",
      }),
    ).toEqual({
      title: "An Executive Introduction to Tsplits™",
      description:
        "This Pre-Call Orientation and Platform Guide introduces executives and partners to the Tsplits™ ecosystem.",
    });
  });

  it("keeps a real PIN label as the title", () => {
    expect(
      viewerRealtimeSeoCopy({
        pinLabel: "160 Macs Rd, Richmond County, NS B0E 3B0, Canada",
        title: "Ralf Meyer",
        description: "Oceanfront acreage with a quiet cove.",
        fastCode: "rm22",
      }).title,
    ).toBe("160 Macs Rd, Richmond County, NS B0E 3B0, Canada");
  });

  it("never uses PDF or draft text as the description", () => {
    expect(
      viewerRealtimeSeoCopy({
        title: "Lookbook",
        description: "PDF",
        subtitle: "A guided look at the property.",
        fastCode: "ab01",
      }).description,
    ).toBe("A guided look at the property.");
    expect(
      viewerRealtimeSeoCopy({
        title: "Lookbook",
        description: "Draft Talisbook™ for FAST Code AB01.",
        fastCode: "ab01",
      }).description,
    ).not.toMatch(/draft|pdf/i);
  });
});

describe("TEB cover OG card", () => {
  it("places the whole cover uncropped on a 1200x630 card", async () => {
    const cover = await sharp({
      create: {
        width: 400,
        height: 560,
        channels: 3,
        background: "#102038",
      },
    })
      .jpeg()
      .toBuffer();
    const card = await renderCoverOgCard(cover);
    const meta = await sharp(card).metadata();
    expect(meta.width).toBe(SHARE_OG_WIDTH);
    expect(meta.height).toBe(SHARE_OG_HEIGHT);
    expect(meta.format).toBe("jpeg");
    const { data, info } = await sharp(card).raw().toBuffer({ resolveWithObject: true });
    const left = data[0] ?? 0;
    const center = data[(Math.floor(info.height / 2) * info.width + Math.floor(info.width / 2)) * info.channels] ?? 0;
    expect(left).toBeGreaterThan(8);
    expect(center).toBeGreaterThan(8);
    expect(read("app/api/og/talisbooks/[slug]/route.ts")).toContain("renderCoverOgCard");
    expect(read("app/api/og/talisbooks/[slug]/route.ts")).not.toContain("loadViewerPartingShotUrl");
  });

  it("keeps the Windswept card when createMetadata has no shareImage", () => {
    const meta = createMetadata({
      title: "Home",
      description: "Tsplits™",
      path: "/",
    });
    const images = meta.openGraph?.images as Array<{ url: string }>;
    expect(images?.[0]?.url).toBe("https://www.tsplits.com/og/tsplits-windswept.jpg");
  });
});

describe("TEB NDA gate", () => {
  it("is off unless settings.requireNda is true", () => {
    expect(bookRequiresNda(null)).toBe(false);
    expect(bookRequiresNda({})).toBe(false);
    expect(bookRequiresNda({ requireNda: false })).toBe(false);
    expect(bookRequiresNda({ requireNda: true })).toBe(true);
    expect(withRequireNda({ other: 1 }, true)).toEqual({ other: 1, requireNda: true });
  });

  it("keeps the English NDA text exact and gates every open path", () => {
    expect(TEB_NDA_TITLE).toBe("Tsplits Inc. Non-Disclosure Agreement");
    expect(TEB_NDA_TEXT.startsWith("Tsplits Inc. Non-Disclosure Agreement")).toBe(true);
    expect(TEB_NDA_TEXT).toContain("342 Eskasoni Road, Northside East Bay, Nova Scotia, Canada, B1J 1K8");
    expect(TEB_NDA_TEXT).toContain("11. Electronic Signature");
    expect(TEB_NDA_TEXT).not.toContain("\u2014");
    const open = read("lib/talisbooks/viewer/open-viewer.tsx");
    expect(open).toContain("visitorMayOpenTebPages");
    expect(open).toContain("TebNdaSigner");
    expect(open).toContain("private: Boolean(book.requireNda || book.requireAdmin)");
    expect(open).toContain("loadBookNdaSettings");
    expect(open.indexOf("loadBookNdaSettings")).toBeLessThan(
      open.indexOf("resolveViewerBookBySlug(input.slug"),
    );
    expect(open).toContain("coverImageUrl: ndaBook.coverImageUrl");
    expect(open).toContain("<TebNdaSigner");
    expect(open).not.toContain("<TebNdaSigner book=");
    expect(read("lib/talisbooks/mapsite-ebook-service.ts")).toContain("visitorMayOpenTebPages");
    expect(read("components/talispros/ebook-editor/OwnerEbookEditor.tsx")).toContain(
      "Require visitors to sign an NDA before this TEB opens",
    );
    expect(read("app/admin/contracts/page.tsx")).toContain("Signed NDAs");
    expect(read("lib/talispros/mapsite-contract-service.ts")).toContain('.eq("document", "nda")');
    expect(isSafeTebReturnPath("/akr01/teb")).toBe(true);
    expect(isSafeTebReturnPath("/talisbooks/viewer/akr01-cn6f")).toBe(true);
    expect(isSafeTebReturnPath("https://evil.example/teb")).toBe(false);
  });

  it("opens the NDA as a locked desktop dialog and mobile drawer", () => {
    const signer = read("components/talisbooks/viewer/TebNdaSigner.tsx");
    expect(signer).toContain('role="dialog"');
    expect(signer).toContain('aria-modal="true"');
    expect(signer).toContain("md:items-center");
    expect(signer).toContain("items-end");
    expect(signer).toContain("rounded-t-md");
    expect(signer).toContain("md:rounded-md");
    expect(signer).toContain('maxWidth: "48rem"');
    expect(signer).toContain("z-[100]");
    expect(signer).toContain("max-h-[85dvh]");
    expect(signer).toContain("object-cover");
    expect(signer).toContain("fixed inset-0 z-[90]");
    expect(signer).toContain("overflow-y-auto");
    expect(signer).toContain('form="teb-nda-sign-form"');
    expect(signer).toContain("revealMissingField");
    expect(signer).toContain("scrollFieldIntoOverlay");
    expect(signer).toContain("focus({ preventScroll: true })");
    expect(signer).toContain("bg-[#046bd9]");
    expect(signer).toContain("rounded-md");
    expect(signer).not.toContain("rounded-full");
    expect(signer).not.toContain("onClose");
    expect(signer).not.toContain("onClick={onClose}");
    expect(signer).toContain('event.key === "Escape"');
    expect(signer).toContain("event.preventDefault()");
    expect(signer).toContain("coverImageUrl");
    expect(signer).not.toContain("heroImageUrl");
    expect(signer).not.toContain("spreadImageUrl");
    expect(signer).not.toContain("\u2014");
    expect(signer).not.toMatch(/scraped/i);
  });
});
