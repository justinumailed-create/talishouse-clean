"use server";

import { getMapSiteByFastCode } from "@/lib/mapsite-service";
import { canOpenAutoTebBookshelfWithoutMapsite } from "@/lib/talispros/auto-teb-fast-code-server";
import { isDemoMapSiteCode } from "@/lib/talispros/demo-mapsite";
import { isAllPinsFastCode } from "@/lib/talispros/allpins-mapsite-constants";
import {
  connectedBookshelfPath,
  normalizeBookshelfFastCodeInput,
  type OpenConnectedBookshelfResult,
} from "@/lib/talisbooks/bookshelf/lock";

/**
 * "Already have a FAST Code?" on the locked /catalogue/bookshelf shelf.
 * Opens that code's public connected bookshelf. Viewing stays public.
 * Dashboard and editing still require the password session.
 */
export async function openConnectedBookshelfFromFastCode(
  rawCode: string,
): Promise<OpenConnectedBookshelfResult> {
  const parsed = normalizeBookshelfFastCodeInput(rawCode);
  if (!parsed.ok) return { success: false, error: parsed.reason };
  const code = parsed.code;

  if (isAllPinsFastCode(code)) {
    return { success: true, href: connectedBookshelfPath(code) };
  }

  if (isDemoMapSiteCode(code)) return { success: false, error: "notFound" };

  try {
    const mapsite = await getMapSiteByFastCode(code);
    if (!mapsite) {
      if (await canOpenAutoTebBookshelfWithoutMapsite(code)) {
        return { success: true, href: connectedBookshelfPath(code) };
      }
      return { success: false, error: "notFound" };
    }

    const resolvedCode = (mapsite.fastCode || code).trim().toLowerCase();
    return { success: true, href: connectedBookshelfPath(resolvedCode) };
  } catch (error) {
    console.warn("[bookshelf] openConnectedBookshelfFromFastCode failed:", error);
    return { success: false, error: "failed" };
  }
}
