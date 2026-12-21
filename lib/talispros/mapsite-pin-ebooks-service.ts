import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { getSupabaseAdmin, isSupabaseAdminConfigured } from "@/lib/supabaseAdmin";
import { ROUTES } from "@/lib/routes";
import {
  bookLinkedPinId,
  booksLinkedToPin,
  groupStorageObjectsByBucket,
  storageObjectsToRemove,
  tebUrlPointsAtBook,
  withBookPinLink,
  withBookShelfOnly,
  bookIsShelfOnly,
  type MapSitePinEbookOption,
} from "@/lib/talispros/mapsite-pin-ebooks";
import { pinHasTebEbook } from "@/lib/talispros/mapsite-pin-teb";
import { getMapSiteByFastCode } from "@/lib/mapsite-service";

type AdminClient = SupabaseClient<Database>;

type MapSiteBookRow = {
  id: string;
  slug: string;
  title: string;
  mapsite_id: string | null;
  fast_code: string | null;
  metadata: Record<string, unknown> | null;
};

const BOOK_COLUMNS = "id, slug, title, mapsite_id, fast_code, metadata";

/** Every eBook on this Mapsite (by mapsite_id or FAST Code), deduplicated. */
export async function loadMapSiteBooks(
  supabase: AdminClient,
  input: { mapsiteId: string; fastCode?: string | null },
): Promise<{ books: MapSiteBookRow[]; error?: string }> {
  const code = input.fastCode?.trim().toLowerCase() || "";
  const [byMapsite, byCode] = await Promise.all([
    supabase.from("talisbooks_books").select(BOOK_COLUMNS).eq("mapsite_id", input.mapsiteId),
    code
      ? supabase.from("talisbooks_books").select(BOOK_COLUMNS).ilike("fast_code", code)
      : Promise.resolve({ data: [] as MapSiteBookRow[], error: null }),
  ]);
  if (byMapsite.error || byCode.error) {
    return { books: [], error: (byMapsite.error || byCode.error)?.message };
  }
  const books = new Map<string, MapSiteBookRow>();
  for (const row of [...(byMapsite.data ?? []), ...(byCode.data ?? [])] as MapSiteBookRow[]) {
    // A FAST Code match that belongs to another Mapsite is not ours.
    if (row.mapsite_id && row.mapsite_id !== input.mapsiteId) continue;
    books.set(row.id, row);
  }
  return { books: [...books.values()] };
}

export type DeletePinEbooksResult =
  | { ok: true; deletedBookIds: string[]; removedFiles: number }
  | { ok: false; error: string };

async function urlsForBooks(
  supabase: AdminClient,
  table: "talisbooks_images" | "talisbooks_book_media" | "talisbooks_book_assets",
  bookIds: string[],
): Promise<string[]> {
  if (bookIds.length === 0) return [];
  const { data } = await supabase.from(table).select("url").in("book_id", bookIds);
  return ((data ?? []) as Array<{ url: string | null }>)
    .map((row) => row.url || "")
    .filter(Boolean);
}

/**
 * Delete the eBooks linked to an extra PIN (metadata.pinId) and their storage
 * files. Child rows (pages, media, assets, versions, settings) cascade in
 * Postgres. Files still used by another eBook on this Mapsite are kept.
 */
