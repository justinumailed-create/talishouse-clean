import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  EBOOK_PDF_MAX_CANVAS_AREA_PX,
  EBOOK_PDF_MAX_CANVAS_EDGE_PX,
  EBOOK_UPLOAD_MAX_BOOK_PAGES,
  EBOOK_UPLOAD_MAX_INTERIOR_PAGES,
  EBOOK_UPLOAD_MAX_PDF_BYTES,
  EBOOK_UPLOAD_MAX_PDF_MB,
  EBOOK_UPLOAD_MAX_PDF_PAGES,
  ebookFileSizeMb,
  ebookPdfLoadTimeoutMs,
  ebookPdfRenderScale,
  isEbookPdfTooLarge,
} from "../lib/talisbooks/ebook-upload-limits";
import {
  convertPdfFileToImageFiles,
  EbookPdfTooLargeError,
  MAX_EBOOK_UPLOAD_PAGES,
} from "../lib/talisbooks/pdf-pages-to-images";
import {
  buildSelfServiceEbookPageRows,
  SELF_SERVICE_ABSOLUTE_MAX_PAGES,
  SELF_SERVICE_MAX_INTERIOR_IMAGES,
  SELF_SERVICE_MAX_UPLOAD_IMAGES,
} from "../lib/talisbooks/self-service-page-plan";
import {
  ONBOARDING_OPTIMIZE_MAX_TIMEOUT_MS,
  ONBOARDING_OPTIMIZE_TIMEOUT_MS,
  onboardingOptimizeTimeoutMs,
} from "../lib/onboarding-timing";
import { en } from "../lib/i18n/dictionaries/en";
import { de } from "../lib/i18n/dictionaries/de";
import { fmt } from "../lib/i18n/format";

const MB = 1024 * 1024;
/** Ralf's "Nine Hour Walk": ~30 PDF pages (wrap cover + spreads), 69 MB. */
const RALF_PDF_BYTES = 69 * MB;
const RALF_PDF_PAGES = 30;

function spread(i: number) {
  return { url: `https://cdn.example/spread-${i}.jpg`, width: 2048, height: 1325 };
}
function single(i: number) {
  return { url: `https://cdn.example/single-${i}.jpg`, width: 1325, height: 2048 };
}
const agent = { name: "Ralf Meyer" };

