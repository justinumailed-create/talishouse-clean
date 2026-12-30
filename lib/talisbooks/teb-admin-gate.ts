/**
 * Per-TEB admin gate. Off unless talisbooks_books.settings.requireAdmin is true.
 * When on, only a signed-in Tsplits™ admin session may open the book.
 * The admin gate takes priority over the NDA gate.
 */

export const TEB_ADMIN_SETTING_KEY = "requireAdmin";

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

/** True only when settings.requireAdmin is boolean true. Missing or false stays off. */
export function bookRequiresAdmin(settings: unknown): boolean {
  return record(settings)[TEB_ADMIN_SETTING_KEY] === true;
}

export function withRequireAdmin(
  settings: unknown,
  requireAdmin: boolean,
): Record<string, unknown> {
  return { ...record(settings), [TEB_ADMIN_SETTING_KEY]: requireAdmin };
}

export type TebAccessDecision = "open" | "admin-gate" | "nda-gate";

/**
 * Pure gate order: admin-only first, then NDA. NDA cookies never open an
 * admin-only book. Turning requireAdmin off restores the NDA rules unchanged.
 */
export function decideTebAccess(input: {
  requireAdmin?: boolean;
  requireNda?: boolean;
  hasAdminSession?: boolean;
  maySkipNda?: boolean;
  hasSignedNda?: boolean;
}): TebAccessDecision {
  if (input.requireAdmin) {
    return input.hasAdminSession ? "open" : "admin-gate";
  }
  if (!input.requireNda) return "open";
  if (input.maySkipNda || input.hasSignedNda) return "open";
  return "nda-gate";
}

const MAX_NEXT_LENGTH = 2048;

/**
 * Safe internal path for `/admin/login?next=`. Relative, same-origin only.
 * Rejects protocol-relative URLs, backslashes, and encoded traversal.
 */
export function safeAdminLoginNextPath(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const value = raw.trim();
  if (!value || value.length > MAX_NEXT_LENGTH) return null;
  if (!value.startsWith("/") || value.startsWith("//")) return null;
  if (/[\\\u0000-\u001f\u007f]/.test(value)) return null;
  if (value.includes("://") || value.includes("..")) return null;
  let url: URL;
  try {
    url = new URL(value, "https://admin-login-next.invalid");
  } catch {
    return null;
  }
  if (url.origin !== "https://admin-login-next.invalid") return null;
  let decoded: string;
  try {
    decoded = decodeURIComponent(url.pathname);
  } catch {
    return null;
  }
  if (decoded.includes("..") || decoded.includes("\\") || decoded.includes("//")) {
    return null;
  }
  if (!decoded.startsWith("/") || decoded.startsWith("//")) return null;
  if (decoded === "/admin/login" || decoded.startsWith("/admin/login/")) return null;
  return `${url.pathname}${url.search}${url.hash}`;
}

export function adminLoginPathWithNext(returnTo?: string | null): string {
  const safe = safeAdminLoginNextPath(returnTo);
  return safe ? `/admin/login?next=${encodeURIComponent(safe)}` : "/admin/login";
}

export function adminLoginNextFromSearchParams(
  params: Record<string, string | string[] | undefined> | undefined,
): string | null {
  const raw = params?.next;
  return safeAdminLoginNextPath(Array.isArray(raw) ? raw[0] : raw);
}
