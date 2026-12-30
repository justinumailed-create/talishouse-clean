import { getSupabaseAdmin, isSupabaseAdminConfigured } from "@/lib/supabaseAdmin";
import { TALISBOOKS_ROUTES } from "@/lib/talisbooks/routes";
import { resolveViewerBookBySlug } from "@/lib/talisbooks/viewer/load-book";
import { hasCompletedMapSiteActivationPayment } from "@/lib/talispros/mapsite-payment";
import {
  buildClaimedMapSitePath,
  mapsiteAccountTypeSegment,
} from "@/lib/talispros/mapsite-state";
import {
  DEMO_PINNED_EBOOK_HREF,
  isDemoMapSiteCode,
} from "@/lib/talispros/demo-mapsite";
import {
  PINNED_TALISBOOK_SLUG,
  pinnedTalisBookLibraryEntry,
} from "@/lib/talisbooks/library/pinned-catalog";
import { listingImageUrlsFromEbookPages } from "@/lib/talispros/mapsite-listing-media";
import { parseMapsiteFlagIdentity } from "@/lib/talispros/flag-identity";
import {
  mergeRm22Hydration,
  parseRm22SlotHydration,
  rm22HydrationFromPageContents,
  type Rm22SlotHydration,
} from "@/lib/talisbooks/rm22-template";
import type { TalisBooksLibraryBook } from "./library/types";
import { TALISBOOKS_COVER_TEMPLATES } from "./covers/catalog";
import type { TalisBooksCoverTemplateId } from "./covers/constants";
import { TALISBOOKS_LIBRARY_SPINE_PALETTES } from "./library/constants";
import type { TalisBooksAccountType, TalisBooksPublishStatus } from "./types";
import { createGlasshouseBrochureDbRows } from "./permanent-pages";
import {
  assertTalisBooksFeature,
  getTalisBooksEntitlementSnapshot,
} from "./entitlements";

function slugify(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

function coverGradient(index: number): string {
  const templateId = (Object.keys(TALISBOOKS_COVER_TEMPLATES)[
    index % Object.keys(TALISBOOKS_COVER_TEMPLATES).length
  ] ?? "aurora-frame") as TalisBooksCoverTemplateId;
  return (
    TALISBOOKS_COVER_TEMPLATES[templateId]?.previewGradient ??
    TALISBOOKS_LIBRARY_SPINE_PALETTES[index % TALISBOOKS_LIBRARY_SPINE_PALETTES.length]!
  );
}

function toLibraryBook(
  row: {
    id: string;
    slug: string;
    title: string;
    subtitle: string;
    publish_status: string;
    published_at: string | null;
    page_count: number;
    account_id: string | null;
    account_type: string;
    mapsite_id: string | null;
    fast_code: string | null;
    parent_book_id: string | null;
    metadata: Record<string, unknown> | null;
  },
  index: number
): TalisBooksLibraryBook {
  const metadata = row.metadata ?? {};
  const coverTemplateId =
    metadata.coverTemplateId === "aurora-frame" ||
    metadata.coverTemplateId === "horizon-caption" ||
    metadata.coverTemplateId === "masthead-rise" ||
    metadata.coverTemplateId === "cascade-editorial" ||
    metadata.coverTemplateId === "vista-overlay"
      ? (metadata.coverTemplateId as TalisBooksCoverTemplateId)
      : null;

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    subtitle: row.subtitle,
    coverImageUrl:
      typeof metadata.coverImageUrl === "string" ? metadata.coverImageUrl : null,
    coverTemplateId,
    coverGradient: coverGradient(index),
    publishStatus: row.publish_status as TalisBooksPublishStatus,
    publishedAt: row.published_at,
    views: 0,
    clicks: 0,
    pageCount: row.page_count,
    accountId: row.account_id,
    accountType: (row.account_type as TalisBooksAccountType) ?? "root",
    mapsiteId: row.mapsite_id,
    fastCode: row.fast_code,
    parentBookId: row.parent_book_id,
    metadata,
  };
}

export type MapSiteEbookDraft = {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  coverImageUrl: string | null;
  backCoverImageUrl?: string | null;
  listingImageUrls?: string[];
  flagIdentity?: "address" | "name";
  flagName?: string | null;
  isRm22Template?: boolean;
  rm22Hydration?: Rm22SlotHydration | null;
};

