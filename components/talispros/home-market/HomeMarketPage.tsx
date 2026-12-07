"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useT } from "@/lib/i18n/client";
import { ASSISTANT_PERSONAS } from "@/lib/talispros/assistant-personas";
import { isPlacedHomeMarket, type HomeMarketPin } from "@/lib/talisu/north-america-markets";
import RequestContactForm from "@/components/talispros/RequestContactForm";
import HomeMarketMap from "./HomeMarketMap";
import HomeMarketPersonalize from "./HomeMarketPersonalize";

/**
 * Public Home Market page (Ralf, Nov 21, 22 and 23): Aisha with the one
 * headline and example Brokerage and Agent particulars on the left, the map
 * on the right. The visitor places their own PIN (no fixed market PINs), then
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
        <AishaColumn />
      </aside>
      <section className="order-1 flex min-h-0 flex-col lg:order-2">
        {/* Header, then the headline directly above the map on every screen size (Ralf, Nov 23). */}
        <div className="bg-white px-5 pb-2 pt-2.5 text-center sm:px-6">
          <p className="m-0 text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-500" data-testid="home-market-kicker">
            {t.kicker}
          </p>
          <h1
            className="m-0 mt-1 text-[17px] font-semibold leading-snug text-neutral-950 sm:text-[20px]"
            style={{ color: "#0a0a0a", fontSize: "clamp(17px, 1.6vw, 20px)", marginBottom: 0 }}
            data-testid="home-market-title"
          >
            {t.title}
          </h1>
          <p className="m-0 mt-1 text-[14px] font-medium text-neutral-900" data-testid="home-market-enter-address">
            {t.enterAddress}
          </p>
          <p className="m-0 text-[12px] text-neutral-600" data-testid="home-market-propose-project">
            {t.proposeWithoutRegistering}
          </p>
          <p className="m-0 mt-1 text-[11px] leading-snug text-neutral-500" data-testid="home-market-select-pin">
            {t.selectPin}
          </p>
        </div>
        <div className="relative h-[70dvh] min-h-[24rem] lg:h-auto lg:min-h-0 lg:flex-1">
          <HomeMarketMap placed={placed} onPlace={setPlaced} onPersonalize={setMarket} />
        </div>
      </section>
    </div>
  );
}

/** Left column: Aisha, then example particulars showing what the visitor's page will carry. */
function AishaColumn() {
  const t = useT().homeMarket;
  return (
    <>
      <div className="flex items-center gap-4">
        <span className="relative h-24 w-24 shrink-0 overflow-hidden rounded-full bg-neutral-200 shadow-[0_8px_20px_rgba(0,0,0,0.16)] ring-1 ring-black/10 sm:h-28 sm:w-28">
          <Image
            src={ASSISTANT_PERSONAS.aisha.portraitSrc}
            alt={t.aishaName}
            fill
            priority
            sizes="112px"
            className="object-cover"
            style={{ objectPosition: "center 16%" }}
          />
        </span>
        <div>
          <p className="m-0 text-[12px] font-semibold uppercase tracking-[0.14em] text-[#046BD9]">{t.aishaRole}</p>
          <p className="m-0 mt-0.5 text-[22px] font-semibold text-neutral-950">{t.aishaName}</p>
        </div>
      </div>

      <div className="mt-6 overflow-hidden rounded-2xl bg-white shadow-[0_4px_18px_rgba(0,0,0,0.08)] ring-1 ring-black/5" data-testid="home-market-sample">
        <div className="flex items-center justify-between bg-[#046BD9] px-4 py-2.5 text-white">
          <span className="text-[15px] font-semibold">{t.sampleBrokerage}</span>
          <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.12em]">
            {t.sampleTag}
          </span>
        </div>
        <dl className="m-0 grid gap-2.5 px-4 py-4 text-[14px]">
          <Row label={t.sampleRole} value={t.sampleAgent} />
          <Row label="☎" value={t.samplePhone} />
          <Row label="✉" value={t.sampleEmail} />
        </dl>
      </div>
      <p className="mt-5 text-[14px] leading-relaxed text-neutral-600">{t.intro}</p>
      <ContactUs />
    </>
  );
}

/** Contact Us on the left-hand side (Ralf, launch checklist): opens a short form. */
function ContactUs() {
  const t = useT().homeMarket;
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-6 border-t border-neutral-200 pt-5" data-testid="home-market-contact-us">
      {open ? (
        <RequestContactForm
          channel="contact-us"
          title={t.contactUsTitle}
          submitLabel={t.contactUsSubmit}
          messageRequired
          testId="home-market-contact-form"
        />
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          data-testid="home-market-contact-us-button"
          className="inline-flex min-h-10 items-center justify-center rounded-full border border-[#046BD9] px-5 text-[14px] font-semibold text-[#046BD9] hover:bg-[#046BD9] hover:text-white"
        >
          {t.contactUs}
        </button>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-neutral-100 pb-2 last:border-b-0 last:pb-0">
      <dt className="text-[12px] font-medium text-neutral-500">{label}</dt>
      <dd className="m-0 text-right font-medium text-neutral-900">{value}</dd>
    </div>
  );
}
