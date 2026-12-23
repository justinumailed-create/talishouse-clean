import { excludeIsolatedBookshelfBooks } from "@/lib/talisbooks/isolated-bookshelf";
import { getSupabaseAdmin, isSupabaseAdminConfigured } from "@/lib/supabaseAdmin";
import type { Database } from "@/lib/database.types";
import { isIssuedFastCode } from "@/lib/talispros/fast-code-shape";
import { TALISBOOKS_COVER_TEMPLATES } from "../covers/catalog";
import type { TalisBooksCoverTemplateId } from "../covers/constants";
import { TALISBOOKS_LIBRARY_PAGE_SIZE, TALISBOOKS_LIBRARY_SPINE_PALETTES } from "./constants";
import { createDemoBookshelf } from "./demo-shelf";
import {
  filterCreatedFastLinkedBooks,
  filterDemonstrationCatalogBooks,
} from "./demonstration-catalog";
import { applyPublicLibraryPins } from "./public-library-pins";
import { applyBookshelfOrder } from "@/lib/talispros/mapsite-owner-customizations";
import { withFirstPageCovers } from "./first-page-cover";
import { filterBooksForFastCodeShelf, queryLibraryBooks } from "./query";
import type {
  TalisBooksBookshelf,
  TalisBooksLibraryBook,
  TalisBooksLibraryQuery,
  TalisBooksLibraryResult,
} from "./types";
import type { TalisBooksAccountType, TalisBooksPublishStatus } from "../types";

export type TalisBooksBookshelfOptions = {
  accountId?: string | null;
  accountType?: "root" | "derivative";
  accountName?: string;
  fastCode?: string | null;
  /**
   * When set, never inject the hardcoded preview shelf or pinned sample.
   * Used by the admin / signed-in library so real Mapsites see created books.
   */
  excludeDemonstrationCatalog?: boolean;
};

type BookRow = Database["public"]["Tables"]["talisbooks_books"]["Row"];
type ImageRow = Database["public"]["Tables"]["talisbooks_images"]["Row"];
type AnalyticsRow = Database["public"]["Tables"]["talisbooks_book_analytics"]["Row"];

function asTemplateId(value: unknown): TalisBooksCoverTemplateId | null {
  if (
    value === "aurora-frame" ||
    value === "horizon-caption" ||
    value === "masthead-rise" ||
    value === "cascade-editorial" ||
    value === "vista-overlay"
  ) {
    return value;
  }
  return null;
}

function coverGradientFor(templateId: TalisBooksCoverTemplateId | null, index: number): string {
  if (templateId && TALISBOOKS_COVER_TEMPLATES[templateId]) {
    return TALISBOOKS_COVER_TEMPLATES[templateId].previewGradient;
  }
  return TALISBOOKS_LIBRARY_SPINE_PALETTES[index % TALISBOOKS_LIBRARY_SPINE_PALETTES.length]!;
}

function metadataCoverUrl(row: BookRow): string | null {
  const metadata = (row.metadata as Record<string, unknown>) ?? {};
  return typeof metadata.coverImageUrl === "string" && metadata.coverImageUrl.trim()
    ? metadata.coverImageUrl.trim()
    : null;
}

function toLibraryBook(
  row: BookRow,
  index: number,
  coverUrl: string | null,
  views: number,
  clicks: number,
): TalisBooksLibraryBook {
  const metadata = (row.metadata as Record<string, unknown>) ?? {};
  const coverTemplateId = asTemplateId(metadata.coverTemplateId);
  const isPinned = Boolean(row.is_pinned);

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    subtitle: row.subtitle,
    coverImageUrl: coverUrl || metadataCoverUrl(row),
    coverTemplateId,
    coverGradient: coverGradientFor(coverTemplateId, index),
    publishStatus: row.publish_status as TalisBooksPublishStatus,
    publishedAt: row.published_at,
    createdAt: row.created_at,
    views,
    clicks,
    pageCount: row.page_count,
    accountId: row.account_id,
    accountType: (row.account_type as TalisBooksAccountType) ?? "root",
    mapsiteId: row.mapsite_id ?? null,
    fastCode: row.fast_code ?? null,
    parentBookId: row.parent_book_id ?? null,
    isPinned,
    metadata: (row.metadata as Record<string, unknown>) ?? {},
  };
}

function shouldExcludeDemonstrationCatalog(
  options?: Pick<TalisBooksBookshelfOptions, "fastCode" | "excludeDemonstrationCatalog">,
): boolean {
  if (options?.excludeDemonstrationCatalog) return true;
  const code = options?.fastCode?.trim().toLowerCase() || "";
  return Boolean(code && isIssuedFastCode(code));
}

