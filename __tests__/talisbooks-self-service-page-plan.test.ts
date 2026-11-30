import { describe, expect, it } from "vitest";
import { getGlasshouseBrochureSource } from "@/lib/talisbooks/permanent-pages/glasshouse-brochure";
import {
  assignFacingUploadRoles,
  buildSelfServiceEbookPageRows,
  FRONT_COVER_PORTRAIT_MESSAGE,
  FRONT_COVER_REQUIRED_MESSAGE,
  isPortraitCoverImage,
  isSelfServiceSpreadCandidate,
  parseSelfServiceBookOptions,
  parseSelfServiceCaptions,
  selectLandscapesFittingLeaves,
  selectLandscapesForImageCap,
  selfServicePageCount,
  SELF_SERVICE_ABSOLUTE_MAX_PAGES,
  SELF_SERVICE_BOTH_CONTENT_TOTAL_PAGES,
  SELF_SERVICE_DEFAULT_TOTAL_PAGES,
  SELF_SERVICE_LOT_PAGE,
  SELF_SERVICE_MAX_INTERIOR_IMAGES,
  SELF_SERVICE_MAX_UPLOAD_IMAGES,
  SELF_SERVICE_PROTECTED_ENDING_SPREADS,
  validateExplicitCoverAssets,
  type SelfServiceBookOptions,
} from "@/lib/talisbooks/self-service-page-plan";
import { isMattedSpreadPage } from "@/lib/talisbooks/viewer/spread-layout";

const portrait = (n: number) => ({
  url: `https://cdn.example/portrait-${n}.jpg`,
  width: 1200,
  height: 1800,
});

const landscape = (n: number) => ({
  url: `https://cdn.example/landscape-${n}.jpg`,
  width: 2400,
  height: 1200,
});

const baseInput = {
  title: "Cliff Lot",
  description: "Oceanfront acreage.",
  location: "Meat Cove, NS",
  coverImageUrl: "https://cdn.example/cover.jpg",
  backCoverImageUrl: "https://cdn.example/back.jpg",
  agent: {
    name: "Alex Owner",
    phone: "902-555-0100",
    email: "alex@example.com",
    brokerageName: "Owner Listing",
    brokerageLogoUrl: "https://cdn.example/logo.png",
  },
};

function options(
  partial: Partial<SelfServiceBookOptions> = {},
): SelfServiceBookOptions {
  return {
    facingPages: true,
    captions: false,
    advertising: false,
    globalContent: false,
    customContent: false,
    protectEndingSpreads: 0,
    ...partial,
  };
}