export async function deleteEbooksLinkedToPin(
  supabase: AdminClient,
  input: { mapsiteId: string; fastCode?: string | null; pinId: string },
): Promise<DeletePinEbooksResult> {
  const pinId = input.pinId.trim();
  if (!pinId) return { ok: true, deletedBookIds: [], removedFiles: 0 };

  const loaded = await loadMapSiteBooks(supabase, input);
  if (loaded.error) return { ok: false, error: "Could not load the eBooks for this PIN." };
  const linked = booksLinkedToPin(loaded.books, pinId);
  if (linked.length === 0) return { ok: true, deletedBookIds: [], removedFiles: 0 };

  const ids = linked.map((book) => book.id);
  const kept = loaded.books.filter((book) => !ids.includes(book.id));
  const keptIds = kept.map((book) => book.id);

  const [deletingUrls, keptUrls] = await Promise.all([
    Promise.all([
      urlsForBooks(supabase, "talisbooks_images", ids),
      urlsForBooks(supabase, "talisbooks_book_media", ids),
      urlsForBooks(supabase, "talisbooks_book_assets", ids),
    ]),
    Promise.all([
      urlsForBooks(supabase, "talisbooks_images", keptIds),
      urlsForBooks(supabase, "talisbooks_book_media", keptIds),
      urlsForBooks(supabase, "talisbooks_book_assets", keptIds),
    ]),
  ]);
  const files = storageObjectsToRemove({
    deletingValues: [linked.map((book) => book.metadata), deletingUrls],
    keptValues: [kept.map((book) => book.metadata), keptUrls],
  });

  // The Mapsite TEB link must not keep pointing at a deleted eBook.
  const { data: mapsiteRow } = await supabase
    .from("mapsites")
    .select("id, teb_url")
    .eq("id", input.mapsiteId)
    .maybeSingle();
  const now = new Date().toISOString();
  if (mapsiteRow?.teb_url && linked.some((book) => tebUrlPointsAtBook(mapsiteRow.teb_url, book.slug))) {
    await supabase.from("mapsites").update({ teb_url: null, updated_at: now }).eq("id", input.mapsiteId);
  }

  // Saved bookshelf order (Bookshelf Editor) drops the deleted eBooks.
  const { data: custom } = await supabase
    .from("mapsite_owner_customizations")
    .select("mapsite_id, bookshelf_order")
    .eq("mapsite_id", input.mapsiteId)
    .maybeSingle();
  const order = Array.isArray(custom?.bookshelf_order) ? (custom.bookshelf_order as unknown[]) : null;
  if (order && order.some((id) => ids.includes(String(id)))) {
    await supabase
      .from("mapsite_owner_customizations")
      .update({ bookshelf_order: order.filter((id) => !ids.includes(String(id))), updated_at: now })
      .eq("mapsite_id", input.mapsiteId);
  }

  await supabase
    .from("talisbooks_books")
    .update({ cover_image_id: null, updated_at: now })
    .in("id", ids);
  await supabase.from("talisbooks_images").delete().in("book_id", ids);
  const { error: deleteError } = await supabase.from("talisbooks_books").delete().in("id", ids);
  if (deleteError) return { ok: false, error: "Could not delete the eBook linked to this PIN." };

  let removedFiles = 0;
  for (const [bucket, paths] of groupStorageObjectsByBucket(files)) {
    const { data, error } = await supabase.storage.from(bucket).remove(paths);
    if (error) {
      console.warn("[mapsite-pin-ebooks] storage cleanup failed:", bucket, error.message);
      continue;
    }
    removedFiles += data?.length ?? 0;
  }

  return { ok: true, deletedBookIds: ids, removedFiles };
}

/** eBooks the owner can attach to an extra PIN in the PIN Dashboard. */
export async function listMapSitePinEbookOptions(input: {
  mapsiteId: string;
  fastCode: string;
}): Promise<{ ebooks: MapSitePinEbookOption[]; error?: string }> {
  if (!isSupabaseAdminConfigured()) return { ebooks: [], error: "Supabase is not configured." };
  const loaded = await loadMapSiteBooks(getSupabaseAdmin(), input);
  if (loaded.error) return { ebooks: [], error: "Could not load eBooks." };
  return {
    ebooks: loaded.books
      .map((book) => ({
        id: book.id,
        title: book.title?.trim() || book.slug,
        slug: book.slug,
        pinId: bookLinkedPinId(book.metadata),
      }))
      .sort((a, b) => a.title.localeCompare(b.title)),
  };
}

/**
 * Attach one eBook to an extra PIN (or detach with bookId null). A PIN keeps
 * at most one eBook here; the previous one is detached, not deleted.
 */
/** Label of an extra PIN on this Mapsite; null when the PIN is not on it. */
export async function readMapSitePinLabel(input: {
  mapsiteId: string | null | undefined;
  pinId: string | null | undefined;
}): Promise<{ id: string; label: string } | null> {
  const mapsiteId = input.mapsiteId?.trim();
  const pinId = input.pinId?.trim();
  if (!mapsiteId || !pinId || !isSupabaseAdminConfigured()) return null;
  const { data } = await getSupabaseAdmin()
    .from("mapsite_additional_pins")
    .select("id, label")
    .eq("id", pinId)
    .eq("mapsite_id", mapsiteId)
    .maybeSingle();
  if (!data) return null;
  return { id: data.id as string, label: String(data.label ?? "").trim() };
}

