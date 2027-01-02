"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isDemoMapSitePath } from "@/lib/talispros/demo-mapsite";
import { isGuideConversationPath } from "@/lib/talispros/guide-pages";
import { isTalisprosMarketLayoutPath } from "@/lib/talispros/market-pages";
import { isTalisprosStartPath } from "@/lib/talispros/start-content";
import TalisUMktsHeader from "@/components/talisu/TalisUMktsHeader";
import LegalLinks from "@/components/legal/LegalLinks";
import { useT } from "@/lib/i18n/client";
import TalisprosFooter from "./TalisprosFooter";
import TalisprosHeader from "./TalisprosHeader";

function isInternalTalisprosTool(pathname: string | null): boolean {
  const path = pathname ?? "";
  return (
    path === "/talispros/client" ||
    path.startsWith("/talispros/client/") ||
    path === "/talispros/marketing" ||
    path.startsWith("/talispros/marketing/")
  );
}

export default function TalisprosLayoutClient({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const t = useT();
  const isEbookGenerate = pathname?.startsWith("/talispros/ebook-generate");
  const isDemoMapSite = isDemoMapSitePath(pathname);
  // Owner Ebook Editor (/talispros/mapsites/{code}/ebooks/...) had no header at all.
  // The Create eBook upload page (/talispros/ebook-generate) shares the same
  // blue nav + footer chrome (it used to have its own bare white header).
  const isOwnerEbookEditor =
    /^\/talispros\/mapsites\/[^/]+\/ebooks(\/|$)/.test(pathname ?? "") ||
    Boolean(isEbookGenerate);
  const showBlueNav = isDemoMapSite || isOwnerEbookEditor;
  const isEbookLikePage = isEbookGenerate || isDemoMapSite;
  const hideFooter = isDemoMapSite;
  const isMapSiteApp =
    pathname === "/talispros/mapsite" ||
    pathname?.startsWith("/talispros/mapsite/") ||
    // Personal home page (/talispros/home/<code>) brings its own Home / Mapsite navbar.
    pathname?.startsWith("/talispros/home/") ||
    isGuideConversationPath(pathname);

  if (isMapSiteApp) {
    return <>{children}</>;
  }

  const isFullBleedPage =
    isTalisprosStartPath(pathname) || isTalisprosMarketLayoutPath(pathname);

  // Paths where TalisprosHeader / TalisprosFooter already returned null
  // (full-bleed start and market layouts, plus owner mapsites chrome).
  const hideSharedTalisprosChrome =
    Boolean(pathname?.startsWith("/talispros/mapsites/")) ||
    isTalisprosStartPath(pathname) ||
    isTalisprosMarketLayoutPath(pathname);

  const internalTool = isInternalTalisprosTool(pathname);
  const clientAccount =
    pathname === "/talispros/client" || Boolean(pathname?.startsWith("/talispros/client/"));
  // Demo / owner ebook editor already used TalisUMktsHeader via showBlueNav.
  // Remaining public Talispros pages swap the old PMC header/footer for the
  // same Tsplits chrome as Register and Project Vision.
  // FAST Code client analytics is an account dashboard and uses Tsplits chrome.
  const showTsplitsHeader =
    showBlueNav || clientAccount || (!internalTool && !hideSharedTalisprosChrome);
  const showLegacyTalisprosChrome =
    internalTool && !clientAccount && !showBlueNav && !hideSharedTalisprosChrome;
  const showTsplitsFooter = showTsplitsHeader && !hideFooter;

  return (
    <>
      {showTsplitsHeader ? (
        <TalisUMktsHeader />
      ) : showLegacyTalisprosChrome ? (
        <TalisprosHeader />
      ) : null}
      <main
        className={`font-sans text-neutral-900 selection:bg-neutral-900 selection:text-white [&:has(.mapsite-layout)]:p-0 ${
          isEbookLikePage ? "bg-[#f5f5f7]" : "bg-white"
        } ${
          isFullBleedPage
            ? "min-h-dvh lg:h-dvh lg:overflow-hidden"
            : "min-h-screen"
        }`}
      >
        {children}
      </main>
      {hideFooter ? null : showTsplitsFooter ? (
        <footer className="talisu-no-print shrink-0 border-t border-black/10 bg-white px-4 py-4 text-center text-[12px] leading-snug text-neutral-600 sm:px-6 sm:text-[13px] print:hidden">
          <p>
            TalisU&trade; · {t.talisu.footerPartOf}{" "}
            <Link href="/" className="font-medium text-[#0069CF] hover:underline">
              Tsplits&trade;
            </Link>
          </p>
          <div className="mt-2 flex justify-center">
            <LegalLinks />
          </div>
        </footer>
      ) : showLegacyTalisprosChrome ? (
        <TalisprosFooter />
      ) : null}
    </>
  );
}
