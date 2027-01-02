"use client";

import Link from "next/link";
import { useT } from "@/lib/i18n/client";
import { libreBaskerville } from "@/lib/fonts";
import HomeMountainMotion from "@/components/talispros/HomeMountainMotion";
import { HOME_TALISBOT_TOP_RIGHT_SLOT_ID } from "@/components/talispros/TalisprosHomeCornerLinks";

/** Existing Register landing: PIN form plus account registration. */
const HOME_SUBSCRIBE_HREF = "/register";
/** Existing Register product param, so the PIN choice opens preselected. */
const HOME_PINS_HREF = "/register?product=pin";

/** Same Libre Baskerville face as the homepage Tsplits™ wordmark. */
const HOME_CTA = [
  "inline-flex min-h-[4.25rem] w-full items-center justify-center whitespace-nowrap rounded-md px-3 py-2.5 text-center text-[26px] font-bold tracking-wide text-white no-underline transition hover:brightness-105 active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#046bd9] sm:min-h-[4.75rem] sm:px-4 sm:py-3 sm:text-[32px] lg:min-h-[5.25rem] lg:text-[34px] tsplits-btn tsplits-btn-blue bg-[#046bd9]",
  libreBaskerville.className,
].join(" ");

/**
 * Homepage gate right column: looping mountain motion on the upper half;
 * lower half holds two large PINs and Subscribe buttons.
 */
export default function TalisprosHomeShowcase() {
  const t = useT();

  return (
    <aside
      className="relative flex min-h-[42vh] w-full flex-1 flex-col overflow-hidden bg-neutral-900 lg:h-full lg:min-h-0 lg:border-l lg:border-[#dedede]"
      aria-label={t.home.ctaAria}
    >
      {/* Upper: looping mountain motion (Fulfilment Options title lives in blue nav) */}
      <div className="relative min-h-[240px] flex-1 basis-[58%]">
        <HomeMountainMotion />
        {/* Top right of the mountain hero: TalisBOT launcher (homepage only). */}
        <div
          id={HOME_TALISBOT_TOP_RIGHT_SLOT_ID}
          data-testid="home-talisbot-top-right-slot"
          className="absolute right-4 top-4 z-30 sm:right-6 sm:top-5"
        />
      </div>

      {/* Lower: PINs and Subscribe */}
      <div className="relative z-10 flex-none border-t border-neutral-400/50 bg-gradient-to-b from-[#c8c8c8] via-[#b0b0b0] to-[#9a9a9a] px-3 py-3 sm:px-4 sm:py-3.5">
        <div className="mx-auto grid max-w-3xl grid-cols-2 gap-2.5 sm:gap-3">
          <Link
            href={HOME_PINS_HREF}
            data-testid="home-pins-cta"
            className={HOME_CTA}
          >
            {t.home.pinsCta}
          </Link>
          <Link
            href={HOME_SUBSCRIBE_HREF}
            data-testid="home-subscribe-cta"
            className={HOME_CTA}
          >
            {t.home.subscribeCta}
          </Link>
        </div>
      </div>
    </aside>
  );
}
