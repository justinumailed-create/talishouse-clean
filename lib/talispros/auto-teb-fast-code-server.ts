import { getMapSiteByFastCode } from "@/lib/mapsite-service";
import { getSupabaseAdmin, isSupabaseAdminConfigured } from "@/lib/supabaseAdmin";
import { isIssuedFastCode } from "@/lib/talispros/fast-code-shape";
import {
  AUTO_TEB_FAST_CODE_TYPE,
  isAutoTebReservedFastCodeType,
} from "@/lib/talispros/auto-teb-fast-code";

export type ReservedAutoTebFastCode = {
  code: string;
  type: string;
  mapsiteId: string | null;
};

/** Look up a reserved Auto TEB FAST Code. Read-only. */
export async function lookupReservedAutoTebFastCode(
  rawCode: string,
): Promise<ReservedAutoTebFastCode | null> {
  const code = rawCode.trim().toLowerCase();
  if (!isIssuedFastCode(code) || !isSupabaseAdminConfigured()) return null;

  const { data, error } = await getSupabaseAdmin()
    .from("fast_codes")
    .select("code, type, mapsite_id")
    .ilike("code", code)
    .maybeSingle();

  if (error || !data?.code) return null;
  if (String(data.code).trim().toLowerCase() !== code) return null;
  if (!isAutoTebReservedFastCodeType(data.type)) return null;
  return {
    code: String(data.code).trim().toLowerCase(),
    type: String(data.type),
    mapsiteId: data.mapsite_id ?? null,
  };
}

/**
 * True when this FAST Code may open an Auto TEB bookshelf without a Mapsite.
 * Local preview without database access still opens an issued code so the
 * demonstration shelf can be viewed. Production requires a reserved row.
 */
export async function canOpenAutoTebBookshelfWithoutMapsite(
  rawCode: string,
): Promise<boolean> {
  const code = rawCode.trim().toLowerCase();
  if (!isIssuedFastCode(code)) return false;
  if (!isSupabaseAdminConfigured()) return true;
  return Boolean(await lookupReservedAutoTebFastCode(code));
}

/**
 * Resolve a FAST Code that may be tied to an Auto TEB request.
 * Accepts a reserved Auto TEB code or an existing Mapsite code. Read-only.
 */
export async function resolveAutoTebRequestFastCode(
  rawCode: string,
): Promise<string | null> {
  const code = rawCode.trim().toLowerCase();
  if (!code) return null;

  const reserved = await lookupReservedAutoTebFastCode(code);
  if (reserved) return reserved.code;

  const mapsite = await getMapSiteByFastCode(code).catch(() => null);
  if (!mapsite) return null;
  return (mapsite.fastCode || code).trim().toLowerCase();
}

/** Insert a reserved Auto TEB FAST Code. Does not create a Mapsite or take payment. */
export async function insertReservedAutoTebFastCode(
  rawCode: string,
): Promise<{ ok: true; code: string } | { ok: false; reason: "taken" | "failed" | "unavailable" }> {
  const code = rawCode.trim().toLowerCase();
  if (!isIssuedFastCode(code)) return { ok: false, reason: "failed" };
  if (!isSupabaseAdminConfigured()) return { ok: false, reason: "unavailable" };

  const { error } = await getSupabaseAdmin().from("fast_codes").insert({
    code,
    type: AUTO_TEB_FAST_CODE_TYPE,
    mapsite_id: null,
    request_id: null,
    account_type: null,
  });

  if (!error) return { ok: true, code };
  if (/duplicate|unique/i.test(error.message)) return { ok: false, reason: "taken" };
  console.error("[auto-teb-fast-code] reserve failed:", error.message);
  return { ok: false, reason: "failed" };
}
