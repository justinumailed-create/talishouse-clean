/**
 * Auto TEB FAST Code reservation.
 *
 * After a visitor sees how an Auto TEB is made, they can assign or open a
 * FAST Code without Mapsite setup and without payment. The reserved code
 * lives in the existing fast_codes table (type auto_teb, no Mapsite).
 * The finished Listings eBook then stands on that code's bookshelf.
 */

import { LISTINGS_EBOOK_SLUG, MARKETING_LISTINGS } from "@/lib/talispros/marketing-ebooks";
import { AUTO_TEB_SAMPLE_SLUG } from "@/lib/talisbooks/system-ebook-previews";
import { connectedBookshelfPath } from "@/lib/talisbooks/bookshelf/lock";
import type { TalisBooksLibraryBook } from "@/lib/talisbooks/library/types";

/** Stored on fast_codes.type. No Mapsite is created for this reservation. */
export const AUTO_TEB_FAST_CODE_TYPE = "auto_teb";

/** Public step after "See how an Auto TEB is made". */
export const AUTO_TEB_ASSIGN_FAST_CODE_PATH = "/mapsites/auto-teb/fast-code";

/** Same-browser reminder of the reserved FAST Code. The code itself is the cross-browser key. */
export const AUTO_TEB_FAST_CODE_STORAGE_KEY = "talis-auto-teb-fast-code";

export function isAutoTebReservedFastCodeType(value: unknown): boolean {
  return String(value ?? "")
    .trim()
    .toLowerCase() === AUTO_TEB_FAST_CODE_TYPE;
}

export function autoTebBookshelfPath(fastCode: string): string {
  return connectedBookshelfPath(fastCode);
}

export function readAutoTebStoredFastCode(raw: string | null): string | null {
  const code = String(raw ?? "")
    .trim()
    .toLowerCase();
  return /^[a-z]{2,3}\d{2}$/.test(code) ? code : null;
}

/**
 * Finished Auto TEB demonstration book for a reserved FAST Code shelf.
 * The sample is a code book, so this entry needs no database row and no build.
 */
export function autoTebSampleLibraryBook(fastCode: string): TalisBooksLibraryBook {
  const code = fastCode.trim().toLowerCase();
  return {
    id: "sample-auto-teb",
    slug: LISTINGS_EBOOK_SLUG || AUTO_TEB_SAMPLE_SLUG,
    title: "Sample Brokerage",
    subtitle: "Listings eBook",
    coverImageUrl: MARKETING_LISTINGS.cover,
    coverTemplateId: null,
    coverGradient: "linear-gradient(145deg, #1c1917 0%, #44403c 55%, #a8a29e 100%)",
    publishStatus: "published",
    publishedAt: "2026-12-13T12:00:00.000Z",
    views: 0,
    clicks: 0,
    pageCount: 22,
    accountId: null,
    accountType: "root",
    mapsiteId: null,
    fastCode: code,
    parentBookId: null,
    isPinned: true,
  };
}
