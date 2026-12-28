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
    .select("id, slug, title, fast_code, mapsite_id, settings")
    .eq("slug", normalized)
    .maybeSingle();
  if (!data) return null;
  return {
    id: data.id,
    slug: data.slug,
    title: data.title,
    fastCode: data.fast_code?.trim().toLowerCase() || null,
    mapsiteId: data.mapsite_id,
    requireNda: bookRequiresNda(data.settings),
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

/** Server gate: gated books stay closed until owner/admin or a matching signed cookie. */
export async function visitorMayOpenTebPages(input: {
  slug: string;
  fastCode?: string | null;
  requireNda?: boolean;
}): Promise<boolean> {
  const requireNda =
    input.requireNda ?? (await loadBookNdaSettings(input.slug))?.requireNda ?? false;
  if (!requireNda) return true;
  if (await visitorMaySkipTebNda(input.fastCode)) return true;
  return visitorHasSignedTebNda(input.slug);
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
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Signed NDA ${escapeHtml(
    input.bookSlug,
  )}</title></head><body style="font-family:system-ui;max-width:760px;margin:32px auto;line-height:1.5">
<h1>Signed NDA</h1>
<p>TEB: ${escapeHtml(input.bookSlug)}</p>
<pre style="white-space:pre-wrap;font-family:inherit;border:1px solid #ddd;padding:16px">${escapeHtml(contractText)}</pre>
<p>Signer: ${escapeHtml(input.signerName)}</p>
<p>Email: ${escapeHtml(input.signerEmail)}</p>
<p>Signed at (UTC): ${escapeHtml(signedAt)}</p>
</body></html>`;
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
  return { id };
}

export function tebNdaCookieValue(signatureId: string): string {
  return signCookieValue(TEB_NDA_COOKIE_SCOPE, signatureId, TEB_NDA_COOKIE_MAX_AGE);
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
