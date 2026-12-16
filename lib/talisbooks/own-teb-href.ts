import "server-only";

import { getSupabaseAdmin, isSupabaseAdminConfigured } from "@/lib/supabaseAdmin";
import { mainPinTebViewerHref } from "@/lib/talispros/main-pin-teb";

/**
 * TEB™ on a Mapsite's main PIN opens the eBook connected to that PIN straight
 * in the viewer (no shelf, no shared sample books). eBooks that belong to an
 * extra PIN (metadata.pinId) are that PIN's TEB, never the main PIN's.
 * See resolveMainPinTebSlug for how the connected book is chosen.
 */
export async function loadOwnTebViewerHref(
  fastCode: string | null | undefined,
): Promise<string | null> {
  const code = fastCode?.trim().toLowerCase() || "";
  if (!code || !isSupabaseAdminConfigured()) return null;
  const admin = getSupabaseAdmin();
  const [{ data, error }, site] = await Promise.all([
    admin
      .from("talisbooks_books")
      .select("slug, metadata, publish_status, created_at")
      .ilike("fast_code", code)
      .limit(200),
    admin.from("mapsites").select("teb_url").ilike("fast_code", code).limit(1).maybeSingle(),
  ]);
  if (error || !data) return null;
  return mainPinTebViewerHref(data, (site.data as { teb_url?: string | null } | null)?.teb_url);
}
