import type { NextConfig } from "next";
import { PUBLIC_GLOBS_SERVED_OVER_HTTP } from "./lib/share/read-public-asset";

const nextConfig: NextConfig = {
  env: {
    // Baked in at `next build`. Kept for deploy diagnostics.
    TSPLITS_BUILD_AT: String(Date.now()),
    TSPLITS_DEPLOY_ENV: process.env.VERCEL_ENV ?? "",
  },
  images: {
    unoptimized: true,
  },
  // Replace Image templates are private (registered owners only) — bundle them
  // with the gated download route instead of serving them from public/.
  // Several routes read dynamic paths under public/, which makes the tracer copy
  // all of public/ into each server function. Keep the big folders out; they are
  // served over HTTP and read through lib/share/read-public-asset.ts.
  outputFileTracingExcludes: {
    "/**": PUBLIC_GLOBS_SERVED_OVER_HTTP.map((glob) => "./public/" + glob),
  },
  outputFileTracingIncludes: {
    "/api/templates/**": ["./private/templates/**/*"],
    // Tsplits™ Sales Playbook: served only by the passcode-checked API routes.
    "/api/tsplits-playbook/**": ["./private/tsplits/**/*"],
  },
  async headers() {
    return [
      {
        source: "/terms",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        source: "/privacy",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        source: "/talisu/tsplits-playbook",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Cache-Control", value: "private, no-store" },
        ],
      },
      {
        // Unlisted growth-call deck (public file + clean URL). Not in nav or sitemap.
        source: "/talisu/deck/growth-call-2026-11/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        source: "/assets/Demo-PDF.pdf",
        headers: [
          {
            key: "Content-Disposition",
            value: 'attachment; filename="Demo-PDF.pdf"',
          },
        ],
      },
      {
        source: "/talispros/demo-mapsite/Demo-PDF.pdf",
        headers: [
          {
            key: "Content-Disposition",
            value: 'attachment; filename="Demo-PDF.pdf"',
          },
        ],
      },
    ];
  },
  async rewrites() {
    // public/.../index.html is not a directory index. Serve the deck as-is
    // at the clean URL, with or without a trailing slash.
    return {
      beforeFiles: [
        // Short client links: /dc06 → /home/dc06. Only issued FAST Code shapes,
        // so reserved routes such as /app, /map and /home are never rewritten.
        {
          source: "/:fastCode([a-zA-Z]{2,3}[0-9]{2})",
          destination: "/home/:fastCode",
        },
        {
          source: "/lrg1",
          destination: "/home/lrg1",
        },
        // Short TEB links: /akr01/teb serves the Mapsite teb_url viewer in place.
        {
          source: "/:fastCode([a-zA-Z]{2,3}[0-9]{2})/teb",
          destination: "/talisbooks/teb/:fastCode",
        },
        {
          source: "/:fastCode([a-zA-Z]{2,3}[0-9]{2})/teb/",
          destination: "/talisbooks/teb/:fastCode",
        },
        {
          source: "/lrg1/teb",
          destination: "/talisbooks/teb/lrg1",
        },
        {
          source: "/lrg1/teb/",
          destination: "/talisbooks/teb/lrg1",
        },
        {
          source: "/talisu/deck/growth-call-2026-11",
          destination: "/talisu/deck/growth-call-2026-11/index.html",
        },
        {
          source: "/talisu/deck/growth-call-2026-11/",
          destination: "/talisu/deck/growth-call-2026-11/index.html",
        },
      ],
    };
  },
  async redirects() {
    return [
      // Associate Portal: /associate is the entry URL. Old bookmarks keep working.
      // Next.js preserves query strings (including ?next=) on these redirects.
      {
        source: "/agent/login",
        destination: "/associate",
        permanent: false,
      },
      {
        source: "/associate/login",
        destination: "/associate",
        permanent: false,
      },
      {
        source: "/agent/change-password",
        destination: "/associate/change-password",
        permanent: false,
      },
      {
        source: "/admin/agents",
        destination: "/admin/associates",
        permanent: false,
      },
      {
        source: "/admin/agents/:path*",
        destination: "/admin/associates/:path*",
        permanent: false,
      },
      {
        source: "/admin/associate",
        destination: "/admin/agent",
        permanent: false,
      },
      {
        source: "/admin/associate/:path*",
        destination: "/admin/agent/:path*",
        permanent: false,
      },
      // Retired Supabase email/password admin console → FAST-code Global Admin.
      {
        source: "/talispros/admin",
        destination: "/admin/login",
        permanent: false,
      },
      {
        source: "/talispros/admin/:path*",
        destination: "/admin/login",
        permanent: false,
      },
      {
        source: "/talisu/eb",
        destination: "/catalogue/bookshelf",
        permanent: true,
      },
      {
        source: "/talisu/eb/",
        destination: "/catalogue/bookshelf",
        permanent: true,
      },
      {
        source: "/talisu/catalogue",
        destination: "/catalogue",
        permanent: true,
      },
      {
        source: "/talisu/catalogue/",
        destination: "/catalogue",
        permanent: true,
      },
      // Ralf (Dec 8): the duplicate "Webster" Project Vision page is retired.
      // Old links, with or without ?topic / ?code, go to the Transaction
      // Structures page. Next.js keeps the query string on the redirect.
      {
        source: "/webster/vision",
        destination: "/talisu/discuss",
        statusCode: 301,
      },
      {
        source: "/webster/vision/",
        destination: "/talisu/discuss",
        statusCode: 301,
      },
      {
        source: "/talispros/webster",
        destination: "/webster",
        statusCode: 301,
      },
      {
        source: "/talispros/webster/",
        destination: "/webster",
        statusCode: 301,
      },
      {
        source: "/talispros/thorsten",
        destination: "/thorsten",
        statusCode: 301,
      },
      {
        source: "/talispros/thorsten/",
        destination: "/thorsten",
        statusCode: 301,
      },
      {
        source: "/talispros/aisha",
        destination: "/aisha",
        statusCode: 301,
      },
      {
        source: "/talispros/aisha/",
        destination: "/aisha",
        statusCode: 301,
      },
      {
        source: "/talispros/home/:fastCode",
        destination: "/home/:fastCode",
        statusCode: 301,
      },
      {
        source: "/talispros/mapsite/:accountType/:fastCode",
        destination: "/map/:fastCode",
        statusCode: 301,
      },
      {
        source: "/a/:fastCode",
        destination: "/home/:fastCode",
        statusCode: 301,
      },
      {
        source: "/ma/:fastcode",
        destination: "/map/:fastcode",
        statusCode: 301,
      },
      {
        source: "/talisu/mkts/usa",
        destination: "/markets/usa",
        statusCode: 301,
      },
      {
        source: "/talisu/mkts/usa/",
        destination: "/markets/usa",
        statusCode: 301,
      },
      {
        source: "/talisu/mkts",
        destination: "/markets",
        statusCode: 301,
      },
      {
        source: "/talisu/mkts/",
        destination: "/markets",
        statusCode: 301,
      },
      {
        source: "/talisu/reg/checkout/:product",
        destination: "/register/:product",
        statusCode: 301,
      },
      {
        source: "/talisu/reg",
        destination: "/register",
        statusCode: 301,
      },
      {
        source: "/talisu/reg/",
        destination: "/register",
        statusCode: 301,
      },
      {
        source: "/register/success",
        destination: "/talispros/register-your-account/success",
        statusCode: 301,
      },
      {
        source: "/talisu/demo",
        destination: "/mapsites",
        statusCode: 301,
      },
      {
        source: "/talisu/demo/",
        destination: "/mapsites",
        statusCode: 301,
      },
      // Sea-Can pages are not ready. Send them to the Talishouse™ Product Catalogue.
      {
        source: "/talisu/bo",
        destination: "/catalogue",
        permanent: false,
      },
      {
        source: "/talisu/bo/:path*",
        destination: "/catalogue",
        permanent: false,
      },
      {
        source: "/talisu/sh",
        destination: "/catalogue",
        permanent: false,
      },
      {
        source: "/talisu/sh/:path*",
        destination: "/catalogue",
        permanent: false,
      },
      {
        source: "/talisu/cu",
        destination: "/catalogue",
        permanent: false,
      },
      {
        source: "/talisu/cu/:path*",
        destination: "/catalogue",
        permanent: false,
      },
      {
        source: "/talisu/blog",
        destination: "/catalogue",
        permanent: false,
      },
      {
        source: "/talisu/blog/:path*",
        destination: "/catalogue",
        permanent: false,
      },
      {
        source: "/talisu/terms",
        destination: "/terms",
        permanent: true,
      },
      {
        source: "/talisu/privacy",
        destination: "/privacy",
        permanent: true,
      },
      {
        source: "/terms-of-service",
        destination: "/terms",
        permanent: true,
      },
      {
        source: "/privacy-policy",
        destination: "/privacy",
        permanent: true,
      },
      {
        source: "/talispros/start",
        destination: "/",
        permanent: false,
      },
      {
        source: "/client/:path*",
        destination: "/talispros/client/:path*",
        permanent: true,
      },
      {
        source: "/marketing/:path*",
        destination: "/talispros/marketing/:path*",
        permanent: true,
      },
    ];
  },
  experimental: {
    globalNotFound: true,
    serverActions: {
      // Server Actions only — does not apply to /api route handlers, and does
      // not raise Vercel's 4.5 MB Function payload cap (HTTP 413).
      bodySizeLimit: "25mb",
    },
    // Next.js proxy buffer for self-hosted / large Server Actions. Phone photos
    // still must be client-shrunk before POST /upload-image on Vercel.
    proxyClientMaxBodySize: "25mb",
  },
};

export default nextConfig;
