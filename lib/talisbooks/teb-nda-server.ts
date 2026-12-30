import "server-only";

import { createHash } from "crypto";
import { cookies } from "next/headers";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getAdminSessionAccount } from "@/lib/admin-auth";
import { canManageMapSiteEbooks, getMapSiteOwnerSession } from "@/lib/mapsite-edit-auth";
import { getSupabaseAdmin, isSupabaseAdminConfigured } from "@/lib/supabaseAdmin";
import {
  signCookieValue,
  verifyCookieValue,
  CONTRACT_BUCKET,
} from "@/lib/talispros/mapsite-contract-service";
import {
  TEB_NDA_COOKIE,
  TEB_NDA_COOKIE_MAX_AGE,
  TEB_NDA_COOKIE_SCOPE,
  TEB_NDA_DOCUMENT,
  bookRequiresNda,
  tebNdaPlainText,
} from "@/lib/talisbooks/teb-nda";
import { bookRequiresAdmin, decideTebAccess } from "@/lib/talisbooks/teb-admin-gate";
import {
  parseTebNdaLocationFromHtml,
  parseTebNdaLocationJson,
  serializeTebNdaLocation,
  tebNdaLocationHasValue,
  tebNdaLocationPathFromRecord,
  tebNdaLocationStoragePath,
  type TebNdaIpLocation,
} from "@/lib/talisbooks/teb-nda-location";
import { buildTebNdaRecordHtml } from "@/lib/talisbooks/teb-nda-record";

function db(): SupabaseClient {
  return getSupabaseAdmin() as unknown as SupabaseClient;
}

export async function loadBookNdaSettings(slug: string): Promise<{
  id: string;
  slug: string;
  title: string;
  fastCode: string | null;
  mapsiteId: string | null;
  requireNda: boolean;
  requireAdmin: boolean;
  coverImageUrl: string | null;
} | null> {
  const normalized = slug.trim();
  if (!normalized) return null;
  const supabase = isSupabaseAdminConfigured()
    ? getSupabaseAdmin()
    : null;
  if (!supabase && !process.env.NEXT_PUBLIC_SUPABASE_URL) return null;
  const client = supabase ?? (await import("@/lib/supabaseClient")).supabase;
  const { data } = await client
    .from("talisbooks_books")
    .select("id, slug, title, fast_code, mapsite_id, settings, metadata")
    .eq("slug", normalized)
    .maybeSingle();
  if (!data) return null;
  const metadata =
    data.metadata && typeof data.metadata === "object" && !Array.isArray(data.metadata)
      ? (data.metadata as Record<string, unknown>)
      : {};
  const coverImageUrl =
    typeof metadata.coverImageUrl === "string" && metadata.coverImageUrl.trim()
      ? metadata.coverImageUrl.trim()
      : null;
  return {
    id: data.id,
    slug: data.slug,
    title: data.title,
    fastCode: data.fast_code?.trim().toLowerCase() || null,
    mapsiteId: data.mapsite_id,
    requireNda: bookRequiresNda(data.settings),
    requireAdmin: bookRequiresAdmin(data.settings),
    coverImageUrl,
  };
}

export async function visitorMaySkipTebNda(fastCode: string | null | undefined): Promise<boolean> {
  const code = fastCode?.trim().toLowerCase() || "";
  if (await getAdminSessionAccount()) return true;
  if (!code) return false;
  if ((await getMapSiteOwnerSession()) === code) return true;
  return canManageMapSiteEbooks(code).catch(() => false);
}

async function signedNdaMatchesBook(signatureId: string, bookSlug: string): Promise<boolean> {
  if (!isSupabaseAdminConfigured()) return false;
  const { data } = await db()
    .from("mapsite_contract_signatures")
    .select("id, document, signer_business")
    .eq("id", signatureId)
    .maybeSingle();
  const row = data as { document?: string | null; signer_business?: string | null } | null;
  return Boolean(
    row &&
      row.document === TEB_NDA_DOCUMENT &&
      (row.signer_business || "").trim() === bookSlug.trim(),
  );
}

export async function visitorHasSignedTebNda(bookSlug: string): Promise<boolean> {
  const raw = (await cookies()).get(TEB_NDA_COOKIE)?.value;
  const id = verifyCookieValue(TEB_NDA_COOKIE_SCOPE, raw);
  if (!id) return false;
  return signedNdaMatchesBook(id, bookSlug);
}

