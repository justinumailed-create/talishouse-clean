/**
 * Single self-service Talisbook™ page planner.
 *
 * One generator, configuration-driven:
 *   facingPages / captions / advertising / globalContent / customContent
 *
 * Upload roles (Level 1):
 *   Front/back covers are explicit portrait assets (not inferred from page 1)
 *   Uploaded images / PDF pages are interiors
 *   Landscape interiors = one complete two-page spread; portraits = one page
 *
 * Page count (Level 3) — maximums; books size to content (no blank endpapers):
 *   No Custom + No Global → ≤ 20, expanding up to 126 when interiors need it
 *   Only Custom           → ≤ 22
 *   Only Global           → ≤ 22
 *   Custom + Global       → ≤ 24
 * Landscape interiors that would overflow the default 20-page book extend
 * the total instead of dropping late pages (e.g. an RM22 product sheet).
 * When `protectEndingSpreads` is set (RM22: Intrinsic + Parting Shot), those
 * last interiors are always kept immediately before the back cover — never
 * dropped to satisfy a page cap.
 */

import { getGlasshouseBrochureSource } from "@/lib/talisbooks/permanent-pages/glasshouse-brochure";
import { isLandscapeSpreadCandidate } from "@/lib/talisbooks/viewer/spread-layout";
import {
  EBOOK_UPLOAD_MAX_BOOK_PAGES,
  EBOOK_UPLOAD_MAX_INTERIOR_PAGES,
} from "@/lib/talisbooks/ebook-upload-limits";

/** Interior pages/images accepted after the wrap cover (was 20). */
export const SELF_SERVICE_MAX_UPLOAD_IMAGES = EBOOK_UPLOAD_MAX_INTERIOR_PAGES;
/** Interiors kept by the page planner (was 18, which dropped long books). */
export const SELF_SERVICE_MAX_INTERIOR_IMAGES = EBOOK_UPLOAD_MAX_INTERIOR_PAGES;
/** Cover + up to 18 interior leaves + back (no blank endpaper spread). */
export const SELF_SERVICE_DEFAULT_TOTAL_PAGES = 20;
/** Only Custom or only Global adds a 2-page section before the back cover. */
export const SELF_SERVICE_SINGLE_CONTENT_TOTAL_PAGES = 22;
export const SELF_SERVICE_BOTH_CONTENT_TOTAL_PAGES = 24;
/**
 * Hard ceiling when landscape interiors need more than the default 20-page
 * book (RM22 template: 10 landscapes → 22 pages; a 60-page photo book of
 * spreads → 60+ pages). Never silently drop the first interior (product
 * sheet). Was 28.
 */
export const SELF_SERVICE_ABSOLUTE_MAX_PAGES = EBOOK_UPLOAD_MAX_BOOK_PAGES;
/** RM22 Intrinsic + Parting Shot — last two interior landscapes before the back cover. */
export const SELF_SERVICE_PROTECTED_ENDING_SPREADS = 2;
/** @deprecated Use selfServicePageCount() — kept for existing imports. */
export const SELF_SERVICE_TOTAL_PAGES = SELF_SERVICE_DEFAULT_TOTAL_PAGES;
export const SELF_SERVICE_LOT_PAGE = 1;
export const SELF_SERVICE_AD_INTRO_START = 16;
export const SELF_SERVICE_GLASSHOUSE_START = 20;
export const SELF_SERVICE_INTERIOR_SPREAD_STARTS = [
  2, 4, 6, 8, 10, 12, 14,
] as const;
export const SELF_SERVICE_MAX_LANDSCAPE_SPREADS =
  SELF_SERVICE_INTERIOR_SPREAD_STARTS.length;

export type SelfServiceLandscapeAsset = {
  url: string;
  width: number;
  height: number;
};

export type SelfServiceAgentDetails = {
  name: string;
  title?: string;
  phone?: string;
  email?: string;
  photoUrl?: string;
  brokerageLogoUrl?: string;
  brokerageName?: string;
  brokerageLine?: string;
};

export type SelfServiceBookOptions = {
  facingPages: boolean;
  captions: boolean;
  advertising: boolean;
  globalContent: boolean;
  customContent: boolean;
  /**
   * Keep the last N interior uploads even when the page budget is tight.
   * RM22 template path: 2 = Intrinsic Value, then The Parting Shot…!
   * Positions are relative to the back cover, not hardcoded page numbers.
   */
  protectEndingSpreads?: number;
};

