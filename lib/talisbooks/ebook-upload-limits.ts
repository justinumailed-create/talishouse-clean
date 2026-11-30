/**
 * Self-service Talisbook™ upload limits (PDF or images).
 *
 * PDFs never leave the browser: pages are rasterized client-side and each
 * page image is shrunk to < 3.5 MB before POST /upload-image, so the Vercel
 * 4.5 MB Function body cap and the 20 MB storage bucket cap apply per page,
 * never to the whole PDF. These limits only guard the browser.
 *
 * Sized for Ralf's "Nine Hour Walk" test book: about 30 PDF pages (wrap
 * cover + landscape spreads = 60 book pages), 69 MB.
 */

/** Interior pages or images after the wrap cover (was 20; server cap was 18). */
export const EBOOK_UPLOAD_MAX_INTERIOR_PAGES = 60;

/** PDF pages read: page 1 wrap cover + interiors (was 22). */
export const EBOOK_UPLOAD_MAX_PDF_PAGES = EBOOK_UPLOAD_MAX_INTERIOR_PAGES + 1;

/**
 * Book pages ceiling: front + 60 landscape spreads (120 leaves) + back,
 * plus room for the optional Custom and Global sections (was 28).
 */
export const EBOOK_UPLOAD_MAX_BOOK_PAGES = 126;

/** Largest PDF accepted in the browser (no previous explicit limit). */
export const EBOOK_UPLOAD_MAX_PDF_MB = 150;
export const EBOOK_UPLOAD_MAX_PDF_BYTES = EBOOK_UPLOAD_MAX_PDF_MB * 1024 * 1024;

/** Preferred raster scale for crisp page images. */
export const EBOOK_PDF_RENDER_SCALE = 2;
/** Longest raster edge; uploads are shrunk to 2048 px anyway. */
export const EBOOK_PDF_MAX_CANVAS_EDGE_PX = 4096;
/** Stay under Safari / iOS canvas area limit (16,777,216 px). */
export const EBOOK_PDF_MAX_CANVAS_AREA_PX = 16_000_000;

const PDF_LOAD_BASE_TIMEOUT_MS = 20_000;
const PDF_LOAD_TIMEOUT_PER_MB_MS = 1_500;
const PDF_LOAD_MAX_TIMEOUT_MS = 240_000;
/** Per page render budget (was 20 s; heavy photo spreads need more on tablets). */
export const EBOOK_PDF_PAGE_RENDER_TIMEOUT_MS = 60_000;

/** PDF parse budget grows with file size: 20 s + 1.5 s per MB, max 4 min. */
export function ebookPdfLoadTimeoutMs(bytes: number): number {
  const mb = Math.max(0, Number.isFinite(bytes) ? bytes : 0) / (1024 * 1024);
  return Math.min(
    PDF_LOAD_MAX_TIMEOUT_MS,
    Math.round(PDF_LOAD_BASE_TIMEOUT_MS + mb * PDF_LOAD_TIMEOUT_PER_MB_MS),
  );
}

/**
 * Raster scale for one PDF page (viewport size at scale 1, in PDF points).
 * Keeps scale 2 for normal pages and spreads, but shrinks oversized pages so
 * the canvas never exceeds browser limits (a blank or failed page on Safari).
 */
export function ebookPdfRenderScale(width: number, height: number): number {
  const w = Number.isFinite(width) && width > 0 ? width : 1;
  const h = Number.isFinite(height) && height > 0 ? height : 1;
  const byEdge = EBOOK_PDF_MAX_CANVAS_EDGE_PX / Math.max(w, h);
  const byArea = Math.sqrt(EBOOK_PDF_MAX_CANVAS_AREA_PX / (w * h));
  return Math.min(EBOOK_PDF_RENDER_SCALE, byEdge, byArea);
}

export function isEbookPdfTooLarge(bytes: number): boolean {
  return Number.isFinite(bytes) && bytes > EBOOK_UPLOAD_MAX_PDF_BYTES;
}

/** Megabytes with one decimal, for user-facing messages. */
export function ebookFileSizeMb(bytes: number): string {
  return (Math.max(0, bytes) / (1024 * 1024)).toFixed(1);
}