export type MapSiteEbookContext = {
  fastCode: string;
  mapsiteId: string | null;
  accountType: Extract<TalisBooksAccountType, "root" | "derivative">;
  audience: string;
  paymentReceived: boolean;
  registrationHref: string;
  books: TalisBooksLibraryBook[];
  primaryEbook: MapSiteEbookDraft | null;
};

function listingImageUrlsFromMetadata(
  metadata: Record<string, unknown> | null,
): string[] {
  const raw = metadata?.galleryImageUrls;
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const urls: string[] = [];
  for (const value of raw) {
    if (typeof value !== "string") continue;
    const url = value.trim();
    if (!url || seen.has(url)) continue;
    seen.add(url);
    urls.push(url);
  }
  return urls;
}

export function ebookSlugFromTebUrl(tebUrl: string | null | undefined): string | null {
  const value = tebUrl?.trim() || "";
  if (!value) return null;
  try {
    const path = value.startsWith("http://") || value.startsWith("https://")
      ? new URL(value).pathname
      : value.split("?")[0] || "";
    const prefix = `${TALISBOOKS_ROUTES.VIEWER}/`;
    const index = path.toLowerCase().indexOf(prefix);
    if (index < 0) return null;
    const slug = decodeURIComponent(path.slice(index + prefix.length).split("/")[0] || "").trim();
    return slug || null;
  } catch {
    return null;
  }
}

function pageRecordFromContent(content: unknown): Record<string, unknown> | null {
  if (typeof content === "string") {
    try {
      const parsed = JSON.parse(content) as unknown;
      if (parsed && typeof parsed === "object") {
        return parsed as Record<string, unknown>;
      }
    } catch {
      return null;
    }
  }
  if (content && typeof content === "object") {
    return content as Record<string, unknown>;
  }
  return null;
}

function asOptionalString(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

export type EbookPageMedia = {
  pageNumber: number;
  slug: string | null;
  title: string | null;
  subtitle: string | null;
  body: string | null;
  pageRole: string | null;
  layout: string | null;
  systemKey: string | null;
  spreadImageUrl: string | null;
  heroImageUrl: string | null;
};

export function ebookPageMediaFromRow(page: {
  page_number?: number | null;
  slug?: string | null;
  title?: string | null;
  content?: unknown;
}): EbookPageMedia {
  const record = pageRecordFromContent(page.content) ?? {};
  return {
    pageNumber: typeof page.page_number === "number" ? page.page_number : 0,
    slug: asOptionalString(page.slug),
    title: asOptionalString(record.title) || asOptionalString(page.title),
    subtitle: asOptionalString(record.subtitle),
    body: asOptionalString(record.body),
    pageRole: asOptionalString(record.pageRole),
    layout: asOptionalString(record.layout),
    systemKey: asOptionalString(record.systemKey),
    spreadImageUrl: asOptionalString(record.spreadImageUrl),
    heroImageUrl: asOptionalString(record.heroImageUrl),
  };
}

export async function loadEbookPageMedia(bookId: string): Promise<EbookPageMedia[]> {
  if (!bookId || !isSupabaseAdminConfigured()) return [];
  const { visitorMayReadBookPagesById } = await import("@/lib/talisbooks/teb-nda-server");
  if (!(await visitorMayReadBookPagesById(bookId))) return [];
  const supabase = getSupabaseAdmin();
  const { data: pages } = await supabase
    .from("talisbooks_book_pages")
    .select("page_number, slug, title, content, is_visible")
    .eq("book_id", bookId)
    .order("page_number", { ascending: true });

  return (pages ?? [])
    .filter((page) => page.is_visible !== false)
    .map(ebookPageMediaFromRow);
}

async function loadListingImagesFromBookPages(
  bookId: string,
): Promise<string[]> {
  return listingImageUrlsFromEbookPages(await loadEbookPageMedia(bookId));
}

export async function resolveEbookListingImageUrls(options: {
  listingImageUrls?: string[] | null;
  bookSlug?: string | null;
  tebUrl?: string | null;
}): Promise<string[]> {
  const fromContext = listingImageUrlsFromEbookPages(
    (options.listingImageUrls ?? []).map((url) => ({ spreadImageUrl: url })),
  );
  if (fromContext.length > 0) return fromContext;

  const slug =
    options.bookSlug?.trim() || ebookSlugFromTebUrl(options.tebUrl) || "";
  if (!slug) return [];
  const { visitorMayOpenTebPages } = await import("@/lib/talisbooks/teb-nda-server");
  if (!(await visitorMayOpenTebPages({ slug }))) return [];

  // resolveViewerBookBySlug falls back to the pinned catalog when the slug is
  // the demonstration ebook (even without a DB row / without admin config).
  const viewer = await resolveViewerBookBySlug(slug);
  return listingImageUrlsFromEbookPages(viewer?.pages ?? []);
}

function toDraft(
  row: {
    id: string;
    slug: string;
    title: string;
    subtitle: string;
    description: string;
    metadata: Record<string, unknown> | null;
  } | null,
  listingImageUrls: string[] = [],
): MapSiteEbookDraft | null {
  if (!row) return null;
  const metadata = row.metadata ?? {};
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    subtitle: row.subtitle,
    description: row.description,
    coverImageUrl:
      typeof metadata.coverImageUrl === "string" ? metadata.coverImageUrl : null,
    backCoverImageUrl:
      typeof metadata.backCoverImageUrl === "string"
        ? metadata.backCoverImageUrl
        : null,
    listingImageUrls,
    flagIdentity: parseMapsiteFlagIdentity(
      typeof metadata.flagIdentity === "string" ? metadata.flagIdentity : null,
    ),
    flagName:
      typeof metadata.flagName === "string" && metadata.flagName.trim()
        ? metadata.flagName.trim()
        : null,
  };
}

