/**
 * Public FAST Code sites: <code>.tsplits.com (rm22.tsplits.com, dc06.tsplits.com).
 *
 * Pure helpers, safe for middleware (no server-only imports). A request whose
 * host is "<fast code>.<base domain>" is served as that account's clean public
 * site: the existing home page and Mapsite, without the Tsplits™ navbar and
 * without any owner/admin UI. Admin stays on www.
 */
import { isShortHomeFastCode } from "@/lib/talispros/fast-code-shape";

/** Base domains a public FAST Code site can live under. localhost is for local preview only. */
export const DEFAULT_PUBLIC_SITE_BASE_DOMAINS_PRODUCTION = ["tsplits.com"] as const;
export const DEFAULT_PUBLIC_SITE_BASE_DOMAINS_DEV = ["tsplits.com", "localhost"] as const;

/** Reads PUBLIC_SITE_BASE_DOMAINS (comma separated), e.g. "tsplits.com,localhost". */
export function publicSiteBaseDomains(
  env: { PUBLIC_SITE_BASE_DOMAINS?: string; NODE_ENV?: string } = process.env,
): string[] {
  const raw = env.PUBLIC_SITE_BASE_DOMAINS?.trim();
  if (raw) {
    return raw
      .split(",")
      .map((d) => d.trim().toLowerCase().replace(/^\.+/, ""))
      .filter(Boolean);
  }
  return [
    ...(env.NODE_ENV === "production"
      ? DEFAULT_PUBLIC_SITE_BASE_DOMAINS_PRODUCTION
      : DEFAULT_PUBLIC_SITE_BASE_DOMAINS_DEV),
  ];
}

export type PublicSiteHost = {
  /** Lower-case FAST Code taken from the subdomain. */
  code: string;
  /** Base domain that matched, e.g. "tsplits.com" or "localhost". */
  baseDomain: string;
  /** Port including the colon (":3000") or "" when the host has none. */
  port: string;
};

/**
 * "rm22.tsplits.com" → { code: "rm22" }. Returns null for www, the bare base
 * domain, nested subdomains, labels that are not an issued FAST Code shape, and
 * any host outside the base domains.
 */
export function parsePublicSiteHost(
  host: string | null | undefined,
  baseDomains: readonly string[] = publicSiteBaseDomains(),
): PublicSiteHost | null {
  const raw = host?.trim().toLowerCase();
  if (!raw) return null;
  const match = /^([^:]+)(:\d+)?$/.exec(raw);
  if (!match) return null;
  const name = match[1].replace(/\.$/, "");
  const port = match[2] ?? "";
  for (const baseDomain of baseDomains) {
    const suffix = "." + baseDomain;
    if (!name.endsWith(suffix)) continue;
    const label = name.slice(0, -suffix.length);
    if (!label || label.includes(".") || label === "www") continue;
    if (!isShortHomeFastCode(label)) continue;
    return { code: label, baseDomain, port };
  }
  return null;
}

/**
 * Public routes on a FAST Code host: path on the subdomain → internal route.
 * Add a line here for a future page, for example "/book" for the weekly
 * listings eBook. Any path not listed passes through unchanged.
 */
export const PUBLIC_SITE_ROUTES: ReadonlyArray<{
  path: string;
  to: (code: string) => string;
}> = [
  { path: "/", to: (code) => "/home/" + code },
  { path: "/map", to: (code) => "/map/" + code },
  { path: "/teb", to: (code) => "/talisbooks/teb/" + code },
];

/** Internal route a public-host path rewrites to, or null when it passes through. */
export function publicSiteRewritePath(pathname: string, code: string): string | null {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  const route = PUBLIC_SITE_ROUTES.find((r) => r.path === path);
  if (route) return route.to(code.toLowerCase());
  const pin = /^\/pin\/([^/]+)$/.exec(path);
  if (pin) return `/mapsite/${code.toLowerCase()}/pin/${pin[1]}`;
  return null;
}

/** Subdomain path for an internal route, or null when it has no public path. */
export function publicSitePathFor(internalPath: string, code: string): string | null {
  const c = code.toLowerCase();
  const route = PUBLIC_SITE_ROUTES.find((r) => r.to(c) === internalPath);
  return route ? route.path : null;
}

/** Origin of another FAST Code's public site on the same base domain, e.g. https://dc06.tsplits.com. */
export function publicSiteOrigin(host: PublicSiteHost, code: string, protocol = "https"): string {
  return protocol + "://" + code.toLowerCase() + "." + host.baseDomain + host.port;
}

/** Origin of the main (admin, www) site for a public host. localhost has no www. */
export function wwwSiteOrigin(host: PublicSiteHost, protocol = "https"): string {
  if (host.baseDomain === "localhost") return protocol + "://localhost" + host.port;
  return protocol + "://www." + host.baseDomain + host.port;
}
