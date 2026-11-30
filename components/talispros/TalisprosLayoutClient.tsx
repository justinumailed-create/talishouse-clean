"use client";

import { usePathname } from "next/navigation";
import { isDemoMapSitePath } from "@/lib/talispros/demo-mapsite";
import { isGuideConversationPath } from "@/lib/talispros/guide-pages";
import { isTalisprosMarketLayoutPath } from "@/lib/talispros/market-pages";
import { isTalisprosStartPath } from "@/lib/talispros/start-content";
import TalisUMktsHeader from "@/components/talisu/TalisUMktsHeader";
import TalisprosFooter from "./TalisprosFooter";
import TalisprosHeader from "./TalisprosHeader";

export default function TalisprosLayoutClient({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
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

  return (
    <>
      {/* Demo Mapsite builder/ebook: shared blue TalisU nav (same as shelves/claimed). */}
      {showBlueNav ? <TalisUMktsHeader /> : <TalisprosHeader />}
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
      {hideFooter ? null : <TalisprosFooter />}
    </>
  );
}
