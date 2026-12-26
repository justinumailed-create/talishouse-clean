"use client";

import type { ReactElement } from "react";
import Link from "next/link";
import type { TalisUMktsPin } from "@/lib/talisu/markets-pins";
import { ROUTES } from "@/lib/routes";
import { useT } from "@/lib/i18n/client";
import { fmt } from "@/lib/i18n/format";
import { ADVISER_METAL_BG } from "@/components/talisu/AdviserLayout";
import {
  METAL_TAB,
  METAL_TAB_LABEL,
  METAL_TAB_SHEEN,
  METAL_TAB_UNSELECTED,
} from "@/components/talisu/metal-tab";

/** Country buttons use the metal tabs from Aisha's structure picker (/talisu/reg). */
const MARKET_BUTTON = `${METAL_TAB} ${METAL_TAB_UNSELECTED}`;

function menuHref(menuKey: "usa" | "canada"): string {
  // USA and Canada open that country's own pins map, not Claim.
  return menuKey === "usa" ? ROUTES.TALISU_US_MARKETS : ROUTES.TALISU_MARKETS;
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
 * Do More left panel: USA Pins and Canada Pins (each opens that country's
 * pins map), small Terms of Service and Privacy Policy links, then how a market
 * is defined by location and size (Ralf, Dec 13).
 */
const TalisUMarketsSidebar: (props: Props) => ReactElement = ({ region = "ca" }) => {
  const t = useT();
  const m = t.markets;

  return (
    <aside
      className="relative z-20 flex w-full flex-col p-3 lg:pointer-events-none lg:absolute lg:bottom-3 lg:left-3 lg:top-auto lg:max-h-[calc(100%-1.5rem)] lg:w-[min(86vw,17rem)] lg:p-0"
      data-testid="mkts-sidebar"
      data-region={region}
    >
      <div className="pointer-events-auto flex min-h-0 flex-col overflow-y-auto rounded-2xl bg-white shadow-[0_12px_36px_rgba(0,0,0,0.18)] ring-1 ring-black/5">
        <div className="px-4 py-4 lg:px-3 lg:py-3">
          {/* USA and Canada open their own pins maps. */}
          <nav className="flex flex-col gap-2.5" data-testid="mkts-site-links">
            <a
              href={menuHref("usa")}
              className={`${MARKET_BUTTON} lg:min-h-12`}
              style={{ backgroundImage: ADVISER_METAL_BG }}
              data-testid="mkts-link-usa"
            >
              <span className={METAL_TAB_SHEEN} aria-hidden />
              <span className={METAL_TAB_LABEL}>{t.nav.marketsMenu.usa}</span>
            </a>
            <a
              href={menuHref("canada")}
              className={`${MARKET_BUTTON} lg:min-h-12`}
              style={{ backgroundImage: ADVISER_METAL_BG }}
              data-testid="mkts-link-canada"
            >
              <span className={METAL_TAB_SHEEN} aria-hidden />
              <span className={METAL_TAB_LABEL}>{t.nav.marketsMenu.canada}</span>
            </a>
          </nav>
          <div className="mt-3 flex items-center justify-center gap-4 text-[12.5px] lg:mt-2.5" data-testid="mkts-legal-links">
            <Link
              href={ROUTES.TERMS}
              data-testid="mkts-link-terms"
              className="font-semibold text-[#046BD9] underline-offset-2 hover:underline"
            >
              {m.termsLink}
            </Link>
            <Link
              href={ROUTES.PRIVACY}
              data-testid="mkts-link-privacy"
              className="font-semibold text-[#046BD9] underline-offset-2 hover:underline"
            >
              {m.privacyLink}
            </Link>
          </div>
          <ul className="mt-3.5 space-y-1.5 lg:mt-2.5 lg:space-y-1" data-testid="mkts-market-definition">
            {m.marketBullets.map((bullet) => (
              <li
                key={bullet}
                className="flex gap-2 text-[11.5px] leading-[1.3] text-neutral-800 lg:text-[11px]"
              >
                <span className="mt-[5px] h-1 w-1 shrink-0 rounded-full bg-neutral-800" />
                <span>{fmt(bullet, { radius: m.marketRadius[region] })}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </aside>
  );
};

export default TalisUMarketsSidebar;
