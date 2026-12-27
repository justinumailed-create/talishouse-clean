"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useT } from "@/lib/i18n/client";
import type { PmcMediaCountry } from "@/lib/talisu/pmc-media-directory";
import type { PinPlacementRow } from "@/lib/talisu/pin-placement-activity";
import { PMC_PATHS } from "@/lib/talispros/mapsite-contract";

type MediaLabels = ReturnType<typeof useT>["pmc"]["media"];

export type MediaDirectoryPinState = {
  typed: string;
  normalized: string | null;
  pins: PinPlacementRow[];
};

function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? "");
}

function PlacementNote({ text, boldWord }: { text: string; boldWord: string }) {
  const at = boldWord ? text.indexOf(boldWord) : -1;
  if (at < 0) return <div>{text}</div>;
  return (
    <div>
      {text.slice(0, at)}
      <strong>{boldWord}</strong>
      {text.slice(at + boldWord.length)}
    </div>
  );
}

function PinResults({
  t,
  pinState,
}: {
  t: MediaLabels;
  pinState: MediaDirectoryPinState;
}) {
  const codeLabel = pinState.normalized ? pinState.normalized.toUpperCase() : "";
  if (!pinState.typed) {
    return (
      <div className="mt-4 text-[15px] text-neutral-700" data-testid="pmc-media-fastcode-prompt">
        {t.activityPrompt}
      </div>
    );
  }
  if (!pinState.normalized) {
    return (
      <div className="mt-4 text-[15px] text-neutral-700" data-testid="pmc-media-fastcode-invalid">
        {t.activityInvalid}
      </div>
    );
  }
  return (
    <div className="mt-4 space-y-3">
      <div className="text-[15px] leading-relaxed text-neutral-800" data-testid="pmc-media-placement-note">
        <PlacementNote text={t.pinsPlacementNote} boldWord={t.countryNoLogActionable} />
      </div>
      {pinState.pins.length === 0 ? (
        <div className="text-[15px] text-neutral-700" data-testid="pmc-media-fastcode-empty">
          {t.activityNoneForCode}
        </div>
      ) : (
        <section
          className="rounded-md border border-black/10 bg-[#f7fbff] px-4 py-3"
          data-testid="pmc-media-fastcode-pins"
          data-fast-code={pinState.normalized}
        >
          <div className="text-[15px] font-semibold text-neutral-950">
            {fill(t.countryPinsLead, { code: codeLabel })}
          </div>
          <div className="mt-1 text-[13px] leading-relaxed text-neutral-600">{t.countryPinsHint}</div>
          <ul className="mt-3 list-none space-y-2 p-0">
            {pinState.pins.map((row, index) => (
              <li
                key={`${row.fastCode}-${row.pin}-${row.placedAt ?? "none"}-${index}`}
                className="flex flex-wrap items-baseline justify-between gap-2 text-[14px] text-neutral-800"
              >
                <span>{row.pin}</span>
                <span className="font-medium text-neutral-600">
                  {row.placedAt
                    ? fill(t.countryPlacedOn, { date: row.placedAt })
                    : t.activityNoDate}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function CountryPanel({
  t,
  country,
  onClose,
}: {
  t: MediaLabels;
  country: PmcMediaCountry;
  onClose: () => void;
}) {
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  if (!mounted) return null;

  const placementText =
    country.location === "Global"
      ? t.countryNoLogGlobal
      : fill(t.countryNoLog, { country: country.location });

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pmc-media-country-title"
      data-testid="pmc-media-country-panel"
      data-country={country.location}
      className="fixed inset-0 z-[200] flex items-end justify-center bg-[#06182f]/70 backdrop-blur-sm sm:items-center sm:p-6"
      onClick={onClose}
    >
      <div
        className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-5 shadow-2xl sm:rounded-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="text-[12px] font-semibold uppercase tracking-wide text-[#046bd9]">
              {t.pageHeading}
            </div>
            <h2
              id="pmc-media-country-title"
              className="mt-1 flex items-center gap-2 text-[22px] font-semibold leading-snug text-neutral-950"
            >
              <span className="text-2xl leading-none" aria-hidden>
                {country.flag}
              </span>
              {country.location}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-xl text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 tsplits-btn tsplits-btn-white"
          >
            ✕
          </button>
        </div>

        <div className="mt-4 space-y-3 text-[15px] leading-relaxed text-neutral-800">
          <div>{fill(t.countryListed, { country: country.location })}</div>
          <div data-testid="pmc-media-country-placement">
            <PlacementNote text={placementText} boldWord={t.countryNoLogActionable} />
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          data-testid="pmc-media-country-close"
          className="mt-5 inline-flex min-h-11 w-full items-center justify-center rounded-md bg-neutral-950 px-4 text-[14px] font-semibold text-white hover:bg-neutral-800 tsplits-btn tsplits-btn-black"
        >
          {t.close}
        </button>
      </div>
    </div>,
    document.body,
  );
}

/**
 * Media Directory: FAST Code PIN lookup at the top, then the country list.
 * Publisher names are not shown (Ralf, Dec 22). Country panels describe
 * placement cycles; PIN results stay with the FAST Code lookup (Ralf, Dec 27).
 */
export default function MediaDirectoryClient({
  countries: allCountries,
  pinState,
  initialCountry = "",
}: {
  countries: PmcMediaCountry[];
  pinState: MediaDirectoryPinState;
  initialCountry?: string;
}) {
  const t = useT().pmc.media;
  const [query, setQuery] = useState("");
  const [openCountry, setOpenCountry] = useState(initialCountry);

  const countries = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allCountries;
    return allCountries.filter((row) => row.location.toLowerCase().includes(q));
  }, [query, allCountries]);

  const selected = allCountries.find((row) => row.location === openCountry) ?? null;

  return (
    <div>
      <form
        method="get"
        action={PMC_PATHS.mediaDirectory}
        className="flex flex-wrap items-end gap-3"
        data-testid="pmc-media-fastcode-form"
      >
        <label className="block min-w-[12rem] flex-1 text-[14px] font-semibold text-neutral-800">
          {t.activityCodeLabel}
          <input
            name="fastCode"
            defaultValue={pinState.typed}
            autoComplete="off"
            spellCheck={false}
            data-testid="pmc-media-fastcode-code"
            className="mt-1.5 block w-full rounded-md border border-black/15 bg-white px-4 py-2.5 font-mono text-[15px] uppercase tracking-wide text-neutral-950 shadow-sm outline-none focus:border-[#046bd9] focus:ring-2 focus:ring-[#046bd9]/20 tsplits-btn tsplits-btn-white"
          />
        </label>
        <button
          type="submit"
          data-testid="pmc-media-fastcode-submit"
          className="inline-flex min-h-11 items-center justify-center rounded-md bg-[#046bd9] px-4 text-[14px] font-semibold text-white hover:bg-[#0358b3] tsplits-btn tsplits-btn-blue"
        >
          {t.activitySubmit}
        </button>
      </form>

      <PinResults t={t} pinState={pinState} />

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.search}
          className="w-full max-w-sm rounded-md border border-black/15 bg-white px-4 py-2.5 text-sm shadow-sm outline-none focus:border-[#046bd9] focus:ring-2 focus:ring-[#046bd9]/20 tsplits-btn tsplits-btn-white"
        />
        <span className="text-sm font-semibold text-neutral-500">
          {t.count.replace("{n}", String(countries.length))}
        </span>
      </div>
      <div className="mt-3 text-[14px] text-neutral-700">{t.countryHint}</div>

      <ul
        className="mt-5 grid list-none grid-cols-1 gap-2 p-0 sm:grid-cols-2"
        data-testid="pmc-media-countries"
      >
        {countries.map((row) => (
          <li key={row.location}>
            <button
              type="button"
              data-testid="pmc-media-country"
              data-country={row.location}
              onClick={() => setOpenCountry(row.location)}
              className="flex w-full cursor-pointer items-center gap-3 rounded-md border border-black/10 bg-white px-4 py-3 text-left text-[15px] font-semibold text-neutral-900 shadow-sm hover:border-[#046bd9]/40 hover:bg-[#f4f9ff] tsplits-btn tsplits-btn-white"
            >
              <span className="text-xl leading-none" aria-hidden>
                {row.flag}
              </span>
              <span className="min-w-0 flex-1">{row.location}</span>
            </button>
          </li>
        ))}
      </ul>

      {selected ? (
        <CountryPanel
          t={t}
          country={selected}
          onClose={() => setOpenCountry("")}
        />
      ) : null}
    </div>
  );
}