/** Load TEB™ books for issued FAST Codes and demo-* Mapsites. Bare `demo` is not a shelf. */
export function canLoadMapSiteEbookContext(
  fastCode: string | null | undefined,
): boolean {
  const code = fastCode?.trim().toLowerCase() || "";
  return Boolean(code && code !== "demo");
}

export async function getMapSiteEbookContext(
  fastCodeRaw: string,
  options?: { bookSlug?: string | null; includeRm22Editor?: boolean },
): Promise<MapSiteEbookContext | null> {
  const fastCode = fastCodeRaw.trim().toLowerCase();
  if (!canLoadMapSiteEbookContext(fastCode)) return null;
  const isDemoCode = isDemoMapSiteCode(fastCode);
  if (!isSupabaseAdminConfigured()) {
    return {
      fastCode,
      mapsiteId: null,
      accountType: "root",
      audience: "listings",
      paymentReceived: false,
      registrationHref: buildClaimedMapSitePath({
        fastCode,
        audience: "listings",
      }),
      books: [],
      primaryEbook: null,
    };
  }

  const supabase = getSupabaseAdmin();

  const [{ data: codeRow }, { data: mapsiteByCode }, { data: books }] =
    await Promise.all([
      supabase
        .from("fast_codes")
        .select("code, mapsite_id, request_id, account_type")
        .ilike("code", fastCode)
        .maybeSingle(),
      supabase
        .from("mapsites")
        .select("id, fast_code, account_type, account_id, email, teb_url")
        .ilike("fast_code", fastCode)
        .maybeSingle(),
      supabase
        .from("talisbooks_books")
        .select("*")
        .ilike("fast_code", fastCode)
        .order("updated_at", { ascending: false }),
    ]);

  let mapsiteId = mapsiteByCode?.id ?? codeRow?.mapsite_id ?? null;
  let requestId = codeRow?.request_id ?? null;
  let audience = "listings";
  let accountType: Extract<TalisBooksAccountType, "root" | "derivative"> = "root";

  if (requestId) {
    const { data: request } = await supabase
      .from("build_requests")
      .select("linked_mapsite_id, market_type, requested_account_type, account_type")
      .eq("id", requestId)
      .maybeSingle();
    mapsiteId = mapsiteId ?? request?.linked_mapsite_id ?? null;
    audience = mapsiteAccountTypeSegment(
      request?.market_type || request?.requested_account_type || request?.account_type
    );
    const requested = (request?.requested_account_type || request?.account_type || "")
      .toLowerCase();
    if (requested === "derivative") accountType = "derivative";
  } else {
    audience = mapsiteAccountTypeSegment(
      mapsiteByCode?.account_type || codeRow?.account_type,
    );
    if (
      (mapsiteByCode?.account_type || codeRow?.account_type || "")
        .toLowerCase() === "derivative"
    ) {
      accountType = "derivative";
    }
  }

  if (!mapsiteId && mapsiteByCode?.id) mapsiteId = mapsiteByCode.id;

  let bookRows = books ?? [];
  if (bookRows.length === 0 && mapsiteId) {
    const { data: byMapsite } = await supabase
      .from("talisbooks_books")
      .select("*")
      .eq("mapsite_id", mapsiteId)
      .order("updated_at", { ascending: false });
    bookRows = byMapsite ?? [];
  }

  const wantedSlug = options?.bookSlug?.trim() || "";
  if (wantedSlug) {
    const already = bookRows.some((row) => row.slug === wantedSlug);
    if (!already) {
      const { data: bySlug } = await supabase
        .from("talisbooks_books")
        .select("*")
        .eq("slug", wantedSlug)
        .maybeSingle();
      if (bySlug) bookRows = [bySlug, ...bookRows];
    } else {
      bookRows = [
        ...bookRows.filter((row) => row.slug === wantedSlug),
        ...bookRows.filter((row) => row.slug !== wantedSlug),
      ];
    }
  }

  // Claimed demo → live: keep the demo/pinned ebook on the FAST shelf when DB books are empty.
  const tebUrl = (mapsiteByCode as { teb_url?: string | null } | null)?.teb_url?.trim() || "";
  const tebIsPinned =
    tebUrl === DEMO_PINNED_EBOOK_HREF ||
    tebUrl.endsWith(`/${PINNED_TALISBOOK_SLUG}`) ||
    ebookSlugFromTebUrl(tebUrl) === PINNED_TALISBOOK_SLUG;
  if (bookRows.length === 0 && (tebIsPinned || isDemoCode)) {
    // Synthetic shelf entry — same pinned sample that was the demo ebook.
    const pinned = pinnedTalisBookLibraryEntry();
    bookRows = [
      {
        id: pinned.id,
        slug: pinned.slug,
        title: pinned.title,
        subtitle: "Your Talisbook™ · from demonstration ebook",
        publish_status: pinned.publishStatus,
        published_at: pinned.publishedAt,
        page_count: pinned.pageCount,
        account_id: pinned.accountId,
        account_type: pinned.accountType,
        mapsite_id: mapsiteId,
        fast_code: fastCode,
        parent_book_id: pinned.parentBookId,
        metadata: {
          coverImageUrl: pinned.coverImageUrl,
          coverTemplateId: pinned.coverTemplateId,
          fromPinnedDemoEbook: true,
        },
        views: pinned.views,
        clicks: pinned.clicks,
        updated_at: new Date().toISOString(),
      } as unknown as (typeof bookRows)[number],
    ];
  }

  const paymentReceived = isDemoCode
    ? true
    : await hasCompletedMapSiteActivationPayment({
        email: mapsiteByCode?.email,
        mapsiteId,
        fastCode,
        requestId,
      });

  const primaryRow = bookRows[0]
    ? {
        ...bookRows[0],
        metadata: (bookRows[0].metadata as Record<string, unknown>) ?? {},
      }
    : null;

  let listingImageUrls = listingImageUrlsFromEbookPages(
    listingImageUrlsFromMetadata(primaryRow?.metadata ?? null).map((url) => ({
      spreadImageUrl: url,
    })),
  );
  const { bookRequiresNda } = await import("@/lib/talisbooks/teb-nda");
  const { bookRequiresAdmin } = await import("@/lib/talisbooks/teb-admin-gate");
  const { visitorMayOpenTebPages } = await import("@/lib/talisbooks/teb-nda-server");
  const primarySettings =
    primaryRow && "settings" in primaryRow ? primaryRow.settings : null;
  const primaryNeedsGate =
    bookRequiresAdmin(primarySettings) || bookRequiresNda(primarySettings);
  const primaryGated =
    Boolean(primaryRow?.slug) &&
    primaryNeedsGate &&
    !(await visitorMayOpenTebPages({
      slug: primaryRow!.slug,
      fastCode: primaryRow && "fast_code" in primaryRow ? String(primaryRow.fast_code || "") : fastCode,
      requireNda: bookRequiresNda(primarySettings),
      requireAdmin: bookRequiresAdmin(primarySettings),
    }));
  if (primaryGated) listingImageUrls = [];
  if (listingImageUrls.length === 0 && primaryRow?.slug) {
    listingImageUrls = await resolveEbookListingImageUrls({
      bookSlug: primaryRow.slug,
    });
  }
  if (listingImageUrls.length === 0 && primaryRow?.id) {
    listingImageUrls = await loadListingImagesFromBookPages(primaryRow.id);
  }

  const primaryEbook = toDraft(primaryRow, listingImageUrls);
  if (options?.includeRm22Editor && primaryEbook && primaryRow) {
    const metadata = primaryRow.metadata ?? {};
    const stored = parseRm22SlotHydration(metadata.rm22SlotHydration);
    const { data: templatePages } = await supabase
      .from("talisbooks_book_pages")
      .select("page_number, content")
      .eq("book_id", primaryEbook.id)
      .order("page_number", { ascending: true });
    const fromPages = rm22HydrationFromPageContents(templatePages ?? []);
    const merged = mergeRm22Hydration(stored, fromPages);
    if (merged) {
      merged.frontImageUrl =
        merged.frontImageUrl || primaryEbook.coverImageUrl;
      merged.backAgentImageUrl =
        merged.backAgentImageUrl || primaryEbook.backCoverImageUrl || null;
    }
    primaryEbook.rm22Hydration = merged;
    primaryEbook.isRm22Template =
      Boolean(metadata.rm22Template) || Boolean(fromPages);
  }

  return {
    fastCode,
    mapsiteId,
    accountType,
    audience,
    paymentReceived,
    registrationHref: buildClaimedMapSitePath({
      fastCode,
      audience,
      accountType,
    }),
    books: bookRows.map((row, index) =>
      toLibraryBook(
        {
          ...row,
          metadata: (row.metadata as Record<string, unknown>) ?? {},
        },
        index
      )
    ),
    primaryEbook,
  };
}

