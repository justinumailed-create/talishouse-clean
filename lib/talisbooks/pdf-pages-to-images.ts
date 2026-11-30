/**
 * Client-side PDF → JPEG page rasters for the Self-Service Talisbook™ creator.
 * Each PDF page becomes one image File so the existing viewer pipeline stays unchanged.
 */

import {
  EBOOK_UPLOAD_UNSUPPORTED_MESSAGE,
  isAllowedEbookImageUpload,
  isAllowedEbookPdfUpload,
} from "@/lib/talisbooks/ebook-upload-formats";
import { textReferencesBlockedListingSource } from "@/lib/talisbooks/blocked-listing-sources";
import {
  EBOOK_PDF_PAGE_RENDER_TIMEOUT_MS,
  EBOOK_UPLOAD_MAX_PDF_BYTES,
  EBOOK_UPLOAD_MAX_PDF_PAGES,
  ebookFileSizeMb,
  ebookPdfLoadTimeoutMs,
  ebookPdfRenderScale,
  isEbookPdfTooLarge,
} from "@/lib/talisbooks/ebook-upload-limits";

const MAX_PAGES = EBOOK_UPLOAD_MAX_PDF_PAGES;
const SAME_ORIGIN_PDF_WORKER_SRC = "/pdf.worker.min.mjs";

function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  message: string,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(message)), timeoutMs);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

function isPdfFile(file: File): boolean {
  return isAllowedEbookPdfUpload(file);
}

function isImageFile(file: File): boolean {
  return isAllowedEbookImageUpload(file);
}

/** System builds must not rasterize a PDF whose text or metadata names realtor.ca. */
export class BlockedListingSourcePdfError extends Error {
  readonly code = "blocked-listing-source-pdf";

  constructor() {
    super(
      "This PDF can't be used for this Talisbook. Photos will be taken from the brokerage website.",
    );
    this.name = "BlockedListingSourcePdfError";
  }
}

async function pdfReferencesBlockedListingSource(document: {
  getMetadata: () => Promise<unknown>;
  numPages: number;
  getPage: (pageNumber: number) => Promise<{
    getTextContent: () => Promise<{ items: unknown[] }>;
  }>;
}): Promise<boolean> {
  const parts: string[] = [];
  try {
    const meta = (await document.getMetadata()) as {
      info?: unknown;
      metadata?: { getRaw?: () => string } | null;
    };
    if (meta?.info) parts.push(JSON.stringify(meta.info));
    const raw = meta?.metadata?.getRaw?.();
    if (raw) parts.push(String(raw));
  } catch {
    /* metadata is optional */
  }
  const pageCount = Math.min(document.numPages, 8);
  for (let pageNumber = 1; pageNumber <= pageCount; pageNumber += 1) {
    try {
      const page = await document.getPage(pageNumber);
      const content = await page.getTextContent();
      parts.push(
        content.items
          .map((item) =>
            item && typeof item === "object" && "str" in item ? String(item.str || "") : "",
          )
          .join(" "),
      );
    } catch {
      /* keep checking the remaining pages */
    }
  }
  return textReferencesBlockedListingSource(parts.join("\n"));
}

/** PDF is larger than EBOOK_UPLOAD_MAX_PDF_MB; the UI shows a localized message. */
export class EbookPdfTooLargeError extends Error {
  readonly code = "ebook-pdf-too-large";
  readonly bytes: number;
  readonly maxBytes: number;

  constructor(bytes: number, maxBytes = EBOOK_UPLOAD_MAX_PDF_BYTES) {
    super(
      `This PDF is ${ebookFileSizeMb(bytes)} MB. PDFs can be up to ${ebookFileSizeMb(maxBytes)} MB. Please export a smaller PDF and try again.`,
    );
    this.name = "EbookPdfTooLargeError";
    this.bytes = bytes;
    this.maxBytes = maxBytes;
  }
}

/** Release a canvas backing store right away (Safari caps total canvas memory). */
function releaseCanvas(canvas: HTMLCanvasElement) {
  canvas.width = 0;
  canvas.height = 0;
}

export function classifyUploadFile(file: File): "image" | "pdf" | "other" {
  if (isPdfFile(file)) return "pdf";
  if (isImageFile(file)) return "image";
  return "other";
}

async function canvasToJpegFile(
  canvas: HTMLCanvasElement,
  fileName: string
): Promise<File> {
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (result) resolve(result);
        else reject(new Error("Could not export PDF page as an image."));
      },
      "image/jpeg",
      0.92
    );
  });
  return new File([blob], fileName, { type: "image/jpeg" });
}

/**
 * Rasterize each PDF page to a JPEG File (same visual page → viewer page).
 */
