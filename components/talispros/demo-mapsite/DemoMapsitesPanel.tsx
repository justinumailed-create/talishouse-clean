"use client";

import Image from "next/image";
import Link from "next/link";
import { useT } from "@/lib/i18n/client";
import WorkingPageShell from "@/components/talispros/WorkingPageShell";
import { MARKETING_NORTH_SHORE, MARKETING_LISTINGS } from "@/lib/talispros/marketing-ebooks";

/** One eBook cover: the cover itself opens the eBook in the Talisbooks™ viewer. */
function EbookCover({
  href,
  cover,
  title,
  label,
  openLabel,
  testId,
}: {
  href: string;
  cover: string;
  /** Book title, used as the cover's alt text. */
  title: string;
  /** Short label under the cover: Custom TEB or Auto TEB. */
  label: string;
  openLabel: string;
  testId: string;
}) {
  return (
    <figure className="marketing-cover m-0 flex flex-col items-center" data-testid={testId}>
      <Link
        href={href}
        aria-label={openLabel}
        data-testid={`${testId}-link`}
        className="block w-full overflow-hidden rounded-md shadow-[0_10px_30px_rgba(0,0,0,0.22)] ring-1 ring-black/5 transition hover:-translate-y-0.5 hover:shadow-[0_16px_40px_rgba(0,0,0,0.26)]"
      >
        <Image
          src={cover}
          alt={title}
          width={990}
          height={1112}
          sizes="(min-width: 1024px) 640px, 100vw"
          className="block h-auto w-full"
          priority
        />
      </Link>
      <figcaption className="mt-4 text-center">
        <p
          className="m-0 text-[18px] font-semibold leading-tight tracking-tight text-neutral-950 sm:text-[20px]"
          data-testid={`${testId}-label`}
        >
          {label}
        </p>
      </figcaption>
    </figure>
  );
}

/**
 * Marketing page: two halves side by side (stacked on mobile), each showing
 * just its eBook cover on the page background, with no card behind it. Left is the North Shore Nature Centre eBook, right is the
 * listings eBook. The weekly auto-send note belongs to the listings eBook only
 * and sits under that half.
 */
export default function DemoMapsitesPanel() {
  const d = useT().demo;
  const m = d.marketing;

  return (
    <WorkingPageShell testId="mapsites-page" contentTestId="mapsites-content">
      <section
        className="demo-hero marketing-books mx-auto w-full"
        data-testid="demo-hero"
        aria-labelledby="demo-hero-title"
      >
        <h1 id="demo-hero-title" className="sr-only">
          {d.hero.headline}
        </h1>
        <div className="grid min-w-0 grid-cols-1 items-start gap-4 lg:gap-10 lg:grid-cols-2">
          <div className="flex min-w-0 flex-col" data-testid="marketing-half-north-shore">
            <div className="flex min-w-0 flex-1 items-center justify-center px-1 py-3 sm:px-2 lg:py-4">
              <EbookCover
                testId="marketing-north-shore"
                href={MARKETING_NORTH_SHORE.href}
                cover={MARKETING_NORTH_SHORE.cover}
                title={MARKETING_NORTH_SHORE.title}
                label={m.northShoreLabel}
                openLabel={m.northShoreOpen}
              />
            </div>
          </div>
          <div className="flex min-w-0 flex-col" data-testid="marketing-half-listings">
            <div className="flex min-w-0 flex-1 items-center justify-center px-1 py-3 sm:px-2 lg:py-4">
              <EbookCover
                testId="marketing-listings"
                href={MARKETING_LISTINGS.href}
                cover={MARKETING_LISTINGS.cover}
                title={m.listingsTitle}
                label={m.listingsLabel}
                openLabel={m.listingsOpen}
              />
            </div>
            <p
              className="mt-3 px-5 py-2 text-center text-[14px] font-medium leading-snug text-neutral-800 sm:text-[15px]"
              data-testid="marketing-weekly-note"
            >
              {m.weeklyNote}
            </p>
            <p className="mt-1 px-5 text-center">
              <Link
                href="/mapsites/auto-teb"
                data-testid="marketing-auto-teb-process"
                className="text-[14px] font-semibold text-neutral-950 underline-offset-2 hover:underline sm:text-[15px]"
              >
                {m.seeProcess}
              </Link>
            </p>
            <p className="mt-2 px-5 text-center">
              <Link
                href="/mapsites/auto-teb/fast-code"
                data-testid="marketing-auto-teb-assign-fast-code"
                className="inline-flex h-11 items-center justify-center rounded-md bg-[var(--talis-nav-blue)] px-5 text-[14px] font-semibold text-white tsplits-btn tsplits-btn-blue sm:text-[15px]"
              >
                {m.assignFastCode}
              </Link>
            </p>
          </div>
        </div>
      </section>
    </WorkingPageShell>
  );
}