async function ensureStarterPages(input: {
  bookId: string;
  title: string;
  subtitle: string;
  description: string;
  coverImageUrl: string | null;
}): Promise<void> {
  const supabase = getSupabaseAdmin();
  const { count } = await supabase
    .from("talisbooks_book_pages")
    .select("id", { count: "exact", head: true })
    .eq("book_id", input.bookId);

  if ((count ?? 0) > 0) return;

  const now = new Date().toISOString();

  await supabase.from("talisbooks_book_pages").insert([
    {
      book_id: input.bookId,
      title: input.title,
      slug: "cover",
      page_number: 1,
      sort_order: 1,
      content: {
        pageRole: "cover",
        layout: "cover",
        title: input.title,
        subtitle: input.subtitle,
        heroImageUrl: input.coverImageUrl,
      },
      is_visible: true,
      created_at: now,
      updated_at: now,
    },
    {
      book_id: input.bookId,
      title: "About",
      slug: "about",
      page_number: 2,
      sort_order: 2,
      content: {
        pageRole: "property_content",
        layout: "caption",
        title: input.subtitle || input.title,
        body: input.description,
        heroImageUrl: input.coverImageUrl,
      },
      is_visible: true,
      created_at: now,
      updated_at: now,
    },
    {
      book_id: input.bookId,
      title: "Details",
      slug: "details",
      page_number: 3,
      sort_order: 3,
      content: {
        pageRole: "property_content",
        layout: "caption",
        title: "Property story",
        body: input.description,
      },
      is_visible: true,
      created_at: now,
      updated_at: now,
    },
    ...createGlasshouseBrochureDbRows({
      bookId: input.bookId,
      startPageNumber: 4,
      now,
    }).map((row) => ({
      ...row,
      book_id: input.bookId,
    })),
    {
      book_id: input.bookId,
      title: input.title,
      slug: "back-cover",
      page_number: 6,
      sort_order: 6,
      content: {
        pageRole: "cover",
        layout: "cover",
        title: input.title,
        subtitle: input.subtitle,
        body: `TEB™ ebook for FAST Code ${input.title}.`,
        heroImageUrl: input.coverImageUrl,
      },
      is_visible: true,
      created_at: now,
      updated_at: now,
    },
  ]);
}