/** True when the extra PIN belongs to this Mapsite. */
export async function mapsitePinExists(input: {
  mapsiteId: string | null | undefined;
  pinId: string;
}): Promise<boolean> {
  const mapsiteId = input.mapsiteId?.trim();
  const pinId = input.pinId.trim();
  if (!mapsiteId || !pinId || !isSupabaseAdminConfigured()) return false;
  const { data } = await getSupabaseAdmin()
    .from("mapsite_additional_pins")
    .select("id")
    .eq("id", pinId)
    .eq("mapsite_id", mapsiteId)
    .maybeSingle();
  return Boolean(data);
}

export async function setMapSitePinEbookLink(input: {
  mapsiteId: string;
  fastCode: string;
  pinId: string;
  bookId: string | null;
}): Promise<{ ebooks: MapSitePinEbookOption[]; error?: string }> {
  if (!isSupabaseAdminConfigured()) return { ebooks: [], error: "Supabase is not configured." };
  const supabase = getSupabaseAdmin();
  const pinId = input.pinId.trim();
  const bookId = input.bookId?.trim() || null;

  const { data: pin } = await supabase
    .from("mapsite_additional_pins")
    .select("id")
    .eq("id", pinId)
    .eq("mapsite_id", input.mapsiteId)
    .maybeSingle();
  if (!pin) return { ebooks: [], error: "PIN was not found on this Mapsite." };

  const loaded = await loadMapSiteBooks(supabase, input);
  if (loaded.error) return { ebooks: [], error: "Could not load eBooks." };
  if (bookId && !loaded.books.some((book) => book.id === bookId)) {
    return { ebooks: [], error: "That eBook is not on this Mapsite." };
  }

  const now = new Date().toISOString();
  for (const book of booksLinkedToPin(loaded.books, pinId)) {
    if (book.id === bookId) continue;
    await supabase
      .from("talisbooks_books")
      .update({ metadata: withBookPinLink(book.metadata, null), updated_at: now })
      .eq("id", book.id);
  }
  if (bookId) {
    const book = loaded.books.find((row) => row.id === bookId)!;
    const { error } = await supabase
      .from("talisbooks_books")
      .update({ metadata: withBookPinLink(book.metadata, pinId), updated_at: now })
      .eq("id", bookId);
    if (error) return { ebooks: [], error: "Could not attach the eBook." };
  }
  return listMapSitePinEbookOptions(input);
}

/** Marks one eBook as shelf only: it never becomes a PIN's TEB. */
export async function markMapSiteBookShelfOnly(input: {
  bookId: string;
}): Promise<{ error?: string }> {
  if (!isSupabaseAdminConfigured()) return { error: "Supabase is not configured." };
  const supabase = getSupabaseAdmin();
  const { data: book } = await supabase
    .from("talisbooks_books")
    .select("id, metadata")
    .eq("id", input.bookId)
    .maybeSingle();
  if (!book) return { error: "The new eBook could not be found." };
  const { error } = await supabase
    .from("talisbooks_books")
    .update({
      metadata: withBookShelfOnly(book.metadata),
      updated_at: new Date().toISOString(),
    })
    .eq("id", book.id);
  return error ? { error: "Could not add the eBook to the shelf." } : {};
}

/**
 * "Replace this eBook" on the main PIN (Arun, Dec 17): the new eBook becomes the
 * main PIN's TEB. Earlier main PIN eBooks stay on the shelf (shelf only), their
 * data is not deleted. Extra PIN eBooks are untouched.
 */
