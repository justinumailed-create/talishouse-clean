"use client";

import { useT } from "@/lib/i18n/client";
import WorkingPageShell from "@/components/talispros/WorkingPageShell";
import DemoHeroMap from "@/components/talispros/demo-mapsite/DemoHeroMap";

/** Mapsites page: the display map fills the panel. No week calendar. */
export default function DemoMapsitesPanel() {
  const d = useT().demo;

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
        <div className="demo-hero__panel grid min-w-0 overflow-hidden rounded-[20px] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.05),0_18px_48px_rgba(0,0,0,0.10)]">
          <div className="demo-hero__media relative min-w-0">
            <DemoHeroMap />
          </div>
        </div>
      </section>
    </WorkingPageShell>
  );
}