export async function upsertMapSiteEbook(input: {
  fastCode: string;
  title: string;
  subtitle?: string;
  description?: string;
  coverImageUrl?: string | null;
  /**
   * Legacy client flag — payment capture logic is unchanged elsewhere.
   * Admin passes false to skip client entitlement soft-gates via asAdmin paths.
   * First draft create is allowed without payment; publishing stays activation-gated.
   */
  requirePayment?: boolean;
  /** Marketing / platform admin bypass for entitlement locks. */
  asAdmin?: boolean;
}): Promise<
  | { success: true; bookId: string; slug: string; registrationHref?: undefined }
  | { success: false; error: string; registrationHref?: string }
> {
  const fastCode = input.fastCode.trim().toLowerCase();
  const title = input.title.trim();
  if (!fastCode) return { success: false, error: "FAST Code is required." };
  if (fastCode === "demo" || isDemoMapSiteCode(fastCode)) {
    return {
      success: false,
      error: "Demonstration Mapsites cannot add more Talisbooks™ from this shelf.",
    };
  }
  if (!title) return { success: false, error: "Ebook title is required." };
  if (!isSupabaseAdminConfigured()) {
    return { success: false, error: "Database is not configured." };
  }

  const context = await getMapSiteEbookContext(fastCode);
  if (!context) return { success: false, error: "Mapsite FAST Code not found." };

  const entitlements = await getTalisBooksEntitlementSnapshot(fastCode);
  const existing = context.primaryEbook;
  const isCreate = !existing;

  if (!input.asAdmin && entitlements) {
    if (isCreate) {
      const createGate = assertTalisBooksFeature(
        entitlements,
        entitlements.bookCount === 0
          ? "create_first_draft"
          : "create_additional_book",
      );
      if (!createGate.ok) {
        return {
          success: false,
          error: createGate.error,
          registrationHref: createGate.registrationHref,
        };
      }
    }

    // Keep legacy payment CTA behavior for multi-book clients who still
    // expect checkout messaging — but never block the free first draft.
    if (
      input.requirePayment !== false &&
      !context.paymentReceived &&
      !isCreate &&
      entitlements.bookCount >= 1 &&
      !entitlements.activated
    ) {
      return {
        success: false,
        error: "Activate your account to manage additional Talisbooks™ features.",
        registrationHref: context.registrationHref,
      };
    }
  }

  const supabase = getSupabaseAdmin();
  const existingLibrary = context.books[0] ?? null;
  const baseSlug = slugify(`${fastCode}-${title}`) || `${fastCode}-teb`;
  const slug = existing?.slug || baseSlug;
  const now = new Date().toISOString();
  const subtitle =
    input.subtitle?.trim() || existing?.subtitle || `${fastCode.toUpperCase()} TEB™`;
  const description =
    input.description?.trim() ||
    existing?.description ||
    `Talisbooks™ ebook for Mapsite FAST Code ${fastCode.toUpperCase()}.`;
  const coverImageUrl =
    input.coverImageUrl !== undefined
      ? input.coverImageUrl?.trim() || null
      : existing?.coverImageUrl ?? null;

  const existingMetadata =
    (existing
      ? (
          await supabase
            .from("talisbooks_books")
            .select("metadata")
            .eq("id", existing.id)
            .maybeSingle()
        ).data?.metadata
      : null) ?? {};

  const allowPublish =
    input.asAdmin || Boolean(entitlements?.canPublish) || Boolean(entitlements?.activated);
  const allowGlobal =
    input.asAdmin || Boolean(entitlements?.canGlobalMarket);

  const payload = {
    slug,
    title,
    subtitle,
    description,
    publish_status: allowPublish ? "published" : "draft",
    published_at: allowPublish ? now : null,
    page_count: Math.max(existingLibrary?.pageCount ?? 4, 4),
    is_public: allowPublish && allowGlobal,
    mapsite_id: context.mapsiteId,
    fast_code: fastCode,
    account_type: context.accountType,
    metadata: {
      ...(typeof existingMetadata === "object" && existingMetadata
        ? (existingMetadata as Record<string, unknown>)
        : {}),
      coverImageUrl,
      source: "mapsite-teb",
      globallyPublished: allowPublish && allowGlobal,
      activationGated: !allowPublish,
    },
    updated_at: now,
  };

  if (existing) {
    const { data, error } = await supabase
      .from("talisbooks_books")
      .update(payload)
      .eq("id", existing.id)
      .select("id, slug")
      .maybeSingle();
    if (error || !data) {
      return { success: false, error: error?.message || "Failed to update ebook." };
    }
    await ensureStarterPages({
      bookId: data.id,
      title,
      subtitle,
      description,
      coverImageUrl,
    });
    return { success: true, bookId: data.id, slug: data.slug };
  }

  const { data, error } = await supabase
    .from("talisbooks_books")
    .insert({
      ...payload,
      created_at: now,
    })
    .select("id, slug")
    .maybeSingle();

  if (error || !data) {
    return { success: false, error: error?.message || "Failed to create ebook." };
  }

  await ensureStarterPages({
    bookId: data.id,
    title,
    subtitle,
    description,
    coverImageUrl,
  });

  return { success: true, bookId: data.id, slug: data.slug };
}