/** Server gate: admin-only books need an admin session; NDA books stay closed until owner/admin or a matching signed cookie. */
export async function visitorMayOpenTebPages(input: {
  slug: string;
  fastCode?: string | null;
  requireNda?: boolean;
  requireAdmin?: boolean;
}): Promise<boolean> {
  const loaded =
    input.requireNda === undefined || input.requireAdmin === undefined
      ? await loadBookNdaSettings(input.slug)
      : null;
  const requireAdmin = input.requireAdmin ?? loaded?.requireAdmin ?? false;
  const requireNda = input.requireNda ?? loaded?.requireNda ?? false;
  const hasAdminSession = requireAdmin ? Boolean(await getAdminSessionAccount()) : false;
  if (requireAdmin) {
    return decideTebAccess({ requireAdmin: true, hasAdminSession }) === "open";
  }
  if (!requireNda) return true;
  const maySkipNda = await visitorMaySkipTebNda(input.fastCode);
  const hasSignedNda = maySkipNda ? false : await visitorHasSignedTebNda(input.slug);
  return (
    decideTebAccess({
      requireAdmin: false,
      requireNda: true,
      maySkipNda,
      hasSignedNda,
    }) === "open"
  );
}

export async function visitorMayReadBookPagesById(bookId: string): Promise<boolean> {
  if (!bookId || !isSupabaseAdminConfigured()) return true;
  const { data } = await getSupabaseAdmin()
    .from("talisbooks_books")
    .select("slug, fast_code, settings")
    .eq("id", bookId)
    .maybeSingle();
  if (!data) return true;
  return visitorMayOpenTebPages({
    slug: data.slug,
    fastCode: data.fast_code,
    requireNda: bookRequiresNda(data.settings),
    requireAdmin: bookRequiresAdmin(data.settings),
  });
}

export async function recordTebNdaSignature(input: {
  bookSlug: string;
  bookTitle: string;
  fastCode: string | null;
  mapsiteId: string | null;
  signerName: string;
  signerEmail: string;
  signatureType: "typed" | "drawn";
  signatureText: string | null;
  signatureImage: string | null;
  locale: string;
  ip: string | null;
  userAgent: string | null;
  location: TebNdaIpLocation | null;
}): Promise<{ id: string } | { error: string }> {
  if (!isSupabaseAdminConfigured()) return { error: "Database is not configured." };
  const contractText = tebNdaPlainText({
    bookSlug: input.bookSlug,
    bookTitle: input.bookTitle,
    fastCode: input.fastCode,
  });
  const sha = createHash("sha256").update(contractText).digest("hex");
  const signedAt = new Date().toISOString();
  const { data, error } = await db()
    .from("mapsite_contract_signatures")
    .insert({
      mapsite_id: input.mapsiteId,
      fast_code: input.fastCode,
      signer_name: input.signerName,
      signer_business: input.bookSlug,
      signer_email: input.signerEmail,
      signature_type: input.signatureType,
      signature_text: input.signatureText,
      signature_image: input.signatureImage,
      contract_text: contractText,
      contract_sha256: sha,
      document: TEB_NDA_DOCUMENT,
      locale: input.locale,
      ip: input.ip,
      user_agent: input.userAgent?.slice(0, 300) ?? null,
      provider: "in-app",
      signed_at: signedAt,
    })
    .select("id")
    .maybeSingle();
  if (error || !data) {
    console.error("[teb-nda] sign failed:", error?.message);
    return { error: "Could not save the signature." };
  }
  const id = (data as { id: string }).id;
  const html = buildTebNdaRecordHtml({
    id,
    bookSlug: input.bookSlug,
    bookTitle: input.bookTitle,
    fastCode: input.fastCode,
    signerName: input.signerName,
    signerEmail: input.signerEmail,
    signatureType: input.signatureType,
    signatureText: input.signatureText,
    signatureImage: input.signatureImage,
    contractText,
    signedAt,
    ip: input.ip,
    location: input.location,
  });
  const path = `nda/${signedAt.slice(0, 10)}/${id}.html`;
  try {
    const { error: uploadError } = await db()
      .storage.from(CONTRACT_BUCKET)
      .upload(path, Buffer.from(html, "utf8"), { contentType: "text/html", upsert: false });
    if (!uploadError) {
      await db().from("mapsite_contract_signatures").update({ record_path: path }).eq("id", id);
    }
  } catch (uploadError) {
    console.error("[teb-nda] record upload failed:", uploadError);
  }
  if (tebNdaLocationHasValue(input.location) && input.location) {
    const locationPath = tebNdaLocationStoragePath(signedAt, id);
    try {
      const { error: locationError } = await db()
        .storage.from(CONTRACT_BUCKET)
        .upload(locationPath, Buffer.from(serializeTebNdaLocation(input.location), "utf8"), {
          contentType: "application/json",
          upsert: false,
        });
      if (locationError) {
        console.error("[teb-nda] location upload failed:", locationError.message);
      }
    } catch (locationError) {
      console.error("[teb-nda] location upload failed:", locationError);
    }
  }
  return { id };
}