export const DEFAULT_SELF_SERVICE_BOOK_OPTIONS: SelfServiceBookOptions = {
  facingPages: true,
  captions: false,
  advertising: false,
  globalContent: false,
  customContent: false,
  protectEndingSpreads: 0,
};

export type SelfServicePageCaption = {
  text: string;
  skipped: boolean;
};

export type SelfServicePagePlanInput = {
  title: string;
  description: string;
  location: string;
  /** Interior facing images (uploads 3–20) when facingPages is on. */
  landscapes: SelfServiceLandscapeAsset[];
  coverImageUrl: string | null;
  backCoverImageUrl?: string | null;
  agent: SelfServiceAgentDetails;
  options?: Partial<SelfServiceBookOptions>;
  /** Captions aligned to interior facing pages (uploads 3–20 / book interiors). */
  captions?: SelfServicePageCaption[];
  /**
   * Legacy flag — maps onto customContent when `options` is omitted.
   * @deprecated Use options.customContent
   */
  includeAdIntroSection?: boolean;
};

export type SelfServicePageRowContent = {
  title: string;
  slug: string;
  page_number: number;
  sort_order: number;
  content: Record<string, unknown>;
};

export function resolveSelfServiceBookOptions(
  input?: Partial<SelfServiceBookOptions> | null,
  legacyIncludeAdIntro?: boolean,
): SelfServiceBookOptions {
  const protectRaw = Number(input?.protectEndingSpreads);
  const protectEndingSpreads = Number.isFinite(protectRaw)
    ? Math.max(0, Math.floor(protectRaw))
    : 0;
  return {
    facingPages: input?.facingPages ?? true,
    captions: input?.captions ?? false,
    advertising: input?.advertising ?? false,
    globalContent: input?.globalContent ?? false,
    customContent:
      input?.customContent ?? (legacyIncludeAdIntro !== undefined ? legacyIncludeAdIntro : false),
    protectEndingSpreads,
  };
}

export function selfServicePageCount(options: SelfServiceBookOptions): number {
  if (options.customContent && options.globalContent) {
    return SELF_SERVICE_BOTH_CONTENT_TOTAL_PAGES;
  }
  if (options.customContent || options.globalContent) {
    return SELF_SERVICE_SINGLE_CONTENT_TOTAL_PAGES;
  }
  return SELF_SERVICE_DEFAULT_TOTAL_PAGES;
}

function leafCountForAsset(
  asset: SelfServiceLandscapeAsset,
  facingPages = true,
): number {
  return facingPages && isLandscapeSpreadCandidate(asset.width, asset.height)
    ? 2
    : 1;
}

/** Leaf count consumed by interior uploads (landscape = 2 pages). */
export function selfServiceInteriorLeafCount(
  landscapes: SelfServiceLandscapeAsset[],
  facingPages = true,
): number {
  let pages = 0;
  for (const asset of landscapes) {
    pages += leafCountForAsset(asset, facingPages);
  }
  return pages;
}

/**
 * Choose interiors that fit a leaf budget without dropping protected endings.
 * Head interiors (product sheet, intro) stay first; photo-captions in the
 * middle are dropped first when the cap is tight.
 */
export function selectLandscapesFittingLeaves(
  interiors: SelfServiceLandscapeAsset[],
  maxLeaves: number,
  facingPages = true,
  protectEndingSpreads = 0,
): SelfServiceLandscapeAsset[] {
  const protect = Math.min(
    Math.max(0, Math.floor(protectEndingSpreads)),
    interiors.length,
  );
  if (protect <= 0) {
    const kept: SelfServiceLandscapeAsset[] = [];
    let used = 0;
    for (const asset of interiors) {
      const need = leafCountForAsset(asset, facingPages);
      if (used + need > maxLeaves) break;
      kept.push(asset);
      used += need;
    }
    return kept;
  }

  const ending = interiors.slice(-protect);
  const flexible = interiors.slice(0, -protect);
  const endingLeaves = selfServiceInteriorLeafCount(ending, facingPages);
  let remaining = Math.max(0, maxLeaves - endingLeaves);
  const keptFlexible: SelfServiceLandscapeAsset[] = [];
  for (const asset of flexible) {
    const need = leafCountForAsset(asset, facingPages);
    if (need > remaining) break;
    keptFlexible.push(asset);
    remaining -= need;
  }
  return [...keptFlexible, ...ending];
}