describe("eBook upload limits (Ralf's 60-page, 69 MB test book)", () => {
  it("accepts a 30-page, 69 MB PDF and at least 60 book pages", () => {
    expect(EBOOK_UPLOAD_MAX_PDF_PAGES).toBeGreaterThanOrEqual(RALF_PDF_PAGES);
    expect(MAX_EBOOK_UPLOAD_PAGES).toBe(EBOOK_UPLOAD_MAX_PDF_PAGES);
    expect(EBOOK_UPLOAD_MAX_PDF_PAGES).toBe(61);
    expect(EBOOK_UPLOAD_MAX_INTERIOR_PAGES).toBe(60);
    expect(SELF_SERVICE_MAX_UPLOAD_IMAGES).toBe(60);
    expect(SELF_SERVICE_MAX_INTERIOR_IMAGES).toBe(60);
    expect(SELF_SERVICE_ABSOLUTE_MAX_PAGES).toBe(EBOOK_UPLOAD_MAX_BOOK_PAGES);
    expect(EBOOK_UPLOAD_MAX_BOOK_PAGES).toBeGreaterThanOrEqual(120);
    expect(EBOOK_UPLOAD_MAX_PDF_MB).toBe(150);
    expect(isEbookPdfTooLarge(RALF_PDF_BYTES)).toBe(false);
    expect(isEbookPdfTooLarge(EBOOK_UPLOAD_MAX_PDF_BYTES + 1)).toBe(true);
  });

  it("lays out wrap cover + 29 spreads as a 60-page book with nothing dropped", () => {
    const interiors = Array.from({ length: RALF_PDF_PAGES - 1 }, (_, i) => spread(i + 1));
    const rows = buildSelfServiceEbookPageRows({
      title: "Nine Hour Walk",
      description: "",
      location: "",
      landscapes: interiors,
      coverImageUrl: "https://cdn.example/front.jpg",
      backCoverImageUrl: "https://cdn.example/back.jpg",
      agent,
    });
    expect(rows).toHaveLength(60);
    expect(rows.map((r) => r.page_number)).toEqual(
      Array.from({ length: 60 }, (_, i) => i + 1),
    );
    const placed = new Set(rows.map((r) => r.content.spreadImageUrl).filter(Boolean));
    for (const item of interiors) expect(placed.has(item.url)).toBe(true);
    expect(rows[0]?.content.layout).toBe("cover");
    expect(rows[59]?.content.layout).toBe("cover");
  });

  it("keeps every page of a mixed 15-spread + 14-single book", () => {
    const interiors = [
      ...Array.from({ length: 15 }, (_, i) => spread(i + 1)),
      ...Array.from({ length: 14 }, (_, i) => single(i + 1)),
    ];
    const rows = buildSelfServiceEbookPageRows({
      title: "Mixed",
      description: "",
      location: "",
      landscapes: interiors,
      coverImageUrl: "https://cdn.example/front.jpg",
      backCoverImageUrl: "https://cdn.example/back.jpg",
      agent,
    });
    const urls = new Set(
      rows.flatMap((r) => [r.content.spreadImageUrl, r.content.heroImageUrl, r.content.imageUrl]),
    );
    for (const item of interiors) expect(urls.has(item.url)).toBe(true);
    expect(rows.length).toBeGreaterThanOrEqual(1 + 15 * 2 + 14 + 1);
    expect(rows.length).toBeLessThanOrEqual(SELF_SERVICE_ABSOLUTE_MAX_PAGES);
  });

  it("rejects PDFs over 150 MB before reading them, with the sizes for the message", async () => {
    const huge = {
      name: "too-big.pdf",
      type: "application/pdf",
      size: 160 * MB,
      arrayBuffer: () => {
        throw new Error("must not read an oversized PDF");
      },
    } as unknown as File;
    const error = await convertPdfFileToImageFiles(huge).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(EbookPdfTooLargeError);
    expect((error as EbookPdfTooLargeError).bytes).toBe(160 * MB);
    expect(ebookFileSizeMb(160 * MB)).toBe("160.0");
  });

  it("keeps scale 2 for normal spreads and caps oversized pages under browser canvas limits", () => {
    expect(ebookPdfRenderScale(1224, 792)).toBe(2);
    expect(ebookPdfRenderScale(612, 792)).toBe(2);
    for (const [w, h] of [
      [3600, 2330],
      [3840, 2160],
      [14400, 7200],
      [2000, 2000],
    ] as const) {
      const scale = ebookPdfRenderScale(w, h);
      expect(Math.max(w, h) * scale).toBeLessThanOrEqual(EBOOK_PDF_MAX_CANVAS_EDGE_PX + 0.5);
      expect(w * scale * h * scale).toBeLessThanOrEqual(EBOOK_PDF_MAX_CANVAS_AREA_PX + 1);
      expect(scale).toBeGreaterThan(0);
    }
    expect(EBOOK_PDF_MAX_CANVAS_AREA_PX).toBeLessThan(16_777_216);
  });

  it("gives large PDFs more time to load, within a ceiling", () => {
    expect(ebookPdfLoadTimeoutMs(1 * MB)).toBeGreaterThanOrEqual(20_000);
    expect(ebookPdfLoadTimeoutMs(RALF_PDF_BYTES)).toBeGreaterThan(100_000);
    expect(ebookPdfLoadTimeoutMs(10_000 * MB)).toBe(240_000);
  });

  it("scales the image upload budget with page count instead of a fixed 3 minutes", () => {
    expect(onboardingOptimizeTimeoutMs(0)).toBe(ONBOARDING_OPTIMIZE_TIMEOUT_MS);
    expect(onboardingOptimizeTimeoutMs(10)).toBe(ONBOARDING_OPTIMIZE_TIMEOUT_MS);
    // 29 interiors + covers + logo/photo for Ralf's book.
    expect(onboardingOptimizeTimeoutMs(33)).toBeGreaterThan(ONBOARDING_OPTIMIZE_TIMEOUT_MS);
    expect(onboardingOptimizeTimeoutMs(64)).toBeGreaterThanOrEqual(500_000);
    expect(onboardingOptimizeTimeoutMs(10_000)).toBe(ONBOARDING_OPTIMIZE_MAX_TIMEOUT_MS);
  });

  it("has clear EN and DE upload copy with the new limits", () => {
    for (const dict of [en, de]) {
      const c = dict.ebookUpload;
      const hint = fmt(c.hint, { mb: 150, pages: 60 });
      expect(hint).toContain("150 MB");
      expect(hint).toContain("60");
      expect(fmt(c.pdfTooLarge, { size: "160.0", max: 150 })).toContain("160.0 MB");
      expect(fmt(c.pagesTrimmed, { count: 70, max: 61 })).toContain("61");
      for (const value of Object.values(c)) {
        expect(value).not.toMatch(/\u2014/);
        expect(value).not.toMatch(/FAST Code™|Mapsite™/);
      }
    }
    expect(de.ebookUpload.title).not.toBe(en.ebookUpload.title);
  });

  it("gives the Create eBook pages the site's blue nav, container and header", () => {
    const layout = readFileSync(
      join(process.cwd(), "components/talispros/TalisprosLayoutClient.tsx"),
      "utf8",
    );
    expect(layout).toMatch(/isOwnerEbookEditor =[\s\S]*Boolean\(isEbookGenerate\)/);
    expect(layout).toContain("const hideFooter = isDemoMapSite;");
    const client = readFileSync(
      join(process.cwd(), "components/talispros/EbookGenerateClient.tsx"),
      "utf8",
    );
    expect(client).toContain("mx-auto w-full max-w-4xl px-4 py-6");
    expect(client).not.toContain("max-w-[480px]");
    const ownerNew = readFileSync(
      join(process.cwd(), "app/talispros/mapsites/[fastCode]/ebooks/new/page.tsx"),
      "utf8",
    );
    expect(ownerNew).toContain("mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6");
    expect(ownerNew.indexOf("<MapSiteAdminEbookPanel")).toBeLessThan(
      ownerNew.indexOf("<OwnerReplaceImageTemplates"),
    );
  });
});
