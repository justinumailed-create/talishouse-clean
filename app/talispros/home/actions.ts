"use server";

import { revalidatePath } from "next/cache";
import { isAllowedOwnerImageUrl } from "@/lib/talispros/mapsite-owner-customizations";
import { getMapSiteByFastCode } from "@/lib/mapsite-service";
import { listMapSiteAdditionalPins } from "@/lib/talispros/mapsite-additional-pins-service";
import { personalHomeMapsiteHref } from "@/lib/talispros/personal-home-page";
import {
  PERSONAL_HOME_LIMITS,
  cleanPersonalHomeText,
  normalizePersonalHomeButtons,
  normalizePersonalHomeSideMedia,
  personalHomePath,
  type PersonalHomeButtonContext,
  type PersonalHomeContent,
  type PersonalHomeSideMedia,
} from "@/lib/talispros/personal-home";
import { stripWriteUpHtml } from "@/lib/talispros/write-up-format";
import {
  findMapSiteIdentityByFastCode,
  loadPersonalHomeContent,
  resetPersonalHomeContent,
  savePersonalHomeContent,
} from "@/lib/talispros/personal-home-service";
import { canEditPersonalHome } from "@/lib/talispros/personal-home-page";
import {
  invalidPersonalHomePinShortcuts,
  keptPersonalHomeButtons,
  normalizePersonalHomePinShortcuts,
  type PersonalHomePinOption,
} from "@/lib/talispros/personal-home-pin-shortcuts";

export type PersonalHomeActionError = "auth" | "buttons" | "photo" | "media" | "save";

export type PersonalHomeActionResult =
  | { ok: true; content: PersonalHomeContent | null }
  | { ok: false; error: PersonalHomeActionError; invalidButtons?: number[] };

/** The Mapsite's PINs with the same names the editor's PIN picker shows. */
async function buttonContext(
  mapsiteId: string,
  fastCode: string,
): Promise<{ context: PersonalHomeButtonContext; pins: PersonalHomePinOption[] }> {
  const view = await getMapSiteByFastCode(fastCode).catch(() => null);
  const extra = await listMapSiteAdditionalPins(mapsiteId).catch(() => []);
  const pins: PersonalHomePinOption[] = [
    {
      id: mapsiteId,
      label: view?.propertyTitle?.trim() || view?.propertyAddress?.trim() || "Home PIN",
    },
    ...extra.map((pin) => ({ id: pin.id, label: pin.label.trim() || "PIN" })),
  ];
  return {
    pins,
    context: {
    mapsiteHref: view ? await personalHomeMapsiteHref(view) : personalHomePath(fastCode),
    bookshelfHref: `/talisbooks/fast/${encodeURIComponent(fastCode)}`,
    tebHref: view?.tebUrl?.trim() || null,
    pinIds: [mapsiteId, ...extra.map((pin) => pin.id)],
    },
  };
}

async function authorize(fastCode: string) {
  const code = fastCode?.trim().toLowerCase() || "";
  if (!code || !(await canEditPersonalHome(code))) return null;
  const identity = await findMapSiteIdentityByFastCode(code);
  if (!identity || identity.isDemonstration) return null;
  return identity;
}

/** Owner-only save of the personal home page (photo, write-up, buttons). */
export async function savePersonalHomeAction(input: {
  fastCode: string;
  imageUrl?: string | null;
  kicker?: string | null;
  headline?: string | null;
  contactName?: string | null;
  contactPhone?: string | null;
  contactEmail?: string | null;
  writeUp?: string | null;
  /** PIN shortcuts chosen in the editor. */
  buttons?: Array<{ label?: string; href?: string; kind?: string; pinId?: string }> | null;
  sideMedia?: PersonalHomeSideMedia | null;
}): Promise<PersonalHomeActionResult> {
  const identity = await authorize(input.fastCode);
  if (!identity) return { ok: false, error: "auth" };
  const { context, pins } = await buttonContext(identity.id, identity.fastCode);

  const imageUrl = input.imageUrl?.trim() || null;
  if (imageUrl && !isAllowedOwnerImageUrl(imageUrl, process.env.NEXT_PUBLIC_SUPABASE_URL)) {
    return { ok: false, error: "photo" };
  }

  // The editor sends only PIN shortcuts. Older saved buttons that the editor
  // no longer manages (TEB, web links, saved copies of the defaults) stay
  // stored as they were.
  const rawButtons = Array.isArray(input.buttons) ? input.buttons : [];
  const invalidButtons = invalidPersonalHomePinShortcuts(rawButtons, pins, context);
  if (invalidButtons.length) {
    return { ok: false, error: "buttons", invalidButtons };
  }
  const previous = await loadPersonalHomeContent(identity.fastCode);
  const kept = keptPersonalHomeButtons(normalizePersonalHomeButtons(previous.buttons));
  const shortcuts = normalizePersonalHomePinShortcuts(rawButtons, pins, context);

  const sideMedia = normalizePersonalHomeSideMedia(input.sideMedia);
  if (input.sideMedia && !sideMedia) return { ok: false, error: "media" };
  if (
    sideMedia &&
    sideMedia.kind !== "embed" &&
    !isAllowedOwnerImageUrl(sideMedia.url, process.env.NEXT_PUBLIC_SUPABASE_URL)
  ) {
    return { ok: false, error: "media" };
  }

  const result = await savePersonalHomeContent({
    mapsiteId: identity.id,
    fastCode: identity.fastCode,
    imageUrl,
    kicker: cleanPersonalHomeText(input.kicker, PERSONAL_HOME_LIMITS.kicker),
    headline: cleanPersonalHomeText(input.headline, PERSONAL_HOME_LIMITS.headline),
    contactName: cleanPersonalHomeText(input.contactName, PERSONAL_HOME_LIMITS.contactName),
    contactPhone: cleanPersonalHomeText(input.contactPhone, PERSONAL_HOME_LIMITS.contactPhone),
    contactEmail: cleanPersonalHomeText(input.contactEmail, PERSONAL_HOME_LIMITS.contactEmail),
    writeUp: cleanPersonalHomeText(
      typeof input.writeUp === "string" ? stripWriteUpHtml(input.writeUp) : input.writeUp,
      PERSONAL_HOME_LIMITS.writeUp,
      { multiline: true },
    ),
    buttons: [...kept, ...shortcuts],
    sideMedia,
  });
  if (result.error === "media") return { ok: false, error: "media" };
  if (result.error || !result.content) return { ok: false, error: "save" };

  const code = identity.fastCode.trim().toLowerCase();
  revalidatePath(personalHomePath(identity.fastCode));
  revalidatePath(`/${encodeURIComponent(code)}`);
  revalidatePath(`/map/${encodeURIComponent(code)}`);
  return { ok: true, content: result.content };
}

/** Owner-only: drop saved content so the Mapsite defaults show again. */
export async function resetPersonalHomeAction(input: {
  fastCode: string;
}): Promise<PersonalHomeActionResult> {
  const identity = await authorize(input.fastCode);
  if (!identity) return { ok: false, error: "auth" };
  const result = await resetPersonalHomeContent(identity.id);
  if (!result.ok) return { ok: false, error: "save" };
  const code = identity.fastCode.trim().toLowerCase();
  revalidatePath(personalHomePath(identity.fastCode));
  revalidatePath(`/${encodeURIComponent(code)}`);
  revalidatePath(`/map/${encodeURIComponent(code)}`);
  return { ok: true, content: null };
}
