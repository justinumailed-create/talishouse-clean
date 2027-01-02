/** Canonical public origin for emailed links. Never a Vercel deployment host. */
export const CANONICAL_SITE_ORIGIN = "https://www.tsplits.com";

function hostnameOf(value: string): string | null {
  try {
    return new URL(value).hostname.toLowerCase();
  } catch {
    return null;
  }
}

export function isDeploymentSiteHost(value: string): boolean {
  const host = hostnameOf(value);
  if (!host) return true;
  return host === "vercel.app" || host.endsWith(".vercel.app");
}

/**
 * Origin for absolute links in email. Uses NEXT_PUBLIC_SITE_URL when it is a
 * real public site URL. Falls back to https://www.tsplits.com. Never uses
 * VERCEL_URL or a *.vercel.app deployment host.
 */
export function canonicalSiteOrigin(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, "") || "";
  if (configured && !isDeploymentSiteHost(configured)) {
    return configured;
  }
  if (process.env.NODE_ENV !== "production" && !process.env.VERCEL) {
    return configured || "http://localhost:3000";
  }
  return CANONICAL_SITE_ORIGIN;
}
