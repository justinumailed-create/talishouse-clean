// Server only: imported by flag-actions.ts and the bookshelf page.
import { getSupabaseAdmin, isSupabaseAdminConfigured } from "@/lib/supabaseAdmin";
import {
  FLAG_ATTACHMENT_BUCKET,
  flagAttachmentContentType,
  flagAttachmentFolder,
  flagAttachmentPath,
  newestFlagAttachmentName,
  type FlagAttachmentKind,
} from "@/lib/talispros/mapsite-flag-attachments";

export type MapSiteFlagAttachments = { teb: string | null; tva: string | null };

/** Public URLs of the newest TEB PDF and TVA summary for a FAST Code. */
export async function loadMapSiteFlagAttachments(
  fastCode: string | null | undefined,
): Promise<MapSiteFlagAttachments> {
  const empty = { teb: null, tva: null };
  const code = fastCode?.trim();
  if (!code || !isSupabaseAdminConfigured()) return empty;
  try {
    const storage = getSupabaseAdmin().storage.from(FLAG_ATTACHMENT_BUCKET);
    const folder = flagAttachmentFolder(code);
    const { data, error } = await storage.list(folder, { limit: 100 });
    if (error || !data) return empty;
    const names = data.map((item) => item.name);
    const url = (kind: FlagAttachmentKind) => {
      const name = newestFlagAttachmentName(names, kind);
      return name ? storage.getPublicUrl(`${folder}/${name}`).data.publicUrl || null : null;
    };
    return { teb: url("teb"), tva: url("tva") };
  } catch {
    return empty;
  }
}

/**
 * Step 1 of a direct upload: a one-time signed upload URL for a new object
 * in the FAST Code's folder. The browser sends the file straight to Storage,
 * so it never passes through a Vercel Function (4.5 MB body cap).
 */
export async function createMapSiteFlagAttachmentUpload(input: {
  fastCode: string;
  kind: FlagAttachmentKind;
  extension: string;
}): Promise<{ path: string; token: string; contentType: string } | { error: string }> {
  if (!isSupabaseAdminConfigured()) return { error: "Uploads are not available right now." };
  const storage = getSupabaseAdmin().storage.from(FLAG_ATTACHMENT_BUCKET);
  const path = flagAttachmentPath(input.fastCode, input.kind, input.extension);
  const { data, error } = await storage.createSignedUploadUrl(path);
  if (error || !data?.token) return { error: "The upload could not be started. Please try again." };
  return { path, token: data.token, contentType: flagAttachmentContentType(input.extension) };
}

/**
 * Step 2: confirm the uploaded object exists in the FAST Code's folder and
 * return its public URL. The caller has already checked the path shape.
 */
export async function confirmMapSiteFlagAttachment(input: {
  fastCode: string;
  path: string;
}): Promise<{ url: string } | { error: string }> {
  if (!isSupabaseAdminConfigured()) return { error: "Uploads are not available right now." };
  const storage = getSupabaseAdmin().storage.from(FLAG_ATTACHMENT_BUCKET);
  const folder = flagAttachmentFolder(input.fastCode);
  const name = input.path.slice(folder.length + 1);
  const { data, error } = await storage.list(folder, { limit: 100, search: name });
  if (error || !data?.some((item) => item.name === name)) {
    return { error: "The file could not be saved. Please try again." };
  }
  const url = storage.getPublicUrl(input.path).data.publicUrl;
  return url ? { url } : { error: "The file could not be saved. Please try again." };
}