/**
 * When more interiors are uploaded than the image cap, keep the protected
 * ending pair instead of slicing them off the tail.
 */
export function selectLandscapesForImageCap(
  interiors: SelfServiceLandscapeAsset[],
  maxImages: number,
  protectEndingSpreads = 0,
): SelfServiceLandscapeAsset[] {
  if (interiors.length <= maxImages) return interiors;
  const protect = Math.min(
    Math.max(0, Math.floor(protectEndingSpreads)),
    maxImages,
    interiors.length,
  );
  if (protect <= 0) return interiors.slice(0, maxImages);
  const ending = interiors.slice(-protect);
  const head = interiors.slice(0, maxImages - protect);
  return [...head, ...ending];
}

export function parseSelfServiceBookOptions(
  raw: string | null | undefined,
): SelfServiceBookOptions {
  if (!raw?.trim()) return resolveSelfServiceBookOptions();
  try {
    const parsed = JSON.parse(raw) as Partial<SelfServiceBookOptions>;
    return resolveSelfServiceBookOptions(parsed);
  } catch {
    return { ...DEFAULT_SELF_SERVICE_BOOK_OPTIONS };
  }
}

export function parseSelfServiceCaptions(
  raw: string | null | undefined,
): SelfServicePageCaption[] {
  if (!raw?.trim()) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item) => {
      if (!item || typeof item !== "object") {
        return { text: "", skipped: true };
      }
      const record = item as Record<string, unknown>;
      const skipped = record.skipped === true;
      const text = typeof record.text === "string" ? record.text.trim() : "";
      return { text, skipped };
    });
  } catch {
    return [];
  }
}

function facingPageRow(options: {
  pageNumber: number;
  slug: string;
  imageUrl: string | null;
  captionsEnabled: boolean;
  caption?: SelfServicePageCaption | null;
  leaf: "left" | "right";
}): SelfServicePageRowContent {
  const skipped = options.caption?.skipped === true;
  const captionText = skipped ? "" : options.caption?.text?.trim() || "";
  return {
    title: captionText || `Page ${options.pageNumber}`,
    slug: options.slug,
    page_number: options.pageNumber,
    sort_order: options.pageNumber,
    content: {
      pageRole: "property_content",
      layout: "facing",
      layoutType: "single",
      title: captionText,
      body: "",
      heroImageUrl: options.imageUrl || undefined,
      captionsEnabled: options.captionsEnabled,
      captionSkipped: skipped,
      captionAlign: "right",
      brochureLeaf: options.leaf,
    },
  };
}

function landscapeSpreadPair(options: {
  startPage: number;
  slugPrefix: string;
  imageUrl: string;
  captionsEnabled: boolean;
  caption?: SelfServicePageCaption | null;
}): SelfServicePageRowContent[] {
  const skipped = options.caption?.skipped === true;
  const captionText = skipped ? "" : options.caption?.text?.trim() || "";
  return [
    {
      title: captionText || `Spread ${options.startPage}`,
      slug: `${options.slugPrefix}-left`,
      page_number: options.startPage,
      sort_order: options.startPage,
      content: {
        pageRole: "property_content",
        layout: "centerfold_left",
        layoutType: "spread",
        title: captionText,
        body: "",
        spreadImageUrl: options.imageUrl,
        spreadMat: true,
        captionsEnabled: options.captionsEnabled,
        captionSkipped: skipped,
        brochureLeaf: "left",
      },
    },
    {
      title: captionText || `Spread ${options.startPage + 1}`,
      slug: `${options.slugPrefix}-right`,
      page_number: options.startPage + 1,
      sort_order: options.startPage + 1,
      content: {
        pageRole: "property_content",
        layout: "centerfold_right",
        layoutType: "spread",
        title: captionText,
        body: "",
        spreadImageUrl: options.imageUrl,
        spreadMat: true,
        captionsEnabled: options.captionsEnabled,
        captionSkipped: skipped,
        brochureLeaf: "right",
      },
    },
  ];
}

