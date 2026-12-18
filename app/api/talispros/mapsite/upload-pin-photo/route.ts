import { getSupabaseAdmin, isSupabaseAdminConfigured } from "@/lib/supabaseAdmin";
import { canManageMapSitePins } from "@/lib/mapsite-edit-auth";
import {
  extensionForOptimizedMime,
  optimizeUploadImage,
} from "@/lib/media/optimize-upload-image";
import { VERCEL_FUNCTION_BODY_LIMIT_BYTES } from "@/lib/media/upload-size-limits";
import {
  TALISBOOKS_ASSET_CACHE_CONTROL,
  TALISBOOKS_IMAGE_STORAGE_BUCKET,
} from "@/lib/talisbooks/image-engine";
import { assertAllowedEbookImageBuffer } from "@/lib/talisbooks/ebook-upload-formats-server";
import { findMapSiteIdentityByFastCode } from "@/lib/talispros/personal-home-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

function isUploadBlob(value: FormDataEntryValue | null): value is File {
  return (
    value != null &&
    typeof value !== "string" &&
    typeof Blob !== "undefined" &&
    value instanceof Blob &&
    value.size > 0
  );
}

/**
 * Standalone photo upload for a Mapsite PIN (main PIN or extra PIN).
 * FormData: fastCode, file.
 * Reuses the existing Tsplits image validation, optimization, and storage pipeline.
 */
export async function POST(request: Request) {
  try {
    if (!isSupabaseAdminConfigured()) {
      return Response.json({ ok: false, error: "storage" }, { status: 503 });
    }
    const formData = await request.formData();
    const fastCode = String(formData.get("fastCode") || "").trim().toLowerCase();
    const fileEntry = formData.get("file");

    if (!fastCode || !(await canManageMapSitePins(fastCode))) {
      return Response.json({ ok: false, error: "auth" }, { status: 401 });
    }
    const identity = await findMapSiteIdentityByFastCode(fastCode);
    if (!identity || identity.isDemonstration) {
      return Response.json({ ok: false, error: "auth" }, { status: 401 });
    }
    if (!isUploadBlob(fileEntry)) {
      return Response.json({ ok: false, error: "photo" }, { status: 400 });
    }
    if (fileEntry.size > VERCEL_FUNCTION_BODY_LIMIT_BYTES) {
      return Response.json({ ok: false, error: "too_large" }, { status: 413 });
    }

    const source = Buffer.from(await fileEntry.arrayBuffer());
    try {
      await assertAllowedEbookImageBuffer(source, {
        name: typeof fileEntry.name === "string" ? fileEntry.name : "",
        type: typeof fileEntry.type === "string" ? fileEntry.type : "",
      });
    } catch {
      return Response.json({ ok: false, error: "invalid_format" }, { status: 400 });
    }

    const optimized = await optimizeUploadImage(source, "property");
    const ext = extensionForOptimizedMime(optimized.mimeType);
    const path = `mapsite-pins/${identity.id}/${crypto.randomUUID()}.${ext}`;
    const url = await uploadBuffer(path, optimized.buffer, optimized.mimeType);
    if (!url) return Response.json({ ok: false, error: "storage" }, { status: 500 });
    return Response.json({ ok: true, url });
  } catch (error) {
    console.error(
      "[mapsite-pin-photo-upload] Failed:",
      error instanceof Error ? error.message : error,
    );
    return Response.json({ ok: false, error: "photo" }, { status: 500 });
  }
}

async function uploadBuffer(
  path: string,
  buffer: Buffer,
  contentType: string,
): Promise<string | null> {
  const supabase = getSupabaseAdmin();
  const options = {
    contentType,
    cacheControl: TALISBOOKS_ASSET_CACHE_CONTROL,
    upsert: false,
  };
  let bucket = TALISBOOKS_IMAGE_STORAGE_BUCKET;
  const primary = await supabase.storage.from(bucket).upload(path, buffer, options);
  if (primary.error) {
    if (!/bucket|not found|does not exist/i.test(primary.error.message || "")) {
      console.error("[mapsite-pin-photo-upload] Upload failed:", primary.error.message);
      return null;
    }
    bucket = "mapsite-assets";
    const fallback = await supabase.storage.from(bucket).upload(path, buffer, options);
    if (fallback.error) return null;
  }
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl || null;
}