function applyBookshelfCatalogPolicy(
  books: TalisBooksLibraryBook[],
  options?: Pick<TalisBooksBookshelfOptions, "fastCode" | "excludeDemonstrationCatalog">,
  mapsiteId?: string | null,
): TalisBooksLibraryBook[] {
  let next = books;
  const fastCode = options?.fastCode?.trim() || "";
  if (fastCode) {
    next = filterBooksForFastCodeShelf(next, fastCode, mapsiteId);
  }
  if (shouldExcludeDemonstrationCatalog(options)) {
    next = fastCode
      ? filterDemonstrationCatalogBooks(next)
      : applyPublicLibraryPins(filterCreatedFastLinkedBooks(next));
  }
  return next;
}

/**
 * FAST-Code shelf finishing: first-page cover thumbnails, then the owner
 * Bookshelf Editor order (mapsite_owner_customizations).
 */
async function applyOwnerShelfOrder(
  fastCode: string,
  incoming: TalisBooksLibraryBook[],
): Promise<{ books: TalisBooksLibraryBook[]; ownerOrdered: boolean }> {
  // FAST shelves show each book's first-page image as its cover thumbnail.
  const books = await withFirstPageCovers(incoming);
  if (books.length < 2) return { books, ownerOrdered: false };
  const { loadBookshelfOrderForFastCode } = await import(
    "@/lib/talispros/mapsite-owner-customizations-service"
  );
  const order = await loadBookshelfOrderForFastCode(fastCode);
  if (order.length === 0) return { books, ownerOrdered: false };
  return { books: applyBookshelfOrder(books, order), ownerOrdered: true };
}

async function withAutoTebSampleIfNeeded(
  fastCode: string,
  books: TalisBooksLibraryBook[],
): Promise<TalisBooksLibraryBook[]> {
  if (books.length > 0) return books;
  const { canOpenAutoTebBookshelfWithoutMapsite } = await import(
    "@/lib/talispros/auto-teb-fast-code-server"
  );
  if (!(await canOpenAutoTebBookshelfWithoutMapsite(fastCode))) return books;
  const { autoTebSampleLibraryBook } = await import("@/lib/talispros/auto-teb-fast-code");
  return [autoTebSampleLibraryBook(fastCode)];
}

function emptyPersonalBookshelf(
  options: TalisBooksBookshelfOptions,
  accountType: "root" | "derivative",
): TalisBooksBookshelf {
  return {
    accountId: options.accountId ?? null,
    accountType,
    accountName: options.accountName ?? "Bookshelf",
    fastCode: options.fastCode?.trim().toLowerCase() || null,
    books: [],
  };
}

function buildStats(books: TalisBooksLibraryBook[]) {
  return {
    total: books.length,
    published: books.filter((book) => book.publishStatus === "published").length,
    draft: books.filter((book) => book.publishStatus === "draft").length,
    views: books.reduce((sum, book) => sum + book.views, 0),
    clicks: books.reduce((sum, book) => sum + book.clicks, 0),
  };
}