function customContentRows(options: {
  startPage: number;
  agent: SelfServiceAgentDetails;
  advertising: boolean;
  description: string;
}): SelfServicePageRowContent[] {
  const agent = options.agent;
  const brokerageName = agent.brokerageName?.trim() || "Tsplits™";
  const kicker = options.advertising ? "Advertisement" : undefined;
  return [
    {
      title: kicker || brokerageName,
      slug: "custom-content-left",
      page_number: options.startPage,
      sort_order: options.startPage,
      content: {
        pageRole: "agent_brokerage",
        layout: "custom_content",
        title: brokerageName,
        body: agent.brokerageLine?.trim() || options.description,
        agentName: agent.name,
        agentTitle: agent.title,
        agentPhone: agent.phone,
        agentEmail: agent.email,
        agentPhotoUrl: agent.photoUrl,
        brokerageName,
        brokerageLine: agent.brokerageLine,
        brokerageLogoUrl: agent.brokerageLogoUrl,
        advertisement: options.advertising,
        advertisementLabel: kicker,
        brochureLeaf: "left",
        systemKey: "custom_root_content",
      },
    },
    {
      title: "Listing contact",
      slug: "custom-content-right",
      page_number: options.startPage + 1,
      sort_order: options.startPage + 1,
      content: {
        pageRole: "property_content",
        layout: "custom_content",
        title: agent.name || "Listing contact",
        body: options.description,
        agentName: agent.name,
        agentTitle: agent.title || "Property owner",
        agentPhone: agent.phone,
        agentEmail: agent.email,
        agentPhotoUrl: agent.photoUrl,
        brokerageLogoUrl: agent.brokerageLogoUrl,
        brokerageName,
        advertisement: false,
        brochureLeaf: "right",
        systemKey: "custom_root_content",
      },
    },
  ];
}

function globalContentRows(options: {
  startPage: number;
  advertising: boolean;
}): SelfServicePageRowContent[] {
  const glasshouse = getGlasshouseBrochureSource();
  const kicker = options.advertising ? "Advertisement" : undefined;
  const caption = [glasshouse.left.body, glasshouse.pricingLine]
    .filter(Boolean)
    .join(" ");
  return [
    {
      title: kicker || glasshouse.left.title,
      slug: "global-content-left",
      page_number: options.startPage,
      sort_order: options.startPage,
      content: {
        pageRole: "property_content",
        layout: "global_content",
        title: glasshouse.left.title,
        body: caption,
        heroImageUrl: glasshouse.spreadImageUrl,
        spreadImageUrl: glasshouse.spreadImageUrl,
        pricingLine: glasshouse.pricingLine,
        disclaimer: glasshouse.disclaimer,
        advertisement: options.advertising,
        advertisementLabel: kicker,
        isPermanent: true,
        clientEditable: false,
        systemKey: glasshouse.key,
        brochureLeaf: "left",
      },
    },
    {
      title: glasshouse.right.title,
      slug: "global-content-right",
      page_number: options.startPage + 1,
      sort_order: options.startPage + 1,
      content: {
        pageRole: "property_content",
        layout: "global_content",
        title: glasshouse.right.title,
        body: glasshouse.right.body,
        heroImageUrl: glasshouse.spreadImageUrl,
        spreadImageUrl: glasshouse.spreadImageUrl,
        pricingLine: glasshouse.pricingLine,
        disclaimer: glasshouse.disclaimer,
        advertisement: false,
        isPermanent: true,
        clientEditable: false,
        systemKey: glasshouse.key,
        brochureLeaf: "right",
      },
    },
  ];
}

function coverRow(input: SelfServicePagePlanInput): SelfServicePageRowContent {
  return {
    title: "Front cover",
    slug: "front-cover",
    page_number: SELF_SERVICE_LOT_PAGE,
    sort_order: SELF_SERVICE_LOT_PAGE,
    content: {
      pageRole: "cover",
      layout: "cover",
      title: "",
      body: "",
      heroImageUrl: input.coverImageUrl || undefined,
      exactPdfPage: true,
      coverSpreadHalf: "front",
    },
  };
}

function backCoverRow(
  input: SelfServicePagePlanInput,
  pageNumber: number,
): SelfServicePageRowContent {
  const backCoverImageUrl = input.backCoverImageUrl?.trim() || null;
  return {
    title: "Back cover",
    slug: "back-cover",
    page_number: pageNumber,
    sort_order: pageNumber,
    content: {
      pageRole: "cover",
      layout: "cover",
      title: "",
      body: "",
      heroImageUrl: backCoverImageUrl || undefined,
      exactPdfPage: true,
      coverSpreadHalf: "back",
    },
  };
}

