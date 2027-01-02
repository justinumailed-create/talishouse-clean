import { cookies } from "next/headers";
import { getAdminSessionAccount } from "./admin-auth";
import { accountHasAdminScope, type AdminAccount, type AdminScope } from "./admin-constants";
import {
  MAPSITE_OWNER_COOKIE,
  MAPSITE_ROOT_ACCOUNT_COOKIE,
} from "./mapsite-account-session";
import { hasCompletedMapSiteActivationPayment } from "./talispros/mapsite-payment";
import { logAgentAudit } from "./agent-admins";
import {
  clearFastCodeAccountSession,
  readFastCodeAccountSession,
  readReadyFastCodeAccountSession,
} from "./fast-code-account-auth/session";

export async function getMapSiteOwnerSession(): Promise<string | null> {
  const session = await readReadyFastCodeAccountSession();
  return session?.fastCode ?? null;
}

export async function getRegisteredMapSiteFastCode(): Promise<string | null> {
  const session = await readReadyFastCodeAccountSession();
  return session?.fastCode ?? null;
}

function normalizeFastCode(fastCode: string): string {
  return fastCode.trim().toLowerCase();
}

/** FAST-code admin (Global Admin or grant) with the Mapsites permission: may manage any Mapsite. */
export async function isMapSiteAdmin(): Promise<boolean> {
  const account = await getAdminSessionAccount();
  return Boolean(account) && account?.access !== "agent" && accountHasAdminScope(account, "mapsites");
}

/**
 * Agent Admin holding `scope` (default `mapsites`) for this FAST code. When the
 * agent has assigned Mapsites, only those FAST codes qualify; empty means all.
 */
export function agentCanEditMapSite(
  account: AdminAccount | null | undefined,
  fastCode: string,
  scope: AdminScope = "mapsites",
): boolean {
  if (!account || account.access !== "agent") return false;
  if (!accountHasAdminScope(account, scope)) return false;
  const assigned = account.assignedMapSites ?? [];
  if (assigned.length === 0) return true;
  return assigned.includes(normalizeFastCode(fastCode));
}

export async function canEditMapSite(fastCode: string): Promise<boolean> {
  if (await isMapSiteAdmin()) return true;
  if (agentCanEditMapSite(await getAdminSessionAccount(), fastCode)) return true;
  const { isPublicSystemFastCode } = await import("@/lib/talispros/system-fast-code-access");
  if (await isPublicSystemFastCode(fastCode)) return false;
  const state = await getMapSiteEditToolbarState(fastCode);
  if (!state.isOwner) return false;
  return hasCompletedMapSiteActivationPayment({
    fastCode,
    reconcileFromStripe: true,
  });
}

async function canOwnerManage(fastCode: string): Promise<boolean> {
  const { isPublicSystemFastCode } = await import("@/lib/talispros/system-fast-code-access");
  if (await isPublicSystemFastCode(fastCode)) return false;
  const state = await getMapSiteEditToolbarState(fastCode);
  if (!state.isOwner) return false;
  return hasCompletedMapSiteActivationPayment({ fastCode, reconcileFromStripe: true });
}

/** Ebook create/upload/attach: Global Admin, agent with `ebooks`, or paid owner. */
export async function canManageMapSiteEbooks(fastCode: string): Promise<boolean> {
  if (await isMapSiteAdmin()) return true;
  const account = await getAdminSessionAccount();
  if (agentCanEditMapSite(account, fastCode, "ebooks")) return true;
  if (agentCanEditMapSite(account, fastCode, "mapsites")) return true;
  return canOwnerManage(fastCode);
}

export async function requireMapSiteEbookAccess(fastCode: string): Promise<void> {
  if (!(await canManageMapSiteEbooks(fastCode))) {
    throw new Error("Unauthorized");
  }
  await logAgentMapSiteWork(fastCode, "agent.ebook.edit");
}

/** Activity log for Agent Admin write access (superadmins/owners are not logged here). */
async function logAgentMapSiteWork(fastCode: string, action: string): Promise<void> {
  if (await isMapSiteAdmin()) return;
  const account = await getAdminSessionAccount();
  if (!account || account.access !== "agent" || !account.agentId) return;
  await logAgentAudit(account.agentId, action, `${account.name} (${account.fastCode}) [agent:${account.agentId}]`, {
    fast_code: normalizeFastCode(fastCode),
  });
}

