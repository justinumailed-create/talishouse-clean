export type GeneratedBookPageRow = {
  title: string;
  slug: string;
  page_number: number;
  sort_order: number;
  content: Record<string, unknown>;
  is_visible: boolean;
  created_at: string;
  updated_at: string;
};

function pdfInteriorSpreadRows(options: {
  urls: string[];
  startPage: number;
  now: string;
}): GeneratedBookPageRow[] {
  const rows: GeneratedBookPageRow[] = [];
  options.urls.forEach((url, index) => {
    const leftPage = options.startPage + index * 2;
    const rightPage = leftPage + 1;
    const sourcePageIndex = index + 1;
    rows.push(
      {
        title: `Spread ${index + 1} · left`,
        slug: `pdf-spread-${String(index + 1).padStart(2, "0")}-left`,
        page_number: leftPage,
        sort_order: leftPage,
        content: {
          pageRole: "property_content",
          layout: "centerfold_left",
          layoutType: "spread",
          title: "",
          body: "",
          spreadImageUrl: url,
          spreadMat: true,
          brochureLeaf: "left",
          sourcePageIndex,
        },
        is_visible: true,
        created_at: options.now,
        updated_at: options.now,
      },
      {
        title: `Spread ${index + 1} · right`,
        slug: `pdf-spread-${String(index + 1).padStart(2, "0")}-right`,
        page_number: rightPage,
        sort_order: rightPage,
        content: {
          pageRole: "property_content",
          layout: "centerfold_right",
          layoutType: "spread",
          title: "",
          body: "",
          spreadImageUrl: url,
          spreadMat: true,
          brochureLeaf: "right",
          sourcePageIndex,
        },
        is_visible: true,
        created_at: options.now,
        updated_at: options.now,
      },
    );
  });
  return rows;
}

/**
 * PDF uploads already split page 1 into portrait front/back covers on the
 * client. `pageImageUrls` are interiors only. Keep every interior, and drop a
 * URL only when it is one of those explicit cover assets so the wrap never
 * opens again as pages 2–3.
 */
export function exactPdfInteriorImageUrls(options: {
  pageImageUrls: string[];
  frontCoverUrl?: string | null;
  backCoverUrl?: string | null;
}): string[] {
  const coverUrls = new Set(
    [options.frontCoverUrl, options.backCoverUrl]
      .map((url) => url?.trim() || "")
      .filter(Boolean),
  );
  return options.pageImageUrls
    .map((url) => url.trim())
    .filter((url) => url.length > 0 && !coverUrls.has(url));
}

/** Front cover, every interior spread, then back cover. */
export function buildExactPdfEbookPageRows(options: {
  pageImageUrls: string[];
  frontCoverUrl: string | null;
  backCoverUrl: string | null;
  now: string;
}): GeneratedBookPageRow[] {
  const pageRows: GeneratedBookPageRow[] = [];
  const frontCoverUrl = options.frontCoverUrl?.trim() || null;
  const backCoverUrl = options.backCoverUrl?.trim() || null;

  if (frontCoverUrl) {
    pageRows.push({
      title: "Front cover",
      slug: "pdf-front-cover",
      page_number: 1,
      sort_order: 1,
      content: {
        pageRole: "cover",
        layout: "cover",
        title: "",
        body: "",
        heroImageUrl: frontCoverUrl,
        exactPdfPage: true,
        coverSpreadHalf: "front",
      },
      is_visible: true,
      created_at: options.now,
      updated_at: options.now,
    });
  }

  const interiorUrls = exactPdfInteriorImageUrls({
    pageImageUrls: options.pageImageUrls,
    frontCoverUrl,
    backCoverUrl,
  });
  pageRows.push(
    ...pdfInteriorSpreadRows({
      urls: interiorUrls,
      startPage: frontCoverUrl ? 2 : 1,
      now: options.now,
    }),
  );

  if (backCoverUrl) {
    const backPageNumber = pageRows.length + 1;
    pageRows.push({
      title: "Back cover",
      slug: "pdf-back-cover",
      page_number: backPageNumber,
      sort_order: backPageNumber,
      content: {
        pageRole: "cover",
        layout: "cover",
        title: "",
        body: "",
        heroImageUrl: backCoverUrl,
        exactPdfPage: true,
        coverSpreadHalf: "back",
      },
      is_visible: true,
      created_at: options.now,
      updated_at: options.now,
    });
  }

  return pageRows;
}
