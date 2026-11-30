"use server";

import { revalidatePath } from "next/cache";
import { requireMapSiteEditAccess } from "@/lib/mapsite-edit-auth";
import { readMapSiteIdentity } from "@/lib/talispros/mapsite-owner-customizations-service";
import {
  FLAG_ATTACHMENT_MAX_MB,
  isFlagAttachmentKind,
  isFlagAttachmentPathFor,
  validateFlagAttachment,
} from "@/lib/talispros/mapsite-flag-attachments";
import {
  confirmMapSiteFlagAttachment,
  createMapSiteFlagAttachmentUpload,
  loadMapSiteFlagAttachments,
  type MapSiteFlagAttachments,
} from "@/lib/talispros/mapsite-flag-attachments-service";

type ActionError = { error: string };

/** TEB PDF and TVA summary links for a PIN card (public files). */
export async function loadMapSiteFlagAttachmentsAction(input: {
  fastCode: string;
}): Promise<MapSiteFlagAttachments> {
  return loadMapSiteFlagAttachments(input.fastCode);
}

/**
 * Same gate as the other Dashboard saves: paid owner, editor agent or admin.
 * Files are stored per FAST Code; when a Mapsite id is sent it must match.
 */
async function checkFlagUploadAccess(
  fastCode: string,
  mapsiteId: string,
): Promise<ActionError | null> {
  if (!fastCode) return { error: "FAST Code™ is required." };
  try {
    await requireMapSiteEditAccess(fastCode);
  } catch {
    return { error: "Only the Mapsite owner can attach files here." };
  }
  if (mapsiteId) {
    const identity = await readMapSiteIdentity(mapsiteId);
    if (!identity || identity.fastCode !== fastCode) {
      return { error: "FAST Code™ does not match this Mapsite." };
    }
  }
  return null;
}

/**
 * Owner one-click upload from a grey TEB or TVA flag link, step 1: check
 * access and the file details, then hand the browser a one-time signed
 * upload URL. The file itself goes straight to Supabase Storage, so large
 * PDFs never hit the Vercel 4.5 MB Function body limit.
 */
export async function startMapSiteFlagAttachmentUploadAction(input: {
  mapsiteId?: string;
  fastCode: string;
  kind: unknown;
  file: { name: string; type: string; size: number };
}): Promise<{ path: string; token: string; contentType: string } | ActionError> {
  const mapsiteId = String(input.mapsiteId ?? "").trim();
  const fastCode = String(input.fastCode ?? "").trim().toLowerCase();
  const kind = input.kind;
  if (!isFlagAttachmentKind(kind)) return { error: "Choose TEB or TVA." };
  const denied = await checkFlagUploadAccess(fastCode, mapsiteId);
  if (denied) return denied;
  const file = {
    name: String(input.file?.name ?? ""),
    type: String(input.file?.type ?? ""),
    size: Number(input.file?.size ?? 0),
  };
  const checked = validateFlagAttachment(kind, file);
  if (!checked.ok) {
    return {
      error:
        checked.reason === "size"
          ? `That file is too large. The limit is ${FLAG_ATTACHMENT_MAX_MB} MB.`
          : checked.reason === "empty"
            ? "That file is empty."
            : kind === "teb"
              ? "Please choose a PDF file."
              : "Please choose a PDF or text file.",
    };
  }
  return createMapSiteFlagAttachmentUpload({ fastCode, kind, extension: checked.extension });
}

/**
 * Step 2, after the browser upload finishes: re-check access, make sure the
 * path is one step 1 could have issued for this FAST Code and that the file
 * is really in Storage, then refresh the bookshelf and Mapsite.
 */
export async function confirmMapSiteFlagAttachmentUploadAction(input: {
  mapsiteId?: string;
  fastCode: string;
  kind: unknown;
  path: unknown;
}): Promise<{ url: string } | ActionError> {
  const mapsiteId = String(input.mapsiteId ?? "").trim();
  const fastCode = String(input.fastCode ?? "").trim().toLowerCase();
  const kind = input.kind;
  if (!isFlagAttachmentKind(kind)) return { error: "Choose TEB or TVA." };
  const denied = await checkFlagUploadAccess(fastCode, mapsiteId);
  if (denied) return denied;
  if (!isFlagAttachmentPathFor(fastCode, kind, input.path)) {
    return { error: "The file could not be saved. Please try again." };
  }
  const stored = await confirmMapSiteFlagAttachment({ fastCode, path: input.path });
  if ("error" in stored) return stored;
  revalidatePath(`/talisbooks/fast/${fastCode}`);
  revalidatePath(`/mapsite/${fastCode}`);
  return stored;
}
