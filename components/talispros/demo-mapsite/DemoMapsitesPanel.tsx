"use client";

import { useT } from "@/lib/i18n/client";
import WorkingPageShell from "@/components/talispros/WorkingPageShell";
import DemoHeroMap from "@/components/talispros/demo-mapsite/DemoHeroMap";
import { MARKETING_NORTH_SHORE, MARKETING_SCRAPED } from "@/lib/talispros/marketing-ebooks";

const HALF_CLASS =
  "demo-hero__panel grid min-w-0 overflow-hidden rounded-[20px] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.05),0_18px_48px_rgba(0,0,0,0.10)]";

/**
 * Marketing page: two halves side by side (stacked on mobile). Left is the
 * North Shore Nature Centre eBook, right is a scraped listings eBook.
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
        <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-2">
          <div className={HALF_CLASS} data-testid="marketing-half-north-shore">
            <div className="demo-hero__media relative min-w-0">
              <DemoHeroMap
                testId="marketing-north-shore"
                pin={MARKETING_NORTH_SHORE.pin}
                title={MARKETING_NORTH_SHORE.title}
                body={m.northShoreBody}
                bookHref={MARKETING_NORTH_SHORE.href}
                pinImage={MARKETING_NORTH_SHORE.image}
                pinImageAlt={MARKETING_NORTH_SHORE.title}
                openLabel={m.northShoreOpen}
                cardOffsetClass="top-4 lg:top-24"
              />
            </div>
          </div>
          <div className={HALF_CLASS} data-testid="marketing-half-scraped">
            <div className="demo-hero__media relative min-w-0">
              <DemoHeroMap
                testId="marketing-scraped"
                pin={MARKETING_SCRAPED.pin}
                title={m.scrapedTitle}
                body={m.scrapedBody}
                bookHref={MARKETING_SCRAPED.href}
                pinImage={MARKETING_SCRAPED.image}
                pinImageAlt={m.scrapedTitle}
                openLabel={m.scrapedOpen}
                cardOffsetClass="top-4 lg:top-24"
              />
            </div>
          </div>
        </div>
        <p
          className="mt-4 rounded-2xl bg-white px-5 py-3 text-center text-[14px] font-medium leading-snug text-neutral-800 shadow-[0_1px_2px_rgba(0,0,0,0.05),0_8px_24px_rgba(0,0,0,0.08)] sm:text-[15px]"
          data-testid="marketing-weekly-note"
        >
          {m.weeklyNote}
        </p>
      </section>
    </WorkingPageShell>
  );
}
