"use client";

import Image from "next/image";
import Link from "next/link";
import { useT } from "@/lib/i18n/client";
import { WEBSTER_BOOK_COVER, WEBSTER_BOOK_HREF } from "@/lib/talispros/webster-book";

/**
 * Income Units, Proposal by Webster: the Space Capsules page (Arun, Dec 14).
 * Wide landscape card on desktop: cover on the left, copy and buttons on the
 * right. Stacked on phones. Same copy, cover image and links (Webster's book
 * first, the Catalogue next).
 */
export default function IncomeUnitsCard() {
  const t = useT().homeMarket;
  return (
    <article
      className="grid w-[min(100%,1100px)] overflow-hidden rounded-2xl bg-white/95 shadow-[0_14px_40px_rgba(0,0,0,0.12)] ring-1 ring-black/5 md:grid-cols-2"
      data-testid="space-capsules-income-units"
    >
      <Link
        href={WEBSTER_BOOK_HREF}
        className="relative block aspect-[792/612] overflow-hidden bg-neutral-100 md:aspect-auto md:min-h-[26rem]"
        aria-label={t.websterOpen}
      >
        <Image
          src={WEBSTER_BOOK_COVER}
          alt={t.websterTitle}
          fill
          priority
          sizes="(min-width: 768px) 550px, 100vw"
          className="object-cover"
        />
      </Link>
      <div className="flex flex-col justify-center px-5 py-6 sm:px-8 md:px-12 md:py-12">
        <p className="m-0 text-[12px] font-semibold uppercase tracking-[0.14em] text-neutral-500">{t.websterKicker}</p>
        <h1 className="m-0 mt-2 text-[24px] font-semibold leading-snug text-neutral-950 md:text-[32px]">{t.websterTitle}</h1>
        <p className="m-0 mt-3 text-[15px] leading-relaxed text-neutral-700 md:text-[17px]">{t.talishouseBody}</p>
        <div className="mt-6 grid gap-3 sm:max-w-[22rem]">
          <Link
            href={WEBSTER_BOOK_HREF}
            data-testid="home-market-webster-book"
            className="flex h-12 w-full items-center justify-center rounded-md bg-neutral-950 text-[16px] font-semibold text-white transition hover:bg-neutral-800 tsplits-btn tsplits-btn-black"
          >
            {t.websterOpen}
          </Link>
          <Link
            href="/catalogue"
            data-testid="home-market-catalogue"
            className="flex h-11 w-full items-center justify-center rounded-md border border-neutral-300 bg-white text-[15px] font-semibold text-neutral-900 transition hover:bg-neutral-50 tsplits-btn tsplits-btn-white"
          >
            {t.seeCatalogue}
          </Link>
        </div>
      </div>
    </article>
  );
}