/**
 * Builds content rows for the configured self-service book.
 * Page numbers are always contiguous from 1.
 */
export function buildSelfServiceEbookPageRows(
  input: SelfServicePagePlanInput,
): SelfServicePageRowContent[] {
  const options = resolveSelfServiceBookOptions(
    input.options,
    input.includeAdIntroSection,
  );
  const protectEndingSpreads = options.protectEndingSpreads ?? 0;
  const facingPages = options.facingPages !== false;
  const interiors = selectLandscapesForImageCap(
    input.landscapes,
    SELF_SERVICE_MAX_INTERIOR_IMAGES,
    protectEndingSpreads,
  );
  const rows: SelfServicePageRowContent[] = [];
  const hasFrontCover = Boolean(input.coverImageUrl?.trim());
  const hasBackCover = Boolean(input.backCoverImageUrl?.trim());

  if (hasFrontCover) {
    rows.push(coverRow(input));
  }

  let cursor = hasFrontCover ? 2 : 1;
  if (options.customContent) {
    rows.push(
      ...customContentRows({
        startPage: cursor,
        agent: input.agent,
        advertising: options.advertising,
        description: input.description,
      }),
    );
    cursor += 2;
  }

  const reserveInsideBack = options.globalContent;
  const ending =
    protectEndingSpreads > 0 ? interiors.slice(-protectEndingSpreads) : [];
  const endingLeaves = selfServiceInteriorLeafCount(ending, facingPages);
  const protectedFloor =
    cursor -
    1 +
    endingLeaves +
    (reserveInsideBack ? 2 : 0) +
    (hasBackCover ? 1 : 0);
  const neededTotal =
    cursor -
    1 +
    selfServiceInteriorLeafCount(interiors, facingPages) +
    (reserveInsideBack ? 2 : 0) +
    (hasBackCover ? 1 : 0);
  // Raise the book to fit protected endings (Intrinsic + Parting Shot) even
  // if that exceeds the usual absolute cap. Never drop those two spreads.
  const totalPages = Math.max(
    protectedFloor,
    Math.min(
      SELF_SERVICE_ABSOLUTE_MAX_PAGES,
      Math.max(selfServicePageCount(options), neededTotal),
    ),
  );

  const backCoverPage = totalPages;
  // Reserve the inside-back spread only for Global (Glasshouse) content.
  // Blank endpapers are no longer used — match the pinned sample.
  const interiorEnd =
    backCoverPage - (hasBackCover ? 1 : 0) - (reserveInsideBack ? 2 : 0);
  const maxInteriorLeaves = Math.max(0, interiorEnd - cursor + 1);
  const placedInteriors = selectLandscapesFittingLeaves(
    interiors,
    maxInteriorLeaves,
    facingPages,
    protectEndingSpreads,
  );
  let pageCursor = cursor;
  let imageIndex = 0;
  let spreadIndex = 0;

  while (pageCursor <= interiorEnd) {
    const remaining = interiorEnd - pageCursor + 1;
    const asset = placedInteriors[imageIndex] ?? null;
    const leaf: "left" | "right" = pageCursor % 2 === 0 ? "left" : "right";
    const caption = options.captions ? input.captions?.[imageIndex] ?? null : null;
    const asSpread =
      Boolean(asset) &&
      options.facingPages !== false &&
      isLandscapeSpreadCandidate(asset!.width, asset!.height);

    if (asSpread && asset) {
      if (pageCursor % 2 === 1) {
        rows.push(
          facingPageRow({
            pageNumber: pageCursor,
            slug: `facing-pad-${pageCursor}`,
            imageUrl: null,
            captionsEnabled: false,
            leaf: "right",
          }),
        );
        pageCursor += 1;
        continue;
      }
      if (remaining < 2) {
        rows.push(
          facingPageRow({
            pageNumber: pageCursor,
            slug: `facing-${String(imageIndex + 1).padStart(2, "0")}`,
            imageUrl: asset.url,
            captionsEnabled: options.captions,
            caption,
            leaf,
          }),
        );
        pageCursor += 1;
        imageIndex += 1;
        continue;
      }
      spreadIndex += 1;
      rows.push(
        ...landscapeSpreadPair({
          startPage: pageCursor,
          slugPrefix: `spread-${String(spreadIndex).padStart(2, "0")}`,
          imageUrl: asset.url,
          captionsEnabled: options.captions,
          caption,
        }),
      );
      pageCursor += 2;
      imageIndex += 1;
      continue;
    }

    rows.push(
      facingPageRow({
        pageNumber: pageCursor,
        slug: `facing-${String(imageIndex + 1).padStart(2, "0")}`,
        imageUrl: asset?.url ?? null,
        captionsEnabled: options.captions && Boolean(asset),
        caption: asset ? caption : null,
        leaf,
      }),
    );
    pageCursor += 1;
    if (asset) imageIndex += 1;
  }

  if (options.globalContent) {
    rows.push(
      ...globalContentRows({
        startPage: backCoverPage - 2,
        advertising: options.advertising,
      }),
    );
  }

  if (hasBackCover) {
    rows.push(backCoverRow(input, backCoverPage));
  }

  return rows.sort((a, b) => a.page_number - b.page_number);
}