/** PIN placement: Global Admin, agent with `pins`, or paid owner. */
export async function canManageMapSitePins(fastCode: string): Promise<boolean> {
  if (await isMapSiteAdmin()) return true;
  if (agentCanEditMapSite(await getAdminSessionAccount(), fastCode, "pins")) return true;
  return canOwnerManage(fastCode);
}

export async function requireMapSiteEditAccess(fastCode: string): Promise<void> {
  if (!(await canEditMapSite(fastCode))) {
    throw new Error("Unauthorized");
  }
  await logAgentMapSiteWork(fastCode, "agent.mapsite.edit");
}

/**
 * FAST Code alone no longer grants an owner session. Callers that used to
 * stamp owner cookies after a code lookup must send the holder through
 * password login instead.
 */
export async function setMapSiteOwnerSession(fastCode: string): Promise<void> {
  void fastCode;
}

/**
 * Payment return no longer grants dashboard access. The owner signs in with
 * the FAST Code password session.
 */
export async function establishPaidMapSiteBrowserSession(
  fastCode: string,
): Promise<void> {
  void fastCode;
}


/** Clear the password session and any leftover FAST-Code-only cookies. */
export async function clearMapSiteBrowserSession(): Promise<void> {
  await clearFastCodeAccountSession();
  const cookieStore = await cookies();
  cookieStore.delete(MAPSITE_OWNER_COOKIE);
  cookieStore.delete(MAPSITE_ROOT_ACCOUNT_COOKIE);
}

/**
 * Drop owner/root cookies only when they name this FAST Code.
 * Server Action or Route Handler only — a Server Component must not call this.
 * A session for a different code is left alone.
 */
export async function clearMapSiteBrowserSessionForCode(fastCode: string): Promise<void> {
  const code = normalizeFastCode(fastCode);
  if (!code) return;
  const session = await readFastCodeAccountSession();
  if (session?.fastCode === code) {
    await clearFastCodeAccountSession();
  }
  const cookieStore = await cookies();
  const owner = cookieStore.get(MAPSITE_OWNER_COOKIE)?.value?.trim().toLowerCase() ?? "";
  const root = cookieStore.get(MAPSITE_ROOT_ACCOUNT_COOKIE)?.value?.trim().toLowerCase() ?? "";
  if (owner === code) cookieStore.delete(MAPSITE_OWNER_COOKIE);
  if (root === code) cookieStore.delete(MAPSITE_ROOT_ACCOUNT_COOKIE);
}

export interface MapSiteEditToolbarState {
  isAdmin: boolean;
  isOwner: boolean;
  showToolbar: boolean;
}

export async function getMapSiteEditToolbarState(
  fastCode: string
): Promise<MapSiteEditToolbarState> {
  const account = await getAdminSessionAccount();
  // Agents holding a Mapsite privilege for this code get the edit toolbar;
  // destructive/pricing actions stay server-side restricted to Global Admin.
  const isAdmin =
    (await isMapSiteAdmin()) ||
    (["mapsites", "ebooks", "pins"] as const).some((scope) =>
      agentCanEditMapSite(account, fastCode, scope),
    );
  const ownerSession = await getMapSiteOwnerSession();
  const target = normalizeFastCode(fastCode);
  const hasPasswordSession = ownerSession === target;

  // A leftover FAST-Code-only cookie is never an owner claim. Public system
  // codes stay public even when a password session names that code.
  let publicSystem = false;
  if (!isAdmin && hasPasswordSession) {
    const { isPublicSystemFastCode } = await import("@/lib/talispros/system-fast-code-access");
    publicSystem = await isPublicSystemFastCode(target, { registeredOwner: false });
  }
  const isOwner = hasPasswordSession && !publicSystem;

  return {
    isAdmin,
    isOwner,
    showToolbar: isAdmin || isOwner,
  };
}

/** True when the current browser session belongs to this Mapsite owner. */
export async function isOwnMapSite(fastCode: string | null | undefined): Promise<boolean> {
  const code = fastCode?.trim();
  if (!code) return false;
  const state = await getMapSiteEditToolbarState(code);
  return state.isOwner;
}
