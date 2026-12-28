import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildExactPdfEbookPageRows,
  exactPdfInteriorImageUrls,
} from "../lib/talisbooks/exact-pdf-page-rows";

const NOW = "2026-12-28T10:13:01.142Z";
const FRONT = "https://cdn.example/front-cover.webp";
const BACK = "https://cdn.example/back-cover.webp";
const WRAP = "https://cdn.example/wrap-cover.webp";

function interiors(count: number) {
  return Array.from(
    { length: count },
    (_, index) => `https://cdn.example/pdf-page-${String(index + 2).padStart(2, "0")}.webp`,
  );
}

function interiorSpreadUrls(rows: ReturnType<typeof buildExactPdfEbookPageRows>) {
  return rows
    .filter((row) => row.content.layout === "centerfold_left")
    .map((row) => String(row.content.spreadImageUrl || ""));
}

describe("PDF eBook interiors with separate front and back covers", () => {
  it("keeps every interior page of a 15-page wrap-cover PDF, in order", () => {
    const pageImageUrls = interiors(14);
    const rows = buildExactPdfEbookPageRows({
      pageImageUrls,
      frontCoverUrl: FRONT,
      backCoverUrl: BACK,
      now: NOW,
    });

    expect(exactPdfInteriorImageUrls({
      pageImageUrls,
      frontCoverUrl: FRONT,
      backCoverUrl: BACK,
    })).toEqual(pageImageUrls);
    expect(interiorSpreadUrls(rows)).toEqual(pageImageUrls);
    expect(rows).toHaveLength(1 + 14 * 2 + 1);
    expect(rows[0]?.content.heroImageUrl).toBe(FRONT);
    expect(rows[1]?.content.spreadImageUrl).toBe(pageImageUrls[0]);
    expect(rows[2]?.content.spreadImageUrl).toBe(pageImageUrls[0]);
    expect(rows.at(-1)?.content.heroImageUrl).toBe(BACK);
    expect(rows.map((row) => row.page_number)).toEqual(
      Array.from({ length: 30 }, (_, index) => index + 1),
    );
    const used = new Set(
      rows.flatMap((row) => [
        row.content.heroImageUrl,
        row.content.spreadImageUrl,
      ]),
    );
    expect(used.has(WRAP)).toBe(false);
    expect(interiorSpreadUrls(rows)).not.toContain(FRONT);
    expect(interiorSpreadUrls(rows)).not.toContain(BACK);
  });

  it("does not drop the first interior when only one cover URL is present", () => {
    const pageImageUrls = interiors(3);
    expect(
      exactPdfInteriorImageUrls({
        pageImageUrls,
        frontCoverUrl: FRONT,
        backCoverUrl: null,
      }),
    ).toEqual(pageImageUrls);
  });

  it("never places an explicit front or back cover URL on an interior spread", () => {
    const pageImageUrls = [FRONT, ...interiors(2), BACK];
    const rows = buildExactPdfEbookPageRows({
      pageImageUrls,
      frontCoverUrl: FRONT,
      backCoverUrl: BACK,
      now: NOW,
    });

    expect(interiorSpreadUrls(rows)).toEqual(interiors(2));
    expect(interiorSpreadUrls(rows)).not.toContain(FRONT);
    expect(interiorSpreadUrls(rows)).not.toContain(BACK);
    expect(interiorSpreadUrls(rows)).not.toContain(WRAP);
  });

  it("upload, editor, replace, and demo callers send interiors separately from split covers", () => {
    const generate = readFileSync(
      resolve("components/talispros/EbookGenerateClient.tsx"),
      "utf8",
    );
    const demo = readFileSync(
      resolve("components/talispros/demo-mapsite/DemoEbookGenerateClient.tsx"),
      "utf8",
    );
    const autoDraft = readFileSync(
      resolve("lib/talisbooks/auto-draft-ebook.ts"),
      "utf8",
    );
    const pageRows = readFileSync(
      resolve("lib/talisbooks/exact-pdf-page-rows.ts"),
      "utf8",
    );
    const converter = readFileSync(
      resolve("lib/talisbooks/pdf-pages-to-images.ts"),
      "utf8",
    );

    expect(converter).toContain("const interiors = pages.slice(1);");
    expect(generate).toContain("assignBookAssetsFromUploads");
    expect(generate).toContain("return interiors.map((pageFile) => ({");
    expect(generate).toContain('fd.set("uploadMode", fromPdf ? "pdf" : "images");');
    expect(generate).toContain('if (replaceBookId) fd.set("replaceBookId", replaceBookId);');
    expect(demo).toContain("optimizedImages: images");
    expect(demo).toContain("frontCover: covers.front");
    expect(demo).toContain("backCover: covers.back");
    expect(autoDraft).toContain("buildExactPdfEbookPageRows");
    expect(autoDraft).not.toContain("pageImageUrls.slice(1)");
    expect(pageRows).not.toContain("pageImageUrls.slice(1)");
  });
});
