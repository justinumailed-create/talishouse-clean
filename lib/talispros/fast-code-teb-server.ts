import "server-only";

import { getMapSiteByFastCode } from "@/lib/mapsite-service";
import { isShortHomeFastCode } from "@/lib/talispros/fast-code-shape";
import { viewerSlugFromTebUrl } from "@/lib/talispros/fast-code-teb";

/**
 * Book the Mapsite TEB link points at. Null when the FAST Code has no TEB
 * viewer URL, so the short /<fastCode>/teb route can 404.
 */
export async function resolveFastCodeMainTebSlug(
  fastCodeRaw: string,
): Promise<string | null> {
  const fastCode = fastCodeRaw.trim().toLowerCase();
  if (!isShortHomeFastCode(fastCode)) return null;
  const mapsite = await getMapSiteByFastCode(fastCode).catch(() => null);
  return viewerSlugFromTebUrl(mapsite?.tebUrl);
}