describe("self-service ebook page plan (facing spreads)", () => {
  it("treats every upload as interior content; first landscape stays an interior spread", () => {
    // Raised from 20 so long PDF books (e.g. 30 PDF pages = 60 book pages) fit.
    expect(SELF_SERVICE_MAX_UPLOAD_IMAGES).toBe(60);
    const uploads = [
      { url: "https://cdn.example/cover-spread.jpg", width: 2400, height: 1200 },
      { url: "https://cdn.example/portrait-early.jpg", width: 1200, height: 1800 },
      { url: "https://cdn.example/interior-1.jpg", width: 1600, height: 1200 },
      { url: "https://cdn.example/interior-2.jpg", width: 1200, height: 1800 },
      ...Array.from({ length: SELF_SERVICE_MAX_INTERIOR_IMAGES }, (_, i) => ({
        url: `https://cdn.example/extra-${i + 1}.jpg`,
        width: 1600,
        height: 1200,
      })),
    ];
    const roles = assignFacingUploadRoles(uploads);
    expect(roles.coverSpreadImageUrl).toBeNull();
    expect(roles.coverImageUrl).toBeNull();
    expect(roles.backCoverImageUrl).toBeNull();
    expect(roles.landscapes[0]?.url).toBe("https://cdn.example/cover-spread.jpg");
    expect(roles.landscapes[1]?.url).toBe("https://cdn.example/portrait-early.jpg");
    expect(roles.landscapes).toHaveLength(SELF_SERVICE_MAX_INTERIOR_IMAGES);
    expect(roles.galleryUrls).toHaveLength(uploads.length);
  });

  it("does not treat a portrait first image as a cover", () => {
    const roles = assignFacingUploadRoles([
      { url: "https://cdn.example/p1.jpg", width: 1000, height: 1400 },
      { url: "https://cdn.example/p2.jpg", width: 1000, height: 1400 },
    ]);
    expect(roles.coverSpreadImageUrl).toBeNull();
    expect(roles.landscapes).toHaveLength(2);
    expect(roles.landscapes[0]?.url).toBe("https://cdn.example/p1.jpg");
  });

  it("rejects landscape images as covers and accepts portrait covers", () => {
    expect(isPortraitCoverImage(1200, 1800)).toBe(true);
    expect(isPortraitCoverImage(1800, 1200)).toBe(false);
    expect(isPortraitCoverImage(1000, 1000)).toBe(false);
    expect(validateExplicitCoverAssets(null, null)).toBe(FRONT_COVER_REQUIRED_MESSAGE);
    expect(
      validateExplicitCoverAssets(
        { url: "https://cdn.example/front.jpg", width: 1800, height: 1200 },
        { url: "https://cdn.example/back.jpg", width: 1200, height: 1800 },
      ),
    ).toBe(FRONT_COVER_PORTRAIT_MESSAGE);
  });

  it("TEST 1: landscape image becomes one two-page spread without duplicating the photo", () => {
    expect(isSelfServiceSpreadCandidate(2400, 1200)).toBe(true);
    const rows = buildSelfServiceEbookPageRows({
      ...baseInput,
      landscapes: [landscape(1)],
      options: options(),
    });
    expect(rows).toHaveLength(SELF_SERVICE_DEFAULT_TOTAL_PAGES);
    const left = rows.find((r) => r.page_number === 2);
    const right = rows.find((r) => r.page_number === 3);
    expect(left?.content.layout).toBe("centerfold_left");
    expect(right?.content.layout).toBe("centerfold_right");
    expect(left?.content.spreadImageUrl).toBe(landscape(1).url);
    expect(right?.content.spreadImageUrl).toBe(landscape(1).url);
    expect(left?.content.heroImageUrl).toBeUndefined();
    expect(right?.content.heroImageUrl).toBeUndefined();
    expect(left?.content.spreadMat).toBe(true);
    expect(isMattedSpreadPage(left!.content as never)).toBe(true);
    expect(isMattedSpreadPage(right!.content as never)).toBe(true);
  });

  it("TEST 2: portrait image occupies one single page", () => {
    expect(isSelfServiceSpreadCandidate(1200, 1800)).toBe(false);
    const rows = buildSelfServiceEbookPageRows({
      ...baseInput,
      landscapes: [portrait(1)],
      options: options(),
    });
    const page = rows.find((r) => r.page_number === 2);
    expect(page?.content.layout).toBe("facing");
    expect(page?.content.layoutType).toBe("single");
    expect(page?.content.heroImageUrl).toBe(portrait(1).url);
    expect(page?.content.spreadImageUrl).toBeUndefined();
    expect(rows.find((r) => r.page_number === 3)?.content.heroImageUrl).toBeUndefined();
  });

  it("TEST 3: landscape + caption is one spread with one caption string (left-leaf template)", () => {
    const rows = buildSelfServiceEbookPageRows({
      ...baseInput,
      landscapes: [landscape(1)],
      options: options({ captions: true }),
      captions: [{ text: "West ridge at dusk", skipped: false }],
    });
    const left = rows.find((r) => r.page_number === 2);
    const right = rows.find((r) => r.page_number === 3);
    expect(left?.content.captionsEnabled).toBe(true);
    expect(right?.content.captionsEnabled).toBe(true);
    expect(left?.content.title).toBe("West ridge at dusk");
    expect(right?.content.title).toBe("West ridge at dusk");
    expect(left?.content.spreadImageUrl).toBe(right?.content.spreadImageUrl);
  });

  it("TEST 4: portrait + caption sits on that single page", () => {
    const rows = buildSelfServiceEbookPageRows({
      ...baseInput,
      landscapes: [portrait(1)],
      options: options({ captions: true }),
      captions: [{ text: "Entry hall", skipped: false }],
    });
    const page = rows.find((r) => r.page_number === 2);
    expect(page?.content.layout).toBe("facing");
    expect(page?.content.title).toBe("Entry hall");
    expect(page?.content.captionsEnabled).toBe(true);
    expect(page?.content.captionSkipped).toBe(false);
  });

  it("TEST 5: skipped landscape caption keeps the reserved band", () => {
    const rows = buildSelfServiceEbookPageRows({
      ...baseInput,
      landscapes: [landscape(1)],
      options: options({ captions: true }),
      captions: [{ text: "", skipped: true }],
    });
    const left = rows.find((r) => r.page_number === 2);
    const right = rows.find((r) => r.page_number === 3);
    expect(left?.content.captionSkipped).toBe(true);
    expect(right?.content.captionSkipped).toBe(true);
    expect(left?.content.captionsEnabled).toBe(true);
    expect(right?.content.title).toBe("");
    expect(left?.content.spreadImageUrl).toBe(landscape(1).url);
  });

  it("TEST 6: each landscape becomes its own independent spread", () => {
    const rows = buildSelfServiceEbookPageRows({
      ...baseInput,
      landscapes: [landscape(1), landscape(2), landscape(3)],
      options: options(),
    });
    const spreads = [
      [2, 3, landscape(1).url],
      [4, 5, landscape(2).url],
      [6, 7, landscape(3).url],
    ] as const;
    for (const [leftPage, rightPage, url] of spreads) {
      const left = rows.find((r) => r.page_number === leftPage);
      const right = rows.find((r) => r.page_number === rightPage);
      expect(left?.content.spreadImageUrl).toBe(url);
      expect(right?.content.spreadImageUrl).toBe(url);
      expect(left?.content.layout).toBe("centerfold_left");
      expect(right?.content.layout).toBe("centerfold_right");
    }
    expect(rows.find((r) => r.page_number === 2)?.content.spreadImageUrl).not.toBe(
      rows.find((r) => r.page_number === 4)?.content.spreadImageUrl,
    );
  });

  it("TEST 7: mixed portrait and landscape pack as page / spread / page / spread", () => {
    const rows = buildSelfServiceEbookPageRows({
      ...baseInput,
      landscapes: [portrait(1), landscape(2), portrait(3), landscape(4)],
      options: options({ captions: true }),
      captions: [
        { text: "A", skipped: false },
        { text: "B", skipped: false },
        { text: "C", skipped: false },
        { text: "D", skipped: false },
      ],
    });
    const p2 = rows.find((r) => r.page_number === 2);
    expect(p2?.content.layout).toBe("facing");
    expect(p2?.content.heroImageUrl).toBe(portrait(1).url);
    expect(p2?.content.title).toBe("A");

    // Portrait on left leaf (page 2); next landscape must start on the next left leaf (page 4)
    // after padding the odd right leaf (page 3).
    const p3 = rows.find((r) => r.page_number === 3);
    expect(p3?.content.layout).toBe("facing");
    expect(p3?.content.heroImageUrl).toBeUndefined();

    const p4 = rows.find((r) => r.page_number === 4);
    const p5 = rows.find((r) => r.page_number === 5);
    expect(p4?.content.layout).toBe("centerfold_left");
    expect(p5?.content.layout).toBe("centerfold_right");
    expect(p4?.content.spreadImageUrl).toBe(landscape(2).url);
    expect(p5?.content.spreadImageUrl).toBe(landscape(2).url);
    expect(p5?.content.title).toBe("B");

    const p6 = rows.find((r) => r.page_number === 6);
    expect(p6?.content.layout).toBe("facing");
    expect(p6?.content.heroImageUrl).toBe(portrait(3).url);
    expect(p6?.content.title).toBe("C");

    const p7 = rows.find((r) => r.page_number === 7);
    expect(p7?.content.layout).toBe("facing");
    expect(p7?.content.heroImageUrl).toBeUndefined();

    const p8 = rows.find((r) => r.page_number === 8);
    const p9 = rows.find((r) => r.page_number === 9);
    expect(p8?.content.layout).toBe("centerfold_left");
    expect(p9?.content.layout).toBe("centerfold_right");
    expect(p8?.content.spreadImageUrl).toBe(landscape(4).url);
    expect(p9?.content.spreadImageUrl).toBe(landscape(4).url);
    expect(p9?.content.title).toBe("D");
  });

  it("TEST 8: generated spread metadata matches the viewer matted-spread contract", () => {
    const rows = buildSelfServiceEbookPageRows({
      ...baseInput,
      landscapes: [landscape(1)],
      options: options(),
    });
    const left = rows.find((r) => r.page_number === 2)!.content;
    const right = rows.find((r) => r.page_number === 3)!.content;
    expect(isMattedSpreadPage(left as never)).toBe(true);
    expect(isMattedSpreadPage(right as never)).toBe(true);
    expect(left.spreadImageUrl).toBe(right.spreadImageUrl);
    expect(left.layout).toBe("centerfold_left");
    expect(right.layout).toBe("centerfold_right");
  });

  it("keeps 20 pages without blank endpapers; cover/back stay art-only", () => {
    const rows = buildSelfServiceEbookPageRows({
      ...baseInput,
      landscapes: [landscape(1), portrait(2)],
      options: options(),
    });
    expect(selfServicePageCount(options())).toBe(SELF_SERVICE_DEFAULT_TOTAL_PAGES);
    expect(rows).toHaveLength(SELF_SERVICE_DEFAULT_TOTAL_PAGES);
    expect(rows.find((r) => r.page_number === SELF_SERVICE_LOT_PAGE)?.content.layout).toBe(
      "cover",
    );
    expect(rows.find((r) => r.page_number === SELF_SERVICE_LOT_PAGE)?.content.exactPdfPage).toBe(
      true,
    );
    const back = rows.find((r) => r.page_number === SELF_SERVICE_DEFAULT_TOTAL_PAGES)?.content;
    expect(back?.layout).toBe("cover");
    expect(back?.pageRole).toBe("cover");
    expect(back?.exactPdfPage).toBe(true);
    expect(back?.heroImageUrl).toBe(baseInput.backCoverImageUrl);
    expect(rows.some((r) => String(r.slug).startsWith("endpaper"))).toBe(false);
  });

  it("places custom content on pages 2–3 and global Glasshouse on the inside back", () => {
    const glasshouse = getGlasshouseBrochureSource();
    const rows = buildSelfServiceEbookPageRows({
      ...baseInput,
      landscapes: [landscape(1)],
      options: options({
        customContent: true,
        globalContent: true,
        advertising: true,
      }),
    });
    expect(selfServicePageCount(options({ customContent: true, globalContent: true }))).toBe(
      SELF_SERVICE_BOTH_CONTENT_TOTAL_PAGES,
    );
    expect(rows).toHaveLength(24);
    expect(rows.find((r) => r.page_number === 2)?.content.layout).toBe("custom_content");
    expect(rows.find((r) => r.page_number === 4)?.content.layout).toBe("centerfold_left");
    expect(rows.find((r) => r.page_number === 22)?.content.layout).toBe("global_content");
    expect(rows.find((r) => r.page_number === 22)?.content.spreadImageUrl).toBe(
      glasshouse.spreadImageUrl,
    );
    expect(rows.find((r) => r.page_number === 23)?.content.spreadImageUrl).toBe(
      glasshouse.spreadImageUrl,
    );
    expect(rows.find((r) => r.page_number === 22)?.content.heroImageUrl).toBe(
      rows.find((r) => r.page_number === 23)?.content.heroImageUrl,
    );
    expect(rows.find((r) => r.page_number === 22)?.content.pricingLine).toBe(
      glasshouse.pricingLine,
    );
  });

  it("keeps an RM22-length landscape plan including the first product sheet and last outro", () => {
    const interiors = Array.from({ length: 10 }, (_, i) => landscape(i + 1));
    const rows = buildSelfServiceEbookPageRows({
      ...baseInput,
      landscapes: interiors,
      options: options({ protectEndingSpreads: 2 }),
    });
    expect(rows.length).toBeGreaterThan(SELF_SERVICE_DEFAULT_TOTAL_PAGES);
    expect(rows.length).toBeLessThanOrEqual(SELF_SERVICE_ABSOLUTE_MAX_PAGES);
    expect(rows).toHaveLength(22);
    expect(rows.find((r) => r.page_number === 2)?.content.spreadImageUrl).toBe(
      interiors[0]?.url,
    );
    expect(rows.find((r) => r.page_number === 3)?.content.spreadImageUrl).toBe(
      interiors[0]?.url,
    );
    expect(rows.find((r) => r.page_number === 20)?.content.spreadImageUrl).toBe(
      interiors[9]?.url,
    );
    expect(rows.find((r) => r.page_number === 21)?.content.spreadImageUrl).toBe(
      interiors[9]?.url,
    );
    expect(rows.find((r) => r.page_number === 22)?.content.layout).toBe("cover");
  });

  it("never drops Intrinsic + Parting Shot when the page budget would overflow", () => {
    // More spreads than the absolute page cap can hold.
    const count = Math.ceil(SELF_SERVICE_ABSOLUTE_MAX_PAGES / 2) + 2;
    const interiors = Array.from({ length: count }, (_, i) => landscape(i + 1));
    const intrinsic = interiors[count - 2]!;
    const outro = interiors[count - 1]!;
    expect(SELF_SERVICE_PROTECTED_ENDING_SPREADS).toBe(2);

    const uncappedLeaves = count * 2 + 2;
    expect(uncappedLeaves).toBeGreaterThan(SELF_SERVICE_ABSOLUTE_MAX_PAGES);

    const selected = selectLandscapesFittingLeaves(
      interiors,
      SELF_SERVICE_ABSOLUTE_MAX_PAGES - 2,
      true,
      2,
    );
    expect(selected.at(-2)?.url).toBe(intrinsic.url);
    expect(selected.at(-1)?.url).toBe(outro.url);
    expect(selected[0]?.url).toBe(interiors[0]?.url);

    const overCount = SELF_SERVICE_MAX_INTERIOR_IMAGES + 2;
    const overCap = Array.from({ length: overCount }, (_, i) => landscape(i + 1));
    const capped = selectLandscapesForImageCap(
      overCap,
      SELF_SERVICE_MAX_INTERIOR_IMAGES,
      2,
    );
    expect(capped).toHaveLength(SELF_SERVICE_MAX_INTERIOR_IMAGES);
    expect(capped.at(-2)?.url).toBe(overCap[overCount - 2]?.url);
    expect(capped.at(-1)?.url).toBe(overCap[overCount - 1]?.url);

    const rows = buildSelfServiceEbookPageRows({
      ...baseInput,
      landscapes: interiors,
      options: options({ protectEndingSpreads: 2 }),
    });
    const back = rows[rows.length - 1];
    expect(back?.content.layout).toBe("cover");
    const lastSpreadRight = rows[rows.length - 2];
    const lastSpreadLeft = rows[rows.length - 3];
    const intrinsicRight = rows[rows.length - 4];
    const intrinsicLeft = rows[rows.length - 5];
    expect(lastSpreadLeft?.content.spreadImageUrl).toBe(outro.url);
    expect(lastSpreadRight?.content.spreadImageUrl).toBe(outro.url);
    expect(intrinsicLeft?.content.spreadImageUrl).toBe(intrinsic.url);
    expect(intrinsicRight?.content.spreadImageUrl).toBe(intrinsic.url);
    expect(rows.find((r) => r.page_number === 2)?.content.spreadImageUrl).toBe(
      interiors[0]?.url,
    );
  });

  it("parses book options and captions from JSON", () => {
    expect(parseSelfServiceBookOptions("")).toMatchObject({
      facingPages: true,
      captions: false,
      protectEndingSpreads: 0,
    });
    expect(
      parseSelfServiceBookOptions(JSON.stringify({ protectEndingSpreads: 2 })),
    ).toMatchObject({ protectEndingSpreads: 2 });
    expect(
      parseSelfServiceCaptions(
        JSON.stringify([{ text: "Hi", skipped: false }, { skipped: true }]),
      ),
    ).toEqual([
      { text: "Hi", skipped: false },
      { text: "", skipped: true },
    ]);
  });
});