export async function convertPdfFileToImageFiles(
  file: File,
  options?: {
    maxPages?: number;
    onProgress?: (done: number, total: number) => void;
    /** Unclaimed system FAST Code builds skip Realtor.ca composite PDFs. */
    systemBuild?: boolean;
    /** Total pages in the PDF, reported before rendering (may exceed maxPages). */
    onPageCount?: (sourcePages: number, readPages: number) => void;
  }
): Promise<File[]> {
  const maxPages = options?.maxPages ?? MAX_PAGES;
  if (isEbookPdfTooLarge(file.size)) {
    throw new EbookPdfTooLargeError(file.size);
  }
  let loadingTask: { promise: Promise<unknown>; destroy: () => Promise<void> } | null =
    null;
  try {
    const pdfjs = await import("pdfjs-dist");
    // Same-origin worker. A CDN workerSrc can hang forever if the script never
    // loads (blocked / CORS / offline), which looks like an endless extract loop.
    pdfjs.GlobalWorkerOptions.workerSrc = SAME_ORIGIN_PDF_WORKER_SRC;

    const data = new Uint8Array(await file.arrayBuffer());
    const task = pdfjs.getDocument({
      data,
      useWorkerFetch: false,
      isEvalSupported: false,
      disableRange: true,
      disableStream: true,
    });
    loadingTask = task;
    const document = await withTimeout(
      task.promise,
      ebookPdfLoadTimeoutMs(file.size),
      "Timed out reading the PDF. Check that the PDF.js worker is reachable.",
    );
    if (options?.systemBuild && (await pdfReferencesBlockedListingSource(document))) {
      throw new BlockedListingSourcePdfError();
    }
    const pageCount = Math.min(document.numPages, maxPages);
    options?.onPageCount?.(document.numPages, pageCount);
    const baseName = file.name.replace(/\.pdf$/i, "") || "pdf";
    const pages: File[] = [];

    for (let pageNumber = 1; pageNumber <= pageCount; pageNumber += 1) {
      const page = await document.getPage(pageNumber);
      const base = page.getViewport({ scale: 1 });
      // Scale 2 for normal pages and spreads; oversized pages are scaled down
      // so the canvas stays inside browser limits (Safari fails silently).
      const viewport = page.getViewport({
        scale: ebookPdfRenderScale(base.width, base.height),
      });
      const canvas = window.document.createElement("canvas");
      canvas.width = Math.max(1, Math.floor(viewport.width));
      canvas.height = Math.max(1, Math.floor(viewport.height));
      try {
        const context = canvas.getContext("2d");
        if (!context) {
          throw new Error("Canvas is not available to convert PDF pages.");
        }

        await withTimeout(
          page.render({
            canvasContext: context,
            viewport,
          }).promise,
          EBOOK_PDF_PAGE_RENDER_TIMEOUT_MS,
          `Timed out rendering PDF page ${pageNumber}.`,
        );

        pages.push(
          await canvasToJpegFile(
            canvas,
            `${baseName}-page-${String(pageNumber).padStart(2, "0")}.jpg`
          )
        );
      } finally {
        // Free each page's pixels before the next one: long photo books
        // otherwise exhaust browser canvas memory partway through.
        releaseCanvas(canvas);
        page.cleanup();
      }
      options?.onProgress?.(pageNumber, pageCount);
    }

    return pages;
  } catch (caught) {
    if (caught instanceof BlockedListingSourcePdfError) throw caught;
    if (caught instanceof EbookPdfTooLargeError) throw caught;
    if (caught instanceof Error && caught.message && !caught.message.startsWith("Canvas")) {
      throw new Error(
        caught.message.includes("PDF")
          ? caught.message
          : `Could not read the PDF. ${caught.message}`,
      );
    }
    throw caught instanceof Error
      ? caught
      : new Error("Could not read the PDF.");
  } finally {
    // Drop the parsed document and worker copy of large PDFs.
    if (loadingTask) void loadingTask.destroy().catch(() => undefined);
  }
}

export { MAX_PAGES as MAX_EBOOK_UPLOAD_PAGES };

export const COVER_WRAP_PDF_HELP =
  "Upload one PDF. Page 1 is the wrap cover: the left side becomes the back cover, and the right side becomes the front cover. Remaining pages become the interior.";

export const COVER_WRAP_PDF_NOT_LANDSCAPE_MESSAGE =
  "The first page or image must be a landscape wrap cover. The left side is the back cover, and the right side is the front cover.";

export const PDF_NEEDS_INTERIOR_PAGES_MESSAGE =
  "Upload a PDF with at least two pages, or at least two images. The first is the wrap cover; the rest are interiors.";

async function cropBitmapToJpegFile(
  bitmap: ImageBitmap,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  fileName: string,
): Promise<File> {
  const canvas = window.document.createElement("canvas");
  canvas.width = Math.max(1, Math.floor(sw));
  canvas.height = Math.max(1, Math.floor(sh));
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Canvas is not available to split the cover PDF.");
  }
  context.drawImage(bitmap, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
  try {
    return await canvasToJpegFile(canvas, fileName);
  } finally {
    releaseCanvas(canvas);
  }
}

/**
 * Split a landscape wrap raster: LEFT = back cover, RIGHT = front cover.
 */
