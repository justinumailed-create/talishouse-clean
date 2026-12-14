"use client";

import { useEffect, useState, type KeyboardEvent } from "react";
import GoogleAddressInput from "@/components/build-mapsite/GoogleAddressInput";
import { useT } from "@/lib/i18n/client";
import { placedHomeMarket, isPlacedHomeMarket, type HomeMarketPin } from "@/lib/talisu/north-america-markets";
import HomeMarketMap, { lookupHomeMarketQuery } from "./HomeMarketMap";
import HomeMarketPersonalize from "./HomeMarketPersonalize";

/**
 * Public Home Market page (Claim in the nav). Left column, top to bottom:
 * one Address field, then the visitor PIN card with its Personalize button
 * right under it (Ralf, Dec 13: no Contact Us here, Personalize at the top).
 * The map stays on the right, including the Windswept Talishouse pin.
 * `?market=pin-<lat>_<lng>&place=<label>` reopens Personalize.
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
      <aside className="order-1 flex flex-col border-b border-neutral-200 px-5 py-5 sm:px-8 lg:overflow-y-auto lg:border-b-0 lg:border-r lg:py-8">
        <div className="mx-auto flex w-full max-w-lg flex-1 flex-col">
          <HomeMarketPlaceFields
            placed={placed}
            onPlace={setPlaced}
            onPersonalize={setMarket}
            pinHost={pinHost}
            pinSlotRef={setPinHost}
          />
        </div>
      </aside>
      <section className="order-2 flex min-h-0 flex-col">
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

/** One address field. A full address or a ZIP / postal code both geocode from here. */
function HomeMarketPlaceFields({
  placed,
  onPlace,
  onPersonalize,
  pinHost,
  pinSlotRef,
}: {
  placed: HomeMarketPin | null;
  onPlace: (market: HomeMarketPin) => void;
  onPersonalize: (market: HomeMarketPin) => void;
  pinHost: HTMLDivElement | null;
  pinSlotRef: (node: HTMLDivElement | null) => void;
}) {
  const t = useT().homeMarket;
  const [address, setAddress] = useState("");
  const [notFound, setNotFound] = useState(false);
  const [busy, setBusy] = useState(false);
  /** Greyed out until an address is entered (or a PIN is placed on the map). */
  const canPersonalize = address.trim().length > 0 || placed !== null;

  function place(latitude: number, longitude: number, label: string): HomeMarketPin | null {
    const market = placedHomeMarket({ latitude, longitude, address: label });
    if (!market) {
      setNotFound(true);
      return null;
    }
    setNotFound(false);
    onPlace(market);
    return market;
  }

  async function searchQuery(query: string): Promise<HomeMarketPin | null> {
    const found = await lookupHomeMarketQuery(query);
    if (!found) {
      setNotFound(true);
      return null;
    }
    return place(found.latitude, found.longitude, found.address);
  }

  function onAddressKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter") return;
    event.preventDefault();
    void searchQuery(address);
  }

  /** Personalize from the slot: the placed PIN, or the typed address looked up first. */
  async function personalizeFromSlot() {
    if (!canPersonalize || busy) return;
    const typed = address.trim();
    if (placed && (!typed || typed === placed.address)) {
      onPersonalize(placed);
      return;
    }
    setBusy(true);
    try {
      const market = typed ? await searchQuery(typed) : placed;
      if (market) onPersonalize(market);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div data-testid="home-market-search">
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
      <div ref={pinSlotRef} className="mt-6" data-testid="home-market-pin-slot">
        {placed && pinHost ? null : (
          <button
            type="button"
            onClick={() => void personalizeFromSlot()}
            disabled={!canPersonalize || busy}
            aria-disabled={!canPersonalize || busy}
            data-testid="home-market-personalize-slot"
            className="flex h-11 w-full items-center justify-center rounded-full bg-[#046BD9] text-[15px] font-semibold text-white shadow-[0_6px_14px_rgba(4,107,217,0.3)] transition hover:bg-[#0558b3] disabled:cursor-not-allowed disabled:bg-neutral-300 disabled:text-neutral-500 disabled:shadow-none disabled:hover:bg-neutral-300"
          >
            {t.personalize}
          </button>
        )}
      </div>
    </>
  );
}
