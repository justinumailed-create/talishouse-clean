import HideStorefrontChrome from "@/components/HideStorefrontChrome";
import NotFoundView from "@/components/NotFoundView";
import { getLocale } from "@/lib/i18n/server";
import { getPublicSiteHost } from "@/lib/public-site/server";

const PUBLIC_SITE_NOT_FOUND = {
  en: {
    title: "This page is not available",
    description: "This Mapsite does not exist or is no longer available.",
    homeLabel: "Visit Tsplits™",
  },
  de: {
    title: "Diese Seite ist nicht verfügbar",
    description: "Diese Mapsite existiert nicht oder ist nicht mehr verfügbar.",
    homeLabel: "Zu Tsplits™",
  },
} as const;

/**
 * Root not-found for notFound() calls that bubble here, and (without
 * global-not-found) for unmatched URLs. Still wrapped by root layout /
 * RootShell, so HideStorefrontChrome drops navbar, cart, and Talisbot.
 *
 * On a public FAST Code site (<code>.tsplits.com) the "Back to home" link would
 * loop back to the same missing site, so it shows a friendly page that links to
 * the main site instead.
 */
export default async function NotFound() {
  const site = await getPublicSiteHost();
  if (site) {
    const copy = PUBLIC_SITE_NOT_FOUND[(await getLocale()) === "de" ? "de" : "en"];
    return (
      <HideStorefrontChrome>
        <NotFoundView
          title={copy.title}
          description={copy.description}
          homeHref={site.wwwOrigin}
          homeLabel={copy.homeLabel}
        />
      </HideStorefrontChrome>
    );
  }
  return (
    <HideStorefrontChrome>
      <NotFoundView />
    </HideStorefrontChrome>
  );
}
