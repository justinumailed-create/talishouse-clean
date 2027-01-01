import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { ADMIN_SESSION_COOKIE, AGENT_SESSION_COOKIE } from "@/lib/admin-constants";
import {
  ADMIN_PATHNAME_HEADER,
  resolveAdminRequestGate,
} from "@/lib/admin-request-gate";
import { isAdminAppPath, isPublicAdminPath } from "@/lib/admin-paths";
import {
  ADMIN_ACTIVITY_COOKIE,
  ADMIN_IDLE_LOGIN_PATH,
  adminActivityCookieOptions,
} from "@/lib/admin-idle";
import {
  localeFromRequestUrl,
  persistLocaleCookie,
  withLocaleRequestHeader,
} from "@/lib/i18n/middleware";
import {
  DEMO_MAPSITE_PUBLIC_PATH,
  isRetiredDemoMapSitePath,
} from "@/lib/talispros/demo-mapsite-paths";
import { isShortHomeFastCode } from "@/lib/talispros/fast-code-shape";
import { isStandaloneGuidePath } from "@/lib/talispros/guide-pages";
import { viewerSlugFromTebUrl } from "@/lib/talispros/fast-code-teb";
import {
  parsePublicSiteHost,
  publicSiteRewritePath,
  wwwSiteOrigin,
} from "@/lib/public-site/host";

const PUBLIC_ROUTES = ["/business-office/apply"];

function isBusinessOfficePath(path: string) {
  return path === "/business-office" || path.startsWith("/business-office/");
}

