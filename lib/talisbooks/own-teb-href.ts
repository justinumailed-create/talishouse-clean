import "server-only";

import { getSupabaseAdmin, isSupabaseAdminConfigured } from "@/lib/supabaseAdmin";
import { ROUTES } from "@/lib/routes";
import { bookIsShelfOnly, bookLinkedPinId } from "@/lib/talispros/mapsite-pin-ebooks";

/**
 * TEB™ on a Mapsite whose FAST Code has exactly one eBook of its own opens
 * that eBook straight in the viewer (no shelf, no shared sample books).
 * Codes with several own books keep the FAST Code shelf. eBooks that belong
 * to an extra PIN (metadata.pinId) are that PIN's TEB, never the main PIN's.
 */
export async function loadOwnTebViewerHref(
  fastCode: string | null | undefined,
): Promise<string | null> {
  const code = fastCode?.trim().toLowerCase() || "";
  if (!code || !isSupabaseAdminConfigured()) return null;
  const { data, error } = await getSupabaseAdmin()
    .from("talisbooks_books")
    .select("slug, metadata")
    .ilike("fast_code", code)
    .limit(200);
  if (error || !data) return null;
  const own = data.filter(
    (book) => !bookLinkedPinId(book.metadata) && !bookIsShelfOnly(book.metadata),
  );
  if (own.length !== 1) return null;
  const slug = own[0]?.slug?.trim();
  return slug ? `${ROUTES.TALISBOOKS_VIEWER}/${encodeURIComponent(slug)}` : null;
}