export async function splitWrapCoverImageFile(file: File): Promise<{
  front: File;
  back: File;
}> {
  const bitmap = await createImageBitmap(file);
  try {
    const leftWidth = Math.max(1, Math.floor(bitmap.width / 2));
    const rightWidth = Math.max(1, bitmap.width - leftWidth);
    const [back, front] = await Promise.all([
      cropBitmapToJpegFile(bitmap, 0, 0, leftWidth, bitmap.height, "back-cover.jpg"),
      cropBitmapToJpegFile(
        bitmap,
        leftWidth,
        0,
        rightWidth,
        bitmap.height,
        "front-cover.jpg",
      ),
    ]);
    return { front, back };
  } finally {
    bitmap.close();
  }
}

/**
 * Rasterize PDF page 1 and split it as a wrap cover (left = back, right = front).
 */
export async function splitWrapCoverPdfFile(
  file: File,
  options?: { onProgress?: (done: number, total: number) => void },
): Promise<{ front: File; back: File }> {
  const pages = await convertPdfFileToImageFiles(file, {
    maxPages: 1,
    onProgress: options?.onProgress,
  });
  const page = pages[0];
  if (!page) {
    throw new Error("Could not read the cover PDF.");
  }
  return splitWrapCoverImageFile(page);
}

/**
 * One PDF upload: page 1 is the wrap cover (left = back, right = front);
 * remaining pages are interiors.
 */
export async function convertPdfToWrapCoverAndInteriors(
  file: File,
  options?: {
    maxInteriorPages?: number;
    onProgress?: (done: number, total: number) => void;
    systemBuild?: boolean;
    onPageCount?: (sourcePages: number, readPages: number) => void;
  },
): Promise<{ front: File; back: File; interiors: File[] }> {
  const maxInteriorPages = options?.maxInteriorPages ?? MAX_PAGES - 1;
  const pages = await convertPdfFileToImageFiles(file, {
    maxPages: Math.max(2, 1 + maxInteriorPages),
    onProgress: options?.onProgress,
    systemBuild: options?.systemBuild,
    onPageCount: options?.onPageCount,
  });
  const coverPage = pages[0];
  if (!coverPage) {
    throw new Error("Could not read the PDF.");
  }
  const { front, back } = await splitWrapCoverImageFile(coverPage);
  const interiors = pages.slice(1);
  if (interiors.length === 0) {
    throw new Error(PDF_NEEDS_INTERIOR_PAGES_MESSAGE);
  }
  return { front, back, interiors };
}

function sortBookImageFiles(files: File[]): File[] {
  return [...files].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" }),
  );
}

/**
 * One PDF, or a set of images: the first page/file is the wrap cover
 * (left = back, right = front); remaining pages/files are interiors.
 */
export async function assignBookAssetsFromUploads(
  files: File[],
  options?: {
    maxInteriorPages?: number;
    onProgress?: (done: number, total: number) => void;
    systemBuild?: boolean;
    onPageCount?: (sourcePages: number, readPages: number) => void;
  },
): Promise<{
  front: File;
  back: File;
  interiors: File[];
  source: "pdf" | "images";
}> {
  const incoming = files.filter(Boolean);
  if (incoming.length === 0) {
    throw new Error(PDF_NEEDS_INTERIOR_PAGES_MESSAGE);
  }

  const kinds = incoming.map((file) => ({ file, kind: classifyUploadFile(file) }));
  if (kinds.some((item) => item.kind === "other")) {
    throw new Error(EBOOK_UPLOAD_UNSUPPORTED_MESSAGE);
  }

  const pdfs = kinds.filter((item) => item.kind === "pdf").map((item) => item.file);
  const images = kinds.filter((item) => item.kind === "image").map((item) => item.file);

  if (pdfs.length > 0 && images.length > 0) {
    throw new Error("Upload either one PDF or a set of images, not both.");
  }
  if (pdfs.length > 1) {
    throw new Error("Upload one PDF, or upload images instead.");
  }

  if (pdfs.length === 1) {
    const converted = await convertPdfToWrapCoverAndInteriors(pdfs[0]!, options);
    return { ...converted, source: "pdf" };
  }

  const ordered = sortBookImageFiles(images);
  options?.onPageCount?.(
    ordered.length,
    Math.min(ordered.length, 1 + (options?.maxInteriorPages ?? MAX_PAGES - 1)),
  );
  const coverFile = ordered[0];
  const interiors = ordered.slice(1, 1 + (options?.maxInteriorPages ?? MAX_PAGES - 1));
  if (!coverFile || interiors.length === 0) {
    throw new Error(PDF_NEEDS_INTERIOR_PAGES_MESSAGE);
  }
  options?.onProgress?.(1, interiors.length + 1);
  const { front, back } = await splitWrapCoverImageFile(coverFile);
  options?.onProgress?.(interiors.length + 1, interiors.length + 1);
  return { front, back, interiors, source: "images" };
}