async function fastCodeHasMainTeb(fastCode: string): Promise<boolean | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  try {
    const endpoint = `${url}/rest/v1/mapsites?fast_code=ilike.${encodeURIComponent(fastCode)}&select=teb_url&limit=1`;
    const response = await fetch(endpoint, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
    });
    if (!response.ok) return null;
    const rows = (await response.json()) as Array<{ teb_url?: string | null }>;
    return Boolean(viewerSlugFromTebUrl(rows[0]?.teb_url));
  } catch {
    return null;
  }
}

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  // `?lang=de|en` — crawlable German alternates without a /[locale] segment.
  const locale = localeFromRequestUrl(request.nextUrl);

  // <fast code>.tsplits.com: clean public site for one FAST Code account.
  // Never matches www or any other host, so those requests behave as before.
  const publicHost = parsePublicSiteHost(
    request.headers.get("x-forwarded-host") ?? request.headers.get("host"),
  );
  if (publicHost) {
    const protocol = publicHost.baseDomain === "localhost" ? "http" : "https";
    // Admin stays on the main site.
    if (isAdminAppPath(path)) {
      const to = wwwSiteOrigin(publicHost, protocol) + path + request.nextUrl.search;
      return persistLocaleCookie(NextResponse.redirect(to), locale);
    }
    const target = publicSiteRewritePath(path, publicHost.code);
    if (target) {
      const url = request.nextUrl.clone();
      url.pathname = target;
      const requestHeaders = withLocaleRequestHeader(new Headers(request.headers), locale);
      return persistLocaleCookie(
        NextResponse.rewrite(url, { request: { headers: requestHeaders } }),
        locale,
      );
    }
  }

  // Shared bot pages stay English and do not rewrite the site language cookie.
  if (isStandaloneGuidePath(path)) {
    const requestHeaders = withLocaleRequestHeader(new Headers(request.headers), "en");
    return NextResponse.next({
      request: { headers: requestHeaders },
    });
  }

  const shortCode = path.split("/").filter(Boolean);
  if (shortCode.length === 1 && isShortHomeFastCode(shortCode[0])) {
    const url = request.nextUrl.clone();
    url.pathname = `/home/${shortCode[0].toLowerCase()}`;
    return persistLocaleCookie(NextResponse.rewrite(url), locale);
  }
  if (
    shortCode.length === 2 &&
    shortCode[1]?.toLowerCase() === "teb" &&
    isShortHomeFastCode(shortCode[0])
  ) {
    const hasTeb = await fastCodeHasMainTeb(shortCode[0].toLowerCase());
    if (hasTeb === false) {
      const missing = request.nextUrl.clone();
      missing.pathname = "/teb-not-found";
      return persistLocaleCookie(NextResponse.rewrite(missing), locale);
    }
    const url = request.nextUrl.clone();
    url.pathname = `/talisbooks/teb/${shortCode[0].toLowerCase()}`;
    return persistLocaleCookie(NextResponse.rewrite(url), locale);
  }

  // Retired builder URL. 301 (not 308) and the query string stays on the clone.
  if (isRetiredDemoMapSitePath(path)) {
    const url = request.nextUrl.clone();
    url.pathname = DEMO_MAPSITE_PUBLIC_PATH;
    return persistLocaleCookie(NextResponse.redirect(url, 301), locale);
  }

  if (isAdminAppPath(path)) {
    // Admin idle cap (Global / granted FAST-code admins): no recent activity
    // cookie → end the admin session server-side and show the idle notice.
    const adminSession = request.cookies.get(ADMIN_SESSION_COOKIE)?.value;
    const adminActive = Boolean(request.cookies.get(ADMIN_ACTIVITY_COOKIE)?.value);
    if (adminSession && !adminActive && !isPublicAdminPath(path)) {
      const res = NextResponse.redirect(new URL(ADMIN_IDLE_LOGIN_PATH, request.url));
      res.cookies.set(ADMIN_SESSION_COOKIE, "", adminActivityCookieOptions(0));
      return persistLocaleCookie(res, locale);
    }

    const gate = resolveAdminRequestGate({
      pathname: path,
      adminSessionCookie: request.cookies.get(ADMIN_SESSION_COOKIE)?.value,
      agentSessionCookie: request.cookies.get(AGENT_SESSION_COOKIE)?.value,
      search: request.nextUrl.search,
    });

    if (gate.action === "redirect") {
      return persistLocaleCookie(
        NextResponse.redirect(new URL(gate.to, request.url)),
        locale,
      );
    }

    const requestHeaders = withLocaleRequestHeader(new Headers(request.headers), locale);
    requestHeaders.set(ADMIN_PATHNAME_HEADER, path);
    const res = NextResponse.next({
      request: { headers: requestHeaders },
    });
    // Every /admin request by an active admin slides the idle cap forward.
    if (adminSession && adminActive) {
      res.cookies.set(ADMIN_ACTIVITY_COOKIE, "1", adminActivityCookieOptions());
    }
    return persistLocaleCookie(res, locale);
  }

  if (isBusinessOfficePath(path) && !PUBLIC_ROUTES.includes(path)) {
    const authCookie = request.cookies.get("auth");

    if (!authCookie) {
      return persistLocaleCookie(
        NextResponse.redirect(new URL("/", request.url)),
        locale,
      );
    }
  }

  if (!locale) return NextResponse.next();

  return persistLocaleCookie(
    NextResponse.next({
      request: { headers: withLocaleRequestHeader(new Headers(request.headers), locale) },
    }),
    locale,
  );
}

export const config = {
  matcher: [
    "/talispros/demo-mapsite",
    "/talispros/demo-mapsite/",
    "/business-office/:path*",
    "/admin",
    "/admin/:path*",
    // Short client FAST Code links (/dc06 → /home/dc06), including case variants.
    "/:fastCode([a-zA-Z]{2,3}[0-9]{2})",
    "/:fastCode([a-zA-Z]{2,3}[0-9]{2})/teb",
    "/:fastCode([a-zA-Z]{2,3}[0-9]{2})/teb/",
    "/lrg1",
    "/LRG1",
    "/lrg1/teb",
    "/LRG1/teb",
    // Public FAST Code sites (<code>.<base domain>). The handler re-checks the
    // host against PUBLIC_SITE_BASE_DOMAINS, so this only has to be a cheap filter.
    {
      source: "/((?!_next/static|_next/image|favicon|api/).*)",
      has: [{ type: "host", value: "(?:[a-zA-Z]{2,3}[0-9]{2}|lrg1)\\..+" }],
    },
    // Any page URL carrying ?lang= (language alternates / shared German links).
    {
      source: "/((?!api|_next/static|_next/image|favicon).*)",
      has: [{ type: "query", key: "lang" }],
    },
    // Standalone one-tap bot pages stay English even when the site cookie is German.
    "/aisha",
    "/aisha/:path*",
    "/webster",
    "/webster/:path*",
    "/thorsten",
    "/thorsten/:path*",
  ],
};
