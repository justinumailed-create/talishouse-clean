import "server-only";
import { headers } from "next/headers";
import {
  parsePublicSiteHost,
  publicSiteOrigin,
  wwwSiteOrigin,
  type PublicSiteHost,
} from "@/lib/public-site/host";

export type PublicSiteContext = {
  host: PublicSiteHost;
  /** True when the request host is exactly this FAST Code's public site. */
  code: string;
  /** Same-origin protocol for absolute links built from the host. */
  protocol: string;
  wwwOrigin: string;
  originFor: (code: string) => string;
};

/**
 * Public-site context when this request is on <code>.<base domain> and the page
 * being rendered is for that same FAST Code; null everywhere else (www, other
 * hosts, and a code that does not match the host). Derived from the Host
 * header itself, so it cannot be switched on by a request header.
 */
export async function getPublicSiteContext(
  pageFastCode: string,
): Promise<PublicSiteContext | null> {
  const h = await headers();
  const host = parsePublicSiteHost(h.get("x-forwarded-host") ?? h.get("host"));
  if (!host || host.code !== pageFastCode.trim().toLowerCase()) return null;
  const protocol = h.get("x-forwarded-proto")?.split(",")[0]?.trim() || (host.baseDomain === "localhost" ? "http" : "https");
  return {
    host,
    code: host.code,
    protocol,
    wwwOrigin: wwwSiteOrigin(host, protocol),
    originFor: (code) => publicSiteOrigin(host, code, protocol),
  };
}

/** Host-only check (no page code), for the shared not-found page. */
export async function getPublicSiteHost(): Promise<{ host: PublicSiteHost; wwwOrigin: string } | null> {
  const h = await headers();
  const host = parsePublicSiteHost(h.get("x-forwarded-host") ?? h.get("host"));
  if (!host) return null;
  const protocol = h.get("x-forwarded-proto")?.split(",")[0]?.trim() || (host.baseDomain === "localhost" ? "http" : "https");
  return { host, wwwOrigin: wwwSiteOrigin(host, protocol) };
}
