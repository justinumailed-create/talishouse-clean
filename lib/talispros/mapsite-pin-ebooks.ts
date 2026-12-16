/**
 * eBooks attached to an extra Mapsite PIN (Ralf, Nov 28: deleting a PIN must
 * delete its eBook at the same time). The link lives on the book row as
 * `talisbooks_books.metadata.pinId`, so no schema change is needed. The Home
 * PIN is the Mapsite itself and is never deleted, so its eBooks stay.
 */

export const MAPSITE_PIN_EBOOK_METADATA_KEY = "pinId" as const;

export type MapSitePinEbookOption = {
  id: string;
  title: string;
  slug: string;
  /** Extra PIN this eBook belongs to; null = Home PIN / whole Mapsite. */
  pinId: string | null;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

/** Extra PIN id stored on a book's metadata, or null. */
export function bookLinkedPinId(metadata: unknown): string | null {
  const raw = asRecord(metadata)?.[MAPSITE_PIN_EBOOK_METADATA_KEY];
  return typeof raw === "string" && raw.trim() ? raw.trim() : null;
}

/** Metadata with the PIN link set (pinId) or cleared (null). Other keys are kept. */
export function withBookPinLink(metadata: unknown, pinId: string | null): Record<string, unknown> {
  const next = { ...(asRecord(metadata) ?? {}) };
  const id = pinId?.trim() || "";
  if (id) next[MAPSITE_PIN_EBOOK_METADATA_KEY] = id;
  else delete next[MAPSITE_PIN_EBOOK_METADATA_KEY];
  return next;
}

/**
 * "Add a new eBook" from the viewer (Arun, Dec 17): the added eBook stays on the
 * Mapsite shelf but is never a PIN's TEB, so the PIN keeps its current eBook.
 */
export const MAPSITE_SHELF_ONLY_METADATA_KEY = "shelfOnly" as const;

export function bookIsShelfOnly(metadata: unknown): boolean {
  return asRecord(metadata)?.[MAPSITE_SHELF_ONLY_METADATA_KEY] === true;
}

export function withBookShelfOnly(metadata: unknown): Record<string, unknown> {
  return { ...(asRecord(metadata) ?? {}), [MAPSITE_SHELF_ONLY_METADATA_KEY]: true };
}

/** Books whose metadata links them to `pinId`. */
export function booksLinkedToPin<T extends { metadata?: unknown }>(books: T[], pinId: string): T[] {
  const id = pinId.trim();
  if (!id) return [];
  return books.filter((book) => bookLinkedPinId(book.metadata) === id);
}

export type StorageObjectRef = { bucket: string; path: string };

const STORAGE_URL_PATTERN =
  /\/storage\/v1\/object\/(?:public|sign|authenticated)\/([^/?#]+)\/([^?#]+)/;

/** Bucket and object path from a Supabase Storage URL; null for anything else. */
export function storageObjectFromUrl(url: unknown): StorageObjectRef | null {
  if (typeof url !== "string") return null;
  const match = STORAGE_URL_PATTERN.exec(url.trim());
  if (!match) return null;
  let path = match[2];
  try {
    path = decodeURIComponent(path);
  } catch {
    // keep the raw path
  }
  const bucket = match[1];
  if (!bucket || !path || path.includes("..")) return null;
  return { bucket, path };
}

/** Every string inside a JSON-like value (metadata, nested slot objects, arrays). */
export function collectStrings(value: unknown, out: string[] = [], depth = 0): string[] {
  if (depth > 8 || value == null) return out;
  if (typeof value === "string") {
    out.push(value);
  } else if (Array.isArray(value)) {
    for (const item of value) collectStrings(item, out, depth + 1);
  } else if (typeof value === "object") {
    for (const item of Object.values(value as Record<string, unknown>)) {
      collectStrings(item, out, depth + 1);
    }
  }
  return out;
}

/**
 * Storage files owned by the books being deleted. A file still referenced by
 * a book that stays (same Mapsite or FAST Code) is kept, so shared photos are
 * never removed from under another eBook.
 */
export function storageObjectsToRemove(input: {
  /** Metadata, image/media/asset URLs of the books being deleted. */
  deletingValues: unknown[];
  /** Metadata and URLs of books that stay. */
  keptValues: unknown[];
}): StorageObjectRef[] {
  const keptText = collectStrings(input.keptValues).join("\n");
  const seen = new Set<string>();
  const refs: StorageObjectRef[] = [];
  for (const text of collectStrings(input.deletingValues)) {
    const ref = storageObjectFromUrl(text);
    if (!ref) continue;
    const key = `${ref.bucket}/${ref.path}`;
    if (seen.has(key)) continue;
    seen.add(key);
    if (keptText.includes(ref.path)) continue;
    refs.push(ref);
  }
  return refs;
}

/** Group object paths per bucket for storage.from(bucket).remove(paths). */
export function groupStorageObjectsByBucket(refs: StorageObjectRef[]): Map<string, string[]> {
  const grouped = new Map<string, string[]>();
  for (const ref of refs) {
    const list = grouped.get(ref.bucket) ?? [];
    list.push(ref.path);
    grouped.set(ref.bucket, list);
  }
  return grouped;
}

/** True when a Mapsite TEB link points at this book's viewer page. */
export function tebUrlPointsAtBook(tebUrl: string | null | undefined, slug: string): boolean {
  const url = tebUrl?.trim() || "";
  if (!url || !slug) return false;
  return url.includes(`/talisbooks/viewer/${slug}`) || url.endsWith(`/${slug}`);
}
