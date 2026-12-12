"use client";

import { useEffect, useState, type KeyboardEvent } from "react";
import GoogleAddressInput from "@/components/build-mapsite/GoogleAddressInput";
import { useT } from "@/lib/i18n/client";
import RequestContactForm from "@/components/talispros/RequestContactForm";
import TalisprosHomeFastCodeEntry from "@/components/talispros/TalisprosHomeFastCodeEntry";
import { placedHomeMarket, isPlacedHomeMarket, type HomeMarketPin } from "@/lib/talisu/north-america-markets";
import HomeMarketMap, { lookupHomeMarketQuery } from "./HomeMarketMap";
import HomeMarketPersonalize from "./HomeMarketPersonalize";

/**
 * Public Home Market page (Claim in the nav). Left column, top to bottom:
 * an existing FAST Code entry, one Address field, Contact Us,
 * then the visitor PIN. The map stays on the right, including the Windswept
 * Talishouse pin. `?market=pin-<lat>_<lng>&place=<label>` reopens Personalize.
 */
export default function HomeMarketPage({ initialMarket = null }: { initialMarket?: HomeMarketPin | null }) {
  const t = useT().homeMarket;
  const [market, setMarket] = useState<HomeMarketPin | null>(initialMarket);
  /** The visitor's own PIN, kept when they go back to the map. */
  const [placed, setPlaced] = useState<HomeMarketPin | null>(() =>
    isPlacedHomeMarket(initialMarket) ? initialMarket : null,
  );
  const [pinHost, setPinHost] = useState<HTMLDivElement | null>(null);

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
        <div className="mx-auto flex w-full max-w-lg flex-1 flex-col">
          <ClaimFastCodeEntry />
          <HomeMarketPlaceFields onPlace={setPlaced} />
          <div className="mt-8">
            <ContactColumn />
          </div>
          <div ref={setPinHost} className="mt-auto pt-8" data-testid="home-market-pin-slot">
            {placed ? null : (
              <p
                className="m-0 w-fit rounded-full bg-black/55 px-3 py-1 text-[12px] font-medium text-white"
                style={{ color: "#fff" }}
              >
                {t.searchHint}
              </p>
            )}
          </div>
        </div>
      </aside>
      <section className="order-1 flex min-h-0 flex-col lg:order-2">
        {/* Map only on the right, no write-up text (Ralf, Dec 8). The page title stays for screen readers. */}
        <h1 className="sr-only" data-testid="home-market-title">
          {t.title}
        </h1>
        <div className="relative h-[70dvh] min-h-[24rem] lg:h-auto lg:min-h-0 lg:flex-1">
          <HomeMarketMap placed={placed} onPlace={setPlaced} onPersonalize={setMarket} pinHost={pinHost} />
        </div>
      </section>
    </div>
  );
}

/**
 * Existing FAST Code holders (for example DC06 from a demo Mapsite).
 * Reuses the homepage lookup, which opens that code's account and does not
 * issue a new code. New codes stay on Register.
 */
function ClaimFastCodeEntry() {
  const t = useT();
  return (
    <div data-testid="claim-fast-code-entry">
      <TalisprosHomeFastCodeEntry
        embedded
        prompt={t.homeMarket.haveFastCode}
        submitLabel={t.nav.mapsitesMenu.submit}
        inputId="claim-fast-code"
      />
      <div className="mt-4 flex items-center gap-3" data-testid="claim-or-divider">
        <span className="h-px flex-1 bg-neutral-200" aria-hidden />
        <p className="m-0 shrink-0 text-center text-[12px] text-neutral-500">{t.homeMarket.orClaimBelow}</p>
        <span className="h-px flex-1 bg-neutral-200" aria-hidden />
      </div>
    </div>
  );
}

/** One address field. A full address or a ZIP / postal code both geocode from here. */
function HomeMarketPlaceFields({ onPlace }: { onPlace: (market: HomeMarketPin) => void }) {
  const t = useT().homeMarket;
  const [address, setAddress] = useState("");
  const [notFound, setNotFound] = useState(false);

  function place(latitude: number, longitude: number, label: string) {
    const market = placedHomeMarket({ latitude, longitude, address: label });
    if (!market) {
      setNotFound(true);
      return;
    }
    setNotFound(false);
    onPlace(market);
  }

  async function searchQuery(query: string) {
    const found = await lookupHomeMarketQuery(query);
    if (!found) {
      setNotFound(true);
      return;
    }
    place(found.latitude, found.longitude, found.address);
  }

  function onAddressKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter") return;
    event.preventDefault();
    void searchQuery(address);
  }

  return (
    <div className="mt-5" data-testid="home-market-search">
      <GoogleAddressInput
        id="home-market-address"
        inputTestId="home-market-address"
        label={t.addressLabel}
        value={address}
        onChange={(value) => {
          setAddress(value);
          setNotFound(false);
        }}
        onPlaceSelected={(picked) => {
          setAddress(picked.address);
          setNotFound(false);
          place(Number(picked.latitude), Number(picked.longitude), picked.address);
        }}
        onKeyDown={onAddressKeyDown}
        placeholder={t.searchPlaceholder}
        placeTypes={["geocode"]}
        countries={["ca", "us"]}
        autoComplete="off"
        ignorePasswordManagers
        fallbackHintText=" "
      />
      {notFound ? (
        <p role="alert" className="m-0 mt-2 text-[13px] text-red-700">
          {t.searchNotFound}
        </p>
      ) : null}
    </div>
  );
}

/** Left column: the same contact form as the Contact Us page (Ralf, Dec 8). */
function ContactColumn() {
  const t = useT().contactPage;
  return (
    <div className="w-full" data-testid="home-market-contact-column">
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
