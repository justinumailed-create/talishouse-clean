"use client";

import Image from "next/image";
import Link from "next/link";
import { useT } from "@/lib/i18n/client";
import WorkingPageShell from "@/components/talispros/WorkingPageShell";
import { MARKETING_NORTH_SHORE, MARKETING_LISTINGS } from "@/lib/talispros/marketing-ebooks";

const HALF_CLASS =
  "flex min-w-0 items-center justify-center rounded-[20px] bg-white px-4 py-6 shadow-[0_1px_2px_rgba(0,0,0,0.05),0_18px_48px_rgba(0,0,0,0.10)] sm:px-8 lg:py-8";

/** One eBook cover: the cover itself opens the eBook in the Talisbooks™ viewer. */
function EbookCover({
  href,
  cover,
  title,
  place,
  openLabel,
  testId,
}: {
  href: string;
  cover: string;
  title: string;
  place: string;
  openLabel: string;
  testId: string;
}) {
  return (
    <figure className="m-0 flex w-full flex-col items-center" data-testid={testId}>
      <Link
        href={href}
        aria-label={openLabel}
        data-testid={`${testId}-link`}
        className="block w-[min(100%,17rem)] overflow-hidden rounded-md shadow-[0_10px_30px_rgba(0,0,0,0.22)] ring-1 ring-black/5 transition hover:-translate-y-0.5 hover:shadow-[0_16px_40px_rgba(0,0,0,0.26)] sm:w-[min(100%,19rem)] lg:w-[min(100%,24rem)]"
      >
        <Image
          src={cover}
          alt={title}
          width={990}
          height={1112}
          sizes="(min-width: 1024px) 384px, (min-width: 640px) 304px, 272px"
          className="block h-auto w-full"
          priority
        />
      </Link>
      <figcaption className="mt-4 text-center">
        <p className="m-0 text-[18px] font-semibold leading-tight tracking-tight text-neutral-950 sm:text-[20px]">
          {title}
        </p>
        <p className="m-0 mt-1 text-[13px] leading-snug text-neutral-600 sm:text-[14px]">{place}</p>
      </figcaption>
    </figure>
  );
}

/**
 * Marketing page: two halves side by side (stacked on mobile), each showing
 * just its eBook. Left is the North Shore Nature Centre eBook, right is the
 * listings eBook. The weekly auto-send note belongs to the listings eBook only
 * and sits under that half.
 */
export default function DemoMapsitesPanel() {
  const d = useT().demo;
  const m = d.marketing;

  return (
    <WorkingPageShell testId="mapsites-page" contentTestId="mapsites-content">
      <section
        className="demo-hero mx-auto w-full"
        data-testid="demo-hero"
        aria-labelledby="demo-hero-title"
      >
        <h1 id="demo-hero-title" className="sr-only">
          {d.hero.headline}
        </h1>
        <div className="grid min-w-0 grid-cols-1 items-stretch gap-4 lg:grid-cols-2">
          <div className="flex min-w-0 flex-col" data-testid="marketing-half-north-shore">
            <div className={`${HALF_CLASS} flex-1`}>
              <EbookCover
                testId="marketing-north-shore"
                href={MARKETING_NORTH_SHORE.href}
                cover={MARKETING_NORTH_SHORE.cover}
                title={MARKETING_NORTH_SHORE.title}
                place={m.northShoreBody}
                openLabel={m.northShoreOpen}
              />
            </div>
          </div>
          <div className="flex min-w-0 flex-col" data-testid="marketing-half-listings">
            <div className={`${HALF_CLASS} flex-1`}>
              <EbookCover
                testId="marketing-listings"
                href={MARKETING_LISTINGS.href}
                cover={MARKETING_LISTINGS.cover}
                title={m.listingsTitle}
                place={m.listingsBody}
                openLabel={m.listingsOpen}
              />
            </div>
            <p
              className="mt-3 rounded-2xl bg-white px-5 py-3 text-center text-[14px] font-medium leading-snug text-neutral-800 shadow-[0_1px_2px_rgba(0,0,0,0.05),0_8px_24px_rgba(0,0,0,0.08)] sm:text-[15px]"
              data-testid="marketing-weekly-note"
            >
              {m.weeklyNote}
            </p>
          </div>
        </div>
      </section>
    </WorkingPageShell>
  );
}