export async function makeMainPinTeb(input: {
  mapsiteId: string;
  fastCode: string;
  bookId: string;
}): Promise<{ error?: string }> {
  if (!isSupabaseAdminConfigured()) return { error: "Supabase is not configured." };
  const supabase = getSupabaseAdmin();
  const loaded = await loadMapSiteBooks(supabase, input);
  if (loaded.error) return { error: "Could not load the eBooks for this Mapsite." };
  const next = loaded.books.find((book) => book.id === input.bookId);
  if (!next) return { error: "The new eBook could not be found." };
  const now = new Date().toISOString();
  for (const book of loaded.books) {
    if (book.id === next.id || bookLinkedPinId(book.metadata) || bookIsShelfOnly(book.metadata)) continue;
    await supabase
      .from("talisbooks_books")
      .update({ metadata: withBookShelfOnly(book.metadata), updated_at: now })
      .eq("id", book.id);
  }
  const { error } = await supabase
    .from("mapsites")
    .update({
      teb_url: `${ROUTES.TALISBOOKS_VIEWER}/${encodeURIComponent(next.slug)}`,
      updated_at: now,
    })
    .eq("id", input.mapsiteId);
  return error ? { error: "Could not set the new eBook as the TEB." } : {};
}

/**
 * After "Replace this eBook" on an extra PIN: the eBooks that were that PIN's TEB
 * before are kept on the shelf (shelf only), never deleted and never the main PIN's TEB.
 */
export async function retirePreviousPinTebs(input: {
  mapsiteId: string;
  fastCode: string;
  previousBookIds: string[];
}): Promise<void> {
  if (!isSupabaseAdminConfigured() || input.previousBookIds.length === 0) return;
  const supabase = getSupabaseAdmin();
  const loaded = await loadMapSiteBooks(supabase, input);
  const now = new Date().toISOString();
  for (const book of loaded.books) {
    if (!input.previousBookIds.includes(book.id) || bookLinkedPinId(book.metadata)) continue;
    await supabase
      .from("talisbooks_books")
      .update({ metadata: withBookShelfOnly(book.metadata), updated_at: now })
      .eq("id", book.id);
  }
}

/** Ids of the eBooks currently linked to an extra PIN. */
export async function pinLinkedBookIds(input: {
  mapsiteId: string;
  fastCode: string;
  pinId: string;
}): Promise<string[]> {
  if (!isSupabaseAdminConfigured()) return [];
  const loaded = await loadMapSiteBooks(getSupabaseAdmin(), input);
  return booksLinkedToPin(loaded.books, input.pinId).map((book) => book.id);
}

/**
 * Extra PIN an eBook on this Mapsite belongs to (metadata.pinId), or null for
 * the main PIN. Unknown books return null.
 */
export async function readMapSiteBookPinId(input: {
  mapsiteId: string;
  fastCode?: string | null;
  bookId: string;
}): Promise<string | null> {
  if (!isSupabaseAdminConfigured() || !input.bookId.trim()) return null;
  const loaded = await loadMapSiteBooks(getSupabaseAdmin(), input);
  const book = loaded.books.find((row) => row.id === input.bookId.trim());
  const pinId = book ? bookLinkedPinId(book.metadata) : null;
  if (!pinId) return null;
  return (await mapsitePinExists({ mapsiteId: input.mapsiteId, pinId })) ? pinId : null;
}

/**
 * Viewer owner actions: whether the PIN that owns this eBook already has a TEB.
 * Unknown lookups treat a Mapsite eBook as already present so "Add a new eBook"
 * stays off the viewer of an existing PIN eBook.
 */
export async function viewerPinHasTebEbook(input: {
  mapsiteId?: string | null;
  fastCode: string;
  bookId: string;
}): Promise<boolean> {
  const fastCode = input.fastCode.trim();
  const bookId = input.bookId.trim();
  if (!fastCode || !bookId) return true;
  const mapsite = await getMapSiteByFastCode(fastCode).catch(() => null);
  const mapsiteId = input.mapsiteId?.trim() || mapsite?.id || "";
  if (!mapsiteId || !isSupabaseAdminConfigured()) return true;
  const loaded = await loadMapSiteBooks(getSupabaseAdmin(), { mapsiteId, fastCode });
  if (loaded.error) return true;
  const book = loaded.books.find((row) => row.id === bookId);
  const pinId = book ? bookLinkedPinId(book.metadata) : null;
  const extraPinId =
    pinId && (await mapsitePinExists({ mapsiteId, pinId })) ? pinId : null;
  return pinHasTebEbook({
    pinId: extraPinId,
    books: loaded.books,
    tebUrl: mapsite?.tebUrl ?? null,
  });
}
