"use client";

import type { ReactElement } from "react";
import Image from "next/image";
import Link from "next/link";
import type { TalisUMktsPin } from "@/lib/talisu/markets-pins";
import { TALISU_MKTS_DEMO_HREF, TALISU_MKTS_HEADER_MARKETS_DROPDOWN } from "@/lib/talisu/markets-pins";
import { useT } from "@/lib/i18n/client";
import { ADVISER_METAL_BG } from "@/components/talisu/AdviserLayout";
import {
  METAL_TAB,
  METAL_TAB_LABEL,
  METAL_TAB_SHEEN,
  METAL_TAB_UNSELECTED,
} from "@/components/talisu/metal-tab";

/** Country buttons use the metal tabs from Aisha's structure picker (/talisu/reg). */
const MARKET_BUTTON = `${METAL_TAB} ${METAL_TAB_UNSELECTED}`;

function menuHref(menuKey: "usa" | "canada" | "agreement"): string {
  const item = TALISU_MKTS_HEADER_MARKETS_DROPDOWN.find((entry) => entry.menuKey === menuKey);
  return item?.href ?? "/home-market";
}

type Props = {
  /** Kept for callers; the panel no longer lists PINs (PIN-only navigation). */
  pins?: readonly TalisUMktsPin[];
  selectedPinId?: string | null;
  onSelectPin?: (pinId: string) => void;
  /** Which market map this panel sits on; that market's button is selected. */
  region?: "ca" | "us";
};

/**
 * Do More left panel: title, USA and Canada (both open Claim), then the
 * Service Agreement (existing contract page), then the PMC bullets.
 */
const TalisUMarketsSidebar: (props: Props) => ReactElement = ({ region = "ca" }) => {
  const t = useT();
  const m = t.markets;

  return (
    <aside
      className="relative z-20 flex w-full flex-col p-3 lg:pointer-events-none lg:absolute lg:left-3 lg:top-3 lg:max-h-[calc(100%-1.5rem)] lg:w-[min(92vw,20.5rem)] lg:p-0"
      data-testid="mkts-sidebar"
      data-region={region}
    >
      <div className="pointer-events-auto flex min-h-0 flex-col overflow-y-auto rounded-2xl bg-white shadow-[0_12px_36px_rgba(0,0,0,0.18)] ring-1 ring-black/5">
        <div className="px-4 pb-4 pt-3.5">
          <Image
            src="/talisu/mkts/talisu-mark.png"
            alt={m.logoAlt}
            width={72}
            height={78}
            className="h-16 w-auto rounded-md object-contain"
            data-testid="mkts-windswept-logo"
          />
          <h1
            data-testid="do-more-title"
            className="m-0 mt-3 text-[18px] font-semibold leading-tight text-neutral-950"
          >
            {t.nav.markets}
          </h1>
          {/* USA and Canada open Claim. Plain anchors so the Claim page loads fully. */}
          <nav className="mt-3 flex flex-col gap-2.5" data-testid="mkts-site-links">
            <a
              href={menuHref("usa")}
              className={MARKET_BUTTON}
              style={{ backgroundImage: ADVISER_METAL_BG }}
              data-testid="mkts-link-usa"
            >
              <span className={METAL_TAB_SHEEN} aria-hidden />
              <span className={METAL_TAB_LABEL}>{t.nav.marketsMenu.usa}</span>
            </a>
            <a
              href={menuHref("canada")}
              className={MARKET_BUTTON}
              style={{ backgroundImage: ADVISER_METAL_BG }}
              data-testid="mkts-link-canada"
            >
              <span className={METAL_TAB_SHEEN} aria-hidden />
              <span className={METAL_TAB_LABEL}>{t.nav.marketsMenu.canada}</span>
            </a>
          </nav>
          <Link
            href={menuHref("agreement")}
            data-testid="mkts-link-service-agreement"
            className="mt-2.5 inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-[#046BD9] px-4 text-center text-[15px] font-semibold text-[#046BD9]"
          >
            {t.pmc.contract.title}
          </Link>
          <Link
            href={TALISU_MKTS_DEMO_HREF}
            data-testid="mkts-claim-market"
            className="mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-[#046BD9] px-4 text-[16px] font-semibold text-white"
          >
            {m.claimMarket}
          </Link>
          <ul className="mt-3.5 space-y-1.5">
            {m.pmcBullets.map((bullet) => (
              <li
                key={bullet}
                className="flex gap-2 text-[11.5px] leading-[1.3] text-neutral-800"
              >
                <span className="mt-[5px] h-1 w-1 shrink-0 rounded-full bg-neutral-800" />
                <span>{bullet}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </aside>
  );
};

export default TalisUMarketsSidebar;
