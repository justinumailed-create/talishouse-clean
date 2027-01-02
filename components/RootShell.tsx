"use client";

import { usePathname } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CartDrawer from "@/components/CartDrawer";
import TalisBotChat from "@/components/TalisBotChat";
import { shouldHidePublicStorefrontChrome } from "@/lib/admin-paths";
import { shouldUseTsplitsPublicChrome } from "@/lib/tsplits-public-chrome";
import TalisUChrome from "@/components/talisu/TalisUChrome";
import { isProductCataloguePath } from "@/lib/product-flipbook/paths";
import { isShortHomeFastCode } from "@/lib/talispros/fast-code-shape";
import { isFastCodeTebPublicPath } from "@/lib/talispros/fast-code-teb";
import { isHiddenBookshelfPath } from "@/lib/talisbooks/hidden-bookshelf-paths";

export default function RootShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const hideStorefrontChrome = shouldHidePublicStorefrontChrome(pathname);
  const tsplitsPublicChrome = shouldUseTsplitsPublicChrome(pathname);
  const productCatalogue = isProductCataloguePath(pathname);
  const pathSegments = pathname.split("/").filter(Boolean);
  const isShortHomeLink =
    pathSegments.length === 1 && isShortHomeFastCode(pathSegments[0]);
  const isShortTebLink = isFastCodeTebPublicPath(pathname);
  const isAppEntry = pathname === "/app" || pathname.startsWith("/app/");
  const isEmbed =
    hideStorefrontChrome ||
    productCatalogue ||
    pathname === "/" ||
    pathname === "/start" ||
    pathname === "/learn-more" ||
    pathname.startsWith("/learn-more/") ||
    pathname.startsWith("/fast-code") ||
    pathname.startsWith("/partner-access") ||
    pathname === "/demo" ||
    pathname === "/home-market" ||
    pathname === "/income-units" ||
    pathname === "/space-capsules" ||
    pathname.startsWith("/space-capsules/") ||
    pathname.startsWith("/demo/") ||
    pathname === "/mapsites" ||
    pathname.startsWith("/mapsites/") ||
    pathname === "/webster" ||
    pathname.startsWith("/webster/") ||
    pathname === "/thorsten" ||
    pathname === "/aisha" ||
    pathname.startsWith("/home/") ||
    pathname === "/map" ||
    pathname.startsWith("/map/") ||
    pathname === "/markets" ||
    pathname.startsWith("/markets/") ||
    pathname === "/register" ||
    pathname.startsWith("/register/") ||
    pathname === "/contact" ||
    pathname === "/contact-us" ||
    pathname.startsWith("/contact/") ||
    pathname === "/vision" ||
    pathname.startsWith("/talispros") ||
    pathname.startsWith("/talisu") ||
    pathname === "/terms" ||
    pathname === "/privacy" ||
    pathname.startsWith("/talismaps") ||
    pathname.startsWith("/talisbooks") ||
    pathname.startsWith("/talistv") ||
    pathname.startsWith("/ma/") ||
    pathname.startsWith("/mapsite") ||
    pathname.startsWith("/crm/") ||
    isShortHomeLink ||
    isShortTebLink ||
    isHiddenBookshelfPath(pathname) ||
    isAppEntry ||
    tsplitsPublicChrome;
  const hideTalisBot =
    hideStorefrontChrome ||
    productCatalogue ||
    pathname === "/partner-access" ||
    pathname.startsWith("/talistv") ||
    /\/mapsite\/[^/]+\/map\/?$/.test(pathname);
  // Homepage stays embed (no Talishouse navbar/cart). Aisha's widget, mounted
  // by the gate page, stays bottom left there; the existing TalisBOT launcher
  // shows on the homepage too, top right below the header (Arun, Dec 14).

  // Existing TalisBOT, bottom left, on the Tsplits™ public pages (Ralf, Dec 13).
  // The existing hide rules stay. It is also left off pages where it would sit
  // on other controls or does not belong: /start (Aisha is in
  // the TalisBOT corner), Mapsites and maps (/markets, /map, /home/<code>,
  // short FAST Code links, and so the <code>.tsplits.com sites), the Claim page
  // (/home-market, its floating Claim button is bottom left), eBook viewers and
  // bookshelves (/talisbooks, the hidden bookshelf), Webster's Income Units book,
  // the Service Agreement and sign page (/talisu/contract), the voice agent
  // pages (Aisha, Webster, Thorsten) and Contact Us.
  const hideTsplitsTalisBot =
    pathname === "/start" ||
    pathname === "/home-market" ||
    pathname.startsWith("/home-market/") ||
    pathname === "/markets" ||
    pathname.startsWith("/markets/") ||
    pathname === "/map" ||
    pathname.startsWith("/map/") ||
    pathname.startsWith("/home/") ||
    (pathSegments.length === 1 && isShortHomeFastCode(pathSegments[0])) ||
    pathname.startsWith("/talisbooks") ||
    isShortTebLink ||
    isHiddenBookshelfPath(pathname) ||
    pathname === "/income-units" ||
    pathname.startsWith("/income-units/") ||
    pathname === "/space-capsules" ||
    pathname.startsWith("/space-capsules/") ||
    pathname === "/talisu/contract" ||
    pathname.startsWith("/talisu/contract/") ||
    ["/aisha", "/webster", "/thorsten"].some(
      (agent) => pathname === agent || pathname.startsWith(agent + "/"),
    ) ||
    pathname === "/contact" ||
    pathname === "/contact-us" ||
    pathname.startsWith("/contact/") ||
    pathname.startsWith("/register/") ||
    pathname === "/talisu/media-directory" ||
    pathname.startsWith("/talisu/media-directory/") ||
    pathname === "/mapsites/auto-teb/fast-code" ||
    pathname.startsWith("/mapsites/auto-teb/fast-code/") ||
    pathname === "/account" ||
    pathname.startsWith("/account/");
  const showTsplitsTalisBot =
    (tsplitsPublicChrome || isEmbed) && !hideTalisBot && !hideTsplitsTalisBot;
  const tsplitsTalisBot = showTsplitsTalisBot ? (
    <TalisBotChat position={pathname === "/" || pathname === "/mapsites" ? "top-right" : "left"} />
  ) : null;

  if (tsplitsPublicChrome) {
    return (
      <>
        <TalisUChrome>{children}</TalisUChrome>
        {tsplitsTalisBot}
      </>
    );
  }

  if (isEmbed) {
    return (
      <>
        {children}
        {tsplitsTalisBot}
      </>
    );
  }

  return (
    <>
      <div className="site-container">
        <Header />
        <main>{children}</main>
        <Footer />
      </div>
      <CartDrawer />
      {!hideTalisBot && <TalisBotChat />}
    </>
  );
}