/** True when an upload should become a two-page landscape spread. */
export function isSelfServiceSpreadCandidate(width: number, height: number): boolean {
  return isLandscapeSpreadCandidate(width, height);
}

/** Interior facing pages that accept captions. Covers are never captioned. */
export function captionableInteriorCount(
  options?: SelfServiceBookOptions,
): number {
  void options;
  return SELF_SERVICE_MAX_INTERIOR_IMAGES;
}

/** Portrait covers are taller than they are wide. Square/landscape is invalid. */
export function isPortraitCoverImage(width: number, height: number): boolean {
  return (
    Number.isFinite(width) &&
    Number.isFinite(height) &&
    width > 0 &&
    height > width
  );
}

export const FRONT_COVER_REQUIRED_MESSAGE =
  "Please add a front cover before publishing your TalisBook™.";
export const BACK_COVER_REQUIRED_MESSAGE =
  "Please add a back cover before publishing your TalisBook™.";
export const FRONT_COVER_PORTRAIT_MESSAGE =
  "Please choose a portrait image for your front cover.";
export const BACK_COVER_PORTRAIT_MESSAGE =
  "Please choose a portrait image for your back cover.";

export type ExplicitCoverAsset = {
  url: string;
  width: number;
  height: number;
};

export function parseCoverImageJson(
  raw: string | null | undefined,
): ExplicitCoverAsset | null {
  if (!raw?.trim()) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    const record =
      parsed && typeof parsed === "object" && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : null;
    if (!record) return null;
    const url = String(record.url || "").trim();
    const width = Number(record.width);
    const height = Number(record.height);
    if (!url || !Number.isFinite(width) || !Number.isFinite(height)) return null;
    if (width <= 0 || height <= 0) return null;
    return { url, width: Math.round(width), height: Math.round(height) };
  } catch {
    return null;
  }
}

export function validateExplicitCoverAssets(
  front: ExplicitCoverAsset | null | undefined,
  back: ExplicitCoverAsset | null | undefined,
): string | null {
  if (!front?.url.trim()) return FRONT_COVER_REQUIRED_MESSAGE;
  if (!back?.url.trim()) return BACK_COVER_REQUIRED_MESSAGE;
  if (!isPortraitCoverImage(front.width, front.height)) {
    return FRONT_COVER_PORTRAIT_MESSAGE;
  }
  if (!isPortraitCoverImage(back.width, back.height)) {
    return BACK_COVER_PORTRAIT_MESSAGE;
  }
  return null;
}

/**
 * Upload roles (Level 1): every valid upload is interior content.
 * Covers are supplied separately as portrait assets.
 */
export function assignFacingUploadRoles(
  items: Array<{ url: string; width: number; height: number }>,
): {
  landscapes: SelfServiceLandscapeAsset[];
  /** Always null — covers are no longer inferred from image/PDF page 1. */
  coverSpreadImageUrl: string | null;
  coverImageUrl: string | null;
  backCoverImageUrl: string | null;
  galleryUrls: string[];
} {
  const landscapes: SelfServiceLandscapeAsset[] = [];
  const galleryUrls: string[] = [];

  for (const item of items) {
    if (!item.url || item.width <= 0 || item.height <= 0) continue;
    galleryUrls.push(item.url);
    if (landscapes.length < SELF_SERVICE_MAX_INTERIOR_IMAGES) {
      landscapes.push(item);
    }
  }

  return {
    landscapes,
    coverSpreadImageUrl: null,
    coverImageUrl: null,
    backCoverImageUrl: null,
    galleryUrls,
  };
}
