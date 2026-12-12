"use client";

import { useT } from "@/lib/i18n/client";

/**
 * Slim neutral bar on a public FAST Code Mapsite (<code>.tsplits.com/map).
 * It replaces the blue Tsplits™ navbar: the account's name and a way back to
 * the account's own home page. No logo, no owner or admin controls.
 */
export default function PublicSiteBar({ homeHref, name }: { homeHref: string; name: string }) {
  const { personalHome: t } = useT();
  return (
    <header
      data-testid="public-site-bar"
      className="relative z-40 shrink-0 border-b border-black/10 bg-white font-sans text-neutral-900"
    >
      <div className="mx-auto flex max-w-[1920px] items-center justify-between gap-3 px-3 py-1.5 sm:px-5">
        <span className="min-w-0 truncate text-[14px] font-semibold sm:text-[15px]">{name}</span>
        <a
          href={homeHref}
          data-testid="public-site-bar-home"
          className="inline-flex min-h-9 shrink-0 items-center rounded-md px-3 py-1.5 text-[13px] font-medium text-neutral-900 no-underline hover:bg-neutral-100 sm:text-[15px]"
        >
          {t.navHome}
        </a>
      </div>
    </header>
  );
}
