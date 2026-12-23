"use client";

import { useLocale } from "@/lib/i18n/client";
import {
  derivativeUpgradeCopy,
  derivativeUpgradePath,
} from "@/lib/talispros/derivative-upgrade";

/** Mapsite Dashboard tab for Derivative Account holders: opens Upgrade to Root. */
export default function MapSiteUpgradeToRootPanel({ fastCode }: { fastCode: string }) {
  const copy = derivativeUpgradeCopy(useLocale());
  return (
    <div className="space-y-4" data-testid="mapsite-upgrade-to-root-panel">
      <p className="text-[14px] leading-snug text-neutral-700">{copy.panelIntro}</p>
      <ul className="space-y-2 text-[13px] leading-snug text-neutral-700">
        <li className="rounded-xl border border-neutral-200 bg-neutral-50 p-3">
          <span className="block font-semibold text-neutral-950">{copy.keepTitle}</span>
        </li>
        <li className="rounded-xl border border-neutral-200 bg-neutral-50 p-3">
          <span className="block font-semibold text-neutral-950">{copy.giveUpTitle}</span>
        </li>
      </ul>
      <a
        href={derivativeUpgradePath(fastCode)}
        className="inline-flex min-h-11 items-center rounded-md bg-[#046BD9] px-6 text-[15px] font-semibold text-white no-underline hover:bg-[#0359b5] hover:text-white tsplits-btn tsplits-btn-blue"
        data-testid="mapsite-upgrade-to-root-open"
      >
        {copy.openUpgrade}
      </a>
    </div>
  );
}