export function tebNdaCookieValue(signatureId: string): string {
  return signCookieValue(TEB_NDA_COOKIE_SCOPE, signatureId, TEB_NDA_COOKIE_MAX_AGE);
}

async function downloadContractText(path: string): Promise<string | null> {
  try {
    const { data, error } = await db().storage.from(CONTRACT_BUCKET).download(path);
    if (error || !data) return null;
    return await data.text();
  } catch {
    return null;
  }
}

/** Location stored at signing time. Older NDAs have no stored location. */
export async function loadTebNdaStoredLocation(input: {
  id: string;
  signedAt: string;
  recordPath: string | null;
}): Promise<TebNdaIpLocation | null> {
  if (!isSupabaseAdminConfigured() || !input.id) return null;
  const paths = [
    tebNdaLocationPathFromRecord(input.recordPath),
    tebNdaLocationStoragePath(input.signedAt, input.id),
  ].filter((path, index, all): path is string => Boolean(path) && all.indexOf(path) === index);
  for (const path of paths) {
    const parsed = parseTebNdaLocationJson(await downloadContractText(path));
    if (parsed) return parsed;
  }
  if (input.recordPath) {
    return parseTebNdaLocationFromHtml(await downloadContractText(input.recordPath));
  }
  return null;
}

export async function loadTebNdaStoredLocations(
  rows: Array<{ id: string; signedAt: string; recordPath: string | null }>,
): Promise<Map<string, TebNdaIpLocation>> {
  const found = new Map<string, TebNdaIpLocation>();
  const batchSize = 20;
  for (let i = 0; i < rows.length; i += batchSize) {
    const batch = rows.slice(i, i + batchSize);
    const results = await Promise.all(
      batch.map(async (row) => [row.id, await loadTebNdaStoredLocation(row)] as const),
    );
    for (const [id, location] of results) {
      if (location) found.set(id, location);
    }
  }
  return found;
}

export type SignedNdaRecord = {
  id: string;
  fastCode: string | null;
  tebSlug: string | null;
  signerName: string;
  signerEmail: string | null;
  signatureType: string;
  signatureText: string | null;
  signatureImage: string | null;
  contractText: string;
  signedAt: string;
  ip: string | null;
  recordPath: string | null;
};

export async function getSignedNdaById(id: string): Promise<SignedNdaRecord | null> {
  if (!isSupabaseAdminConfigured() || !id) return null;
  const { data } = await db()
    .from("mapsite_contract_signatures")
    .select(
      "id, fast_code, signer_name, signer_email, signer_business, signature_type, signature_text, signature_image, contract_text, signed_at, ip, record_path, document",
    )
    .eq("id", id)
    .eq("document", TEB_NDA_DOCUMENT)
    .maybeSingle();
  const row = data as {
    id: string;
    fast_code: string | null;
    signer_name: string;
    signer_email: string | null;
    signer_business: string | null;
    signature_type: string;
    signature_text: string | null;
    signature_image: string | null;
    contract_text: string;
    signed_at: string;
    ip: string | null;
    record_path: string | null;
    document: string;
  } | null;
  if (!row || row.document !== TEB_NDA_DOCUMENT) return null;
  return {
    id: row.id,
    fastCode: row.fast_code,
    tebSlug: row.signer_business,
    signerName: row.signer_name,
    signerEmail: row.signer_email,
    signatureType: row.signature_type,
    signatureText: row.signature_text,
    signatureImage: row.signature_image,
    contractText: row.contract_text,
    signedAt: row.signed_at,
    ip: row.ip,
    recordPath: row.record_path,
  };
}
