"use client";

import Image from "next/image";
import Link from "next/link";
import { useT } from "@/lib/i18n/client";
import { WEBSTER_BOOK_COVER, WEBSTER_BOOK_HREF } from "@/lib/talispros/webster-book";

/**
 * Income Units, Proposal by Webster: the card that used to open from the
 * Talishouse™ PIN on Build Mapsite, now the Space Capsules page (Arun, Dec 14).
 * Same copy, cover image and links (Webster's book first, the Catalogue next).
 */
export default function IncomeUnitsCard() {
  const t = useT().homeMarket;
  return (
    <article
      className="w-[min(100%,21rem)] overflow-hidden rounded-2xl bg-white/95 shadow-[0_14px_40px_rgba(0,0,0,0.12)] ring-1 ring-black/5"
      data-testid="space-capsules-income-units"
    >
      <div className="flex items-start gap-3 px-4 pb-2 pt-4">
        <div className="min-w-0 flex-1">
          <p className="m-0 text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">{t.websterKicker}</p>
          <h3 className="m-0 mt-0.5 text-[16px] font-semibold leading-snug text-neutral-950">{t.websterTitle}</h3>
          <p className="m-0 mt-1 text-[13px] leading-snug text-neutral-700">{t.talishouseBody}</p>
        </div>
      </div>
      <Link
        href={WEBSTER_BOOK_HREF}
        className="relative mx-4 block aspect-[792/612] overflow-hidden rounded-xl ring-1 ring-black/10"
        aria-label={t.websterOpen}
      >
        <Image src={WEBSTER_BOOK_COVER} alt={t.websterTitle} fill sizes="320px" className="object-cover" />
      </Link>
      <div className="grid gap-2 px-4 pb-4 pt-3">
        <Link
          href={WEBSTER_BOOK_HREF}
          data-testid="home-market-webster-book"
          className="flex h-11 w-full items-center justify-center rounded-full bg-neutral-950 text-[15px] font-semibold text-white transition hover:bg-neutral-800"
        >
          {t.websterOpen}
        </Link>
        <Link
          href="/catalogue"
          data-testid="home-market-catalogue"
          className="flex h-10 w-full items-center justify-center rounded-full border border-neutral-300 bg-white text-[14px] font-semibold text-neutral-900 transition hover:bg-neutral-50"
        >
          {t.seeCatalogue}
        </Link>
      </div>
    </article>
  );
}