async function loadAnalyticsCounts(
  bookIds: string[],
): Promise<Map<string, { views: number; clicks: number }>> {
  const counts = new Map<string, { views: number; clicks: number }>();
  if (bookIds.length === 0) {
    return counts;
  }

  for (const id of bookIds) {
    counts.set(id, { views: 0, clicks: 0 });
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("talisbooks_book_analytics")
    .select("book_id, event_type")
    .in("book_id", bookIds);

  if (error || !data) {
    return counts;
  }

  for (const row of data as Pick<AnalyticsRow, "book_id" | "event_type">[]) {
    const entry = counts.get(row.book_id) ?? { views: 0, clicks: 0 };
    if (row.event_type === "view" || row.event_type === "page_view") {
      entry.views += 1;
    } else {
      // page_turn, share, qr_scan, export, audio_play → engagement clicks
      entry.clicks += 1;
    }
    counts.set(row.book_id, entry);
  }

  return counts;
}

async function rowsToLibraryBooks(rows: BookRow[]): Promise<TalisBooksLibraryBook[]> {
  if (rows.length === 0) return [];

  const supabase = getSupabaseAdmin();
  const coverIds = rows
    .map((row) => row.cover_image_id)
    .filter((id): id is string => typeof id === "string" && id.length > 0);

  const coverMap = new Map<string, string>();
  if (coverIds.length > 0) {
    const { data: images } = await supabase
      .from("talisbooks_images")
      .select("id, url")
      .in("id", coverIds);
    for (const image of (images ?? []) as Pick<ImageRow, "id" | "url">[]) {
      coverMap.set(image.id, image.url);
    }
  }

  const analytics = await loadAnalyticsCounts(rows.map((row) => row.id));
  return rows.map((row, index) => {
    const metrics = analytics.get(row.id) ?? { views: 0, clicks: 0 };
    return toLibraryBook(
      row,
      index,
      row.cover_image_id ? coverMap.get(row.cover_image_id) ?? null : null,
      metrics.views,
      metrics.clicks,
    );
  });
}

async function loadCreatedLibraryBooks(): Promise<TalisBooksLibraryBook[]> {
  if (!isSupabaseAdminConfigured()) return [];

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("talisbooks_books")
    .select("*")
    .order("updated_at", { ascending: false });

  if (error) {
    console.error("[talisbooks] loadCreatedLibraryBooks error:", error.message);
    return [];
  }

  return rowsToLibraryBooks((data ?? []) as BookRow[]);
}

/**
 * Personal bookshelf for a Root or Derivative account.
 * When `fastCode` is set (Mapsite TEB™), returns only that code's ebooks — not the demo library.
 * When `excludeDemonstrationCatalog` is set without a FAST code, returns every
 * created FAST-linked book (drafts included; no pinned sample, demo-* rows, or
 * hardcoded preview fillers). Left featured pins come from PUBLIC_LIBRARY_PINNED_BOOKS.
 */
export async function getTalisBooksBookshelf(
  options?: TalisBooksBookshelfOptions,
): Promise<TalisBooksBookshelf> {
  const accountType = options?.accountType ?? "root";
  const accountId = options?.accountId ?? null;
  const fastCode = options?.fastCode?.trim().toLowerCase() || null;
  const catalogOptions = {
    fastCode,
    excludeDemonstrationCatalog: options?.excludeDemonstrationCatalog,
  };

  if (fastCode) {
    const { getMapSiteEbookContext } = await import("../mapsite-ebook-service");
    const { getTalisBooksEntitlementSnapshot } = await import("../entitlements");
    const [context, entitlements] = await Promise.all([
      getMapSiteEbookContext(fastCode),
      getTalisBooksEntitlementSnapshot(fastCode),
    ]);
    if (!context) {
      const { buildClaimedMapSitePath } = await import("@/lib/talispros/mapsite-state");
      const books = await withAutoTebSampleIfNeeded(fastCode, []);
      return {
        accountId: null,
        accountType,
        accountName: `${fastCode.toUpperCase()} TEB™`,
        fastCode,
        mapsiteId: null,
        scopedToFastCode: true,
        paymentReceived: false,
        registrationHref: buildClaimedMapSitePath({
          fastCode,
          audience: "listings",
        }),
        entitlements,
        primaryEbook: null,
        books,
      };
    }
    const ordered = await applyOwnerShelfOrder(
      fastCode,
      await withAutoTebSampleIfNeeded(
        fastCode,
        applyBookshelfCatalogPolicy(context.books, catalogOptions, context.mapsiteId),
      ),
    );
    return {
      accountId: null,
      accountType: context.accountType,
      accountName: `${fastCode.toUpperCase()} TEB™ shelf`,
      fastCode: context.fastCode,
      mapsiteId: context.mapsiteId,
      scopedToFastCode: true,
      paymentReceived: context.paymentReceived,
      registrationHref: context.registrationHref,
      entitlements,
      primaryEbook: context.primaryEbook,
      ownerOrdered: ordered.ownerOrdered,
      books: ordered.books,
    };
  }

  if (!accountId) {
    if (shouldExcludeDemonstrationCatalog(catalogOptions)) {
      const books = applyBookshelfCatalogPolicy(
        await loadCreatedLibraryBooks(),
        catalogOptions,
      );
      return {
        accountId: null,
        accountType,
        accountName: options?.accountName ?? "Bookshelf",
        fastCode: null,
        createdCatalog: true,
        books,
      };
    }
    return createDemoBookshelf(accountType);
  }

  if (!isSupabaseAdminConfigured()) {
    return shouldExcludeDemonstrationCatalog(catalogOptions)
      ? emptyPersonalBookshelf({ ...options, accountId, fastCode }, accountType)
      : createDemoBookshelf(accountType);
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("talisbooks_books")
    .select("*")
    .eq("account_id", accountId)
    .order("updated_at", { ascending: false });

  if (error) {
    console.error("[talisbooks] getTalisBooksBookshelf error:", error.message);
    return shouldExcludeDemonstrationCatalog(catalogOptions)
      ? emptyPersonalBookshelf({ ...options, accountId, fastCode }, accountType)
      : createDemoBookshelf(accountType);
  }

  const rows = (data ?? []) as BookRow[];
  if (rows.length === 0) {
    if (shouldExcludeDemonstrationCatalog(catalogOptions)) {
      return emptyPersonalBookshelf({ ...options, accountId, fastCode }, accountType);
    }
    const demo = createDemoBookshelf(accountType);
    return {
      ...demo,
      accountId,
      accountName: options?.accountName ?? demo.accountName,
      fastCode: options?.fastCode ?? demo.fastCode,
    };
  }

  const books = applyBookshelfCatalogPolicy(await rowsToLibraryBooks(rows), catalogOptions);

  return {
    accountId,
    accountType,
    accountName: options?.accountName ?? "Bookshelf",
    fastCode: options?.fastCode ?? rows[0]?.fast_code ?? null,
    books,
  };
}

export async function getTalisBooksLibrary(
  options?: TalisBooksBookshelfOptions,
  query: TalisBooksLibraryQuery = {},
): Promise<TalisBooksLibraryResult> {
  const bookshelf = await getTalisBooksBookshelf(options);
  const paged = queryLibraryBooks(bookshelf.books, {
    ...query,
    pageSize: query.pageSize ?? TALISBOOKS_LIBRARY_PAGE_SIZE,
  });

  return {
    bookshelf,
    books: paged.books,
    total: paged.total,
    page: paged.page,
    pageSize: paged.pageSize,
    pageCount: paged.pageCount,
    stats: buildStats(bookshelf.books),
  };
}

/**
 * Public product bookshelf at /talisbooks.
 * Shows published + public books with the pinned book first.
 * Always includes the built-in pinned sample when no DB pin is present.
 * When `fastCode` is set (Mapsite Open bookshelf), only that code's books appear —
 * the global sample pin is omitted.
 */
export async function getPublicTalisBooksBookshelf(options?: {
  fastCode?: string | null;
}): Promise<TalisBooksBookshelf> {
  const fastCode = options?.fastCode?.trim().toLowerCase() || null;

  if (fastCode) {
    const { getMapSiteEbookContext } = await import("../mapsite-ebook-service");
    const context = await getMapSiteEbookContext(fastCode);
    const ordered = await applyOwnerShelfOrder(
      fastCode,
      applyBookshelfCatalogPolicy(
        context?.books ?? [],
        { fastCode, excludeDemonstrationCatalog: isIssuedFastCode(fastCode) },
        context?.mapsiteId ?? null,
      ),
    );
    const books = await withAutoTebSampleIfNeeded(fastCode, ordered.books);

    return {
      accountId: null,
      accountType: context?.accountType ?? "root",
      accountName: "TalisBooks™",
      fastCode: context?.fastCode ?? fastCode,
      mapsiteId: context?.mapsiteId ?? null,
      publicCatalog: true,
      scopedToFastCode: true,
      registrationHref: context?.registrationHref ?? null,
      ownerOrdered: ordered.ownerOrdered,
      books,
    };
  }

  const { pinnedTalisBookLibraryEntry } = await import("./pinned-catalog");
  const pinnedFallback = pinnedTalisBookLibraryEntry();

  if (!isSupabaseAdminConfigured()) {
    return {
      accountId: null,
      accountType: "root",
      accountName: "TalisBooks™",
      fastCode: null,
      publicCatalog: true,
      books: [pinnedFallback],
    };
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("talisbooks_books")
    .select("*")
    .eq("is_public", true)
    .eq("publish_status", "published")
    .order("published_at", { ascending: false });

  if (error) {
    console.error("[talisbooks] getPublicTalisBooksBookshelf error:", error.message);
    return {
      accountId: null,
      accountType: "root",
      accountName: "TalisBooks™",
      fastCode: null,
      publicCatalog: true,
      books: [pinnedFallback],
    };
  }

  const rows = (data ?? []) as BookRow[];
  const coverIds = rows
    .map((row) => row.cover_image_id)
    .filter((id): id is string => typeof id === "string" && id.length > 0);

  const coverMap = new Map<string, string>();
  if (coverIds.length > 0) {
    const { data: images } = await supabase
      .from("talisbooks_images")
      .select("id, url")
      .in("id", coverIds);
    for (const image of (images ?? []) as Pick<ImageRow, "id" | "url">[]) {
      coverMap.set(image.id, image.url);
    }
  }

  const analytics = await loadAnalyticsCounts(rows.map((row) => row.id));
  const books = rows.map((row, index) => {
    const metrics = analytics.get(row.id) ?? { views: 0, clicks: 0 };
    return toLibraryBook(
      row,
      index,
      row.cover_image_id ? coverMap.get(row.cover_image_id) ?? null : null,
      metrics.views,
      metrics.clicks,
    );
  });

  books.sort((a, b) => {
    if (Boolean(a.isPinned) !== Boolean(b.isPinned)) {
      return a.isPinned ? -1 : 1;
    }
    const aTime = a.publishedAt ? Date.parse(a.publishedAt) : 0;
    const bTime = b.publishedAt ? Date.parse(b.publishedAt) : 0;
    return bTime - aTime;
  });

  const hasPinned = books.some((book) => book.isPinned);
  if (!hasPinned) {
    books.unshift(pinnedFallback);
  }

  return {
    accountId: null,
    accountType: "root",
    accountName: "TalisBooks™",
    fastCode: null,
    publicCatalog: true,
    books: excludeIsolatedBookshelfBooks(books),
  };
}
