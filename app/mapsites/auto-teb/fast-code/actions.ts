"use server";

import { setMapSiteOwnerSession } from "@/lib/mapsite-edit-auth";
import { getMapSiteByFastCode } from "@/lib/mapsite-service";
import {
  autoTebClaimTokenMatches,
} from "@/lib/talispros/auto-teb-claim";
import {
  autoTebBookshelfPath,
} from "@/lib/talispros/auto-teb-fast-code";
import {
  canOpenAutoTebBookshelfWithoutMapsite,
  insertReservedAutoTebFastCode,
  lookupReservedAutoTebFastCode,
} from "@/lib/talispros/auto-teb-fast-code-server";
import {
  getAdminNotification,
  updateAdminNotificationMetadata,
} from "@/lib/talispros/admin-notifications";
import { checkRegisterPinAction } from "@/app/register/pin-form-actions";
import { generateFastCode } from "@/services/fast-code.service";
import { isIssuedFastCode } from "@/lib/talispros/fast-code-shape";
import { connectedBookshelfPath } from "@/lib/talisbooks/bookshelf/lock";

export type AutoTebFastCodeCheckResult =
  | {
      ok: true;
      requested: string;
      fastCode: string;
      available: boolean;
    }
  | { ok: false; error: "name" | "noneLeft" | "unavailable" | "failed" };

export type AutoTebFastCodeAssignResult =
  | { ok: true; fastCode: string; href: string }
  | { ok: false; error: "name" | "noneLeft" | "unavailable" | "failed" | "taken" };

export type AutoTebFastCodeOpenResult =
  | { ok: true; fastCode: string; href: string }
  | { ok: false; error: "fastCode" | "fastCodeNotFound" | "unavailable" | "failed" };

/** Reuse the Register PIN FAST Code check. Read-only. */
export async function checkAutoTebFastCodeAction(input: {
  firstName?: string | null;
  lastName?: string | null;
  middleName?: string | null;
}): Promise<AutoTebFastCodeCheckResult> {
  const result = await checkRegisterPinAction({
    firstName: String(input.firstName ?? ""),
    lastName: String(input.lastName ?? ""),
    middleName: input.middleName ?? null,
  });
  if (!result.ok) {
    if (result.error === "name" || result.error === "noneLeft" || result.error === "unavailable") {
      return { ok: false, error: result.error };
    }
    return { ok: false, error: "failed" };
  }
  return {
    ok: true,
    requested: result.requested,
    fastCode: result.fastCode,
    available: result.available,
  };
}

async function bindAutoTebRequestToFastCode(input: {
  requestId?: string | null;
  claimToken?: string | null;
  fastCode: string;
}): Promise<void> {
  const requestId = String(input.requestId ?? "").trim();
  const claimToken = String(input.claimToken ?? "").trim();
  if (!requestId || !claimToken) return;

  const loaded = await getAdminNotification(requestId);
  if (!loaded.ok || !loaded.notification || loaded.notification.type !== "auto_teb_request") {
    return;
  }
  if (!autoTebClaimTokenMatches(claimToken, loaded.notification.metadata.claimHash)) {
    return;
  }
  await updateAdminNotificationMetadata(requestId, {
    ...loaded.notification.metadata,
    fastCode: input.fastCode,
  });
}

/**
 * Reserve the next free FAST Code for this name. No Mapsite setup and no payment.
 * The finished Auto TEB then stands on that code's bookshelf.
 */
export async function assignAutoTebFastCodeAction(input: {
  firstName?: string | null;
  lastName?: string | null;
  middleName?: string | null;
  requestId?: string | null;
  claimToken?: string | null;
}): Promise<AutoTebFastCodeAssignResult> {
  const firstName = String(input.firstName ?? "").trim();
  const lastName = String(input.lastName ?? "").trim();
  if (!firstName || !lastName) return { ok: false, error: "name" };

  try {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const fastCode = await generateFastCode({
        firstName,
        lastName,
        middleName: input.middleName ?? null,
      });
      const reserved = await insertReservedAutoTebFastCode(fastCode);
      if (reserved.ok) {
        await bindAutoTebRequestToFastCode({
          requestId: input.requestId,
          claimToken: input.claimToken,
          fastCode: reserved.code,
        });
        await setMapSiteOwnerSession(reserved.code);
        return {
          ok: true,
          fastCode: reserved.code,
          href: autoTebBookshelfPath(reserved.code),
        };
      }
      if (reserved.reason === "unavailable") return { ok: false, error: "unavailable" };
      if (reserved.reason !== "taken") return { ok: false, error: "failed" };
    }
    return { ok: false, error: "taken" };
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (/initials|first and last name|letters/i.test(message)) {
      return { ok: false, error: "name" };
    }
    if (/No available FAST Code/i.test(message)) {
      return { ok: false, error: "noneLeft" };
    }
    console.error("[auto-teb-fast-code] assign failed:", error);
    return { ok: false, error: "failed" };
  }
}

/**
 * Open a FAST Code from another browser. Reserved Auto TEB codes and existing
 * Mapsite codes both open the connected bookshelf.
 */
export async function openAutoTebFastCodeAction(input: {
  fastCode?: string | null;
}): Promise<AutoTebFastCodeOpenResult> {
  const fastCode = String(input.fastCode ?? "")
    .trim()
    .toLowerCase()
    .replace(/^\/+|\/+$/g, "");
  if (!isIssuedFastCode(fastCode) && !/^[a-z0-9-]{2,40}$/.test(fastCode)) {
    return { ok: false, error: "fastCode" };
  }

  try {
    const mapsite = await getMapSiteByFastCode(fastCode).catch(() => null);
    if (mapsite) {
      const resolved = (mapsite.fastCode || fastCode).trim().toLowerCase();
      await setMapSiteOwnerSession(resolved);
      return { ok: true, fastCode: resolved, href: connectedBookshelfPath(resolved) };
    }

    const reserved = await lookupReservedAutoTebFastCode(fastCode);
    if (reserved || (await canOpenAutoTebBookshelfWithoutMapsite(fastCode))) {
      const resolved = reserved?.code ?? fastCode;
      await setMapSiteOwnerSession(resolved);
      return { ok: true, fastCode: resolved, href: autoTebBookshelfPath(resolved) };
    }

    return { ok: false, error: "fastCodeNotFound" };
  } catch (error) {
    console.error("[auto-teb-fast-code] open failed:", error);
    return { ok: false, error: "failed" };
  }
}
