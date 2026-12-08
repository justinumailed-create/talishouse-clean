"use client";

import { useEffect, useState } from "react";
import { useT } from "@/lib/i18n/client";
import RequestContactForm from "@/components/talispros/RequestContactForm";
import { isPlacedHomeMarket, type HomeMarketPin } from "@/lib/talisu/north-america-markets";
import HomeMarketMap from "./HomeMarketMap";
import HomeMarketPersonalize from "./HomeMarketPersonalize";

/**
 * Public Home Market page (Ralf, Nov 21 to Dec 8): the Contact Us form on
 * the left (same form and submit route as /contact), the full map on the right. The visitor places their own PIN (no fixed market PINs), then
 * Personalize builds their Mapsite behind the form.
 * `?market=pin-<lat>_<lng>&place=<label>` reopens Personalize directly.
 */
export default function HomeMarketPage({ initialMarket = null }: { initialMarket?: HomeMarketPin | null }) {
  const t = useT().homeMarket;
  const [market, setMarket] = useState<HomeMarketPin | null>(initialMarket);
  /** The visitor's own PIN, kept when they go back to the map. */
  const [placed, setPlaced] = useState<HomeMarketPin | null>(() =>
    isPlacedHomeMarket(initialMarket) ? initialMarket : null,
  );

  useEffect(() => {
    const url = new URL(window.location.href);
    if (market) {
      url.searchParams.set("market", market.id);
      if (market.address) url.searchParams.set("place", market.address);
      else url.searchParams.delete("place");
    } else {
      url.searchParams.delete("market");
      url.searchParams.delete("place");
    }
    window.history.replaceState(window.history.state, "", url.toString());
  }, [market]);

  if (market) {
    return <HomeMarketPersonalize key={market.id} market={market} onBack={() => setMarket(null)} />;
  }

  return (
    <div
      className="flex min-h-0 flex-1 flex-col lg:grid lg:grid-cols-[40%_60%] lg:overflow-hidden"
      data-testid="home-market-page"
    >
      <aside className="order-2 flex flex-col border-t border-neutral-200 px-5 py-6 sm:px-8 lg:order-1 lg:overflow-y-auto lg:border-r lg:border-t-0 lg:py-8">
        <ContactColumn />
      </aside>
      <section className="order-1 flex min-h-0 flex-col lg:order-2">
        {/* Map only on the right, no write-up text (Ralf, Dec 8). The page title stays for screen readers. */}
        <h1 className="sr-only" data-testid="home-market-title">
          {t.title}
        </h1>
        <div className="relative h-[70dvh] min-h-[24rem] lg:h-auto lg:min-h-0 lg:flex-1">
          <HomeMarketMap placed={placed} onPlace={setPlaced} onPersonalize={setMarket} />
        </div>
      </section>
    </div>
  );
}

/** Left column: the same contact form as the Contact Us page (Ralf, Dec 8). */
function ContactColumn() {
  const t = useT().contactPage;
  return (
    <div className="mx-auto w-full max-w-lg" data-testid="home-market-contact-column">
      <p className="m-0 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#046BD9]">{t.kicker}</p>
      <h2 className="m-0 mt-2 text-[28px] font-semibold text-neutral-950">{t.title}</h2>
      <p className="mt-3 mb-6 text-[15px] leading-relaxed text-neutral-600">{t.intro}</p>
      <div className="rounded-2xl bg-white p-5 shadow-[0_4px_18px_rgba(0,0,0,0.08)] ring-1 ring-black/5 sm:p-6">
        <RequestContactForm
          channel="contact-us"
          title={t.title}
          submitLabel={t.submit}
          messageRequired
          testId="home-market-contact-form"
        />
      </div>
    </div>
  );
}
