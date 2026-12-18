"use client";

import { useState, useTransition } from "react";
import { saveMapSiteListingLinksAction } from "@/app/talispros/mapsite/dashboard-actions";
import { useT } from "@/lib/i18n/client";
import { fmt } from "@/lib/i18n/format";
import { DashboardNotice } from "./MapSiteDashboardPanel";

export type ExtraPinUrlRow = { id: string; label: string; listingUrl: string | null };

/**
 * Owner: view, edit and clear the URL button of each extra PIN (Arun, Dec 18:
 * "add the edit option for later"). Each save writes only that PIN's
 * mapsite_additional_pins.listing_url.
 */
export default function MapSiteExtraPinUrlsEditor({
  mapsiteId,
  fastCode,
  pins,
  onPinUrlSaved,
}: {
  mapsiteId: string;
  fastCode: string;
  pins: ExtraPinUrlRow[];
  onPinUrlSaved?: (pinId: string, url: string | null) => void;
}) {
  const copy = useT().mapsite.dashboardPage;
  if (pins.length === 0) return null;
  return (
    <div className="space-y-3 border-t border-neutral-200 pt-4" data-testid="mapsite-extra-pin-urls">
      <p className="text-[13px] font-semibold text-neutral-800">{copy.extraPinUrls}</p>
      <p className="text-[12px] leading-relaxed text-neutral-500">{copy.extraPinUrlsIntro}</p>
      <ul className="space-y-3">
        {pins.map((pin, index) => (
          <ExtraPinUrlItem
            key={pin.id}
            mapsiteId={mapsiteId}
            fastCode={fastCode}
            pin={pin}
            fallbackLabel={fmt(copy.extraPinFallback, { n: index + 2 })}
            onPinUrlSaved={onPinUrlSaved}
          />
        ))}
      </ul>
    </div>
  );
}

function ExtraPinUrlItem({
  mapsiteId,
  fastCode,
  pin,
  fallbackLabel,
  onPinUrlSaved,
}: {
  mapsiteId: string;
  fastCode: string;
  pin: ExtraPinUrlRow;
  fallbackLabel: string;
  onPinUrlSaved?: (pinId: string, url: string | null) => void;
}) {
  const copy = useT().mapsite.dashboardPage;
  const [saved, setSaved] = useState(pin.listingUrl ?? "");
  const [value, setValue] = useState(pin.listingUrl ?? "");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const label = pin.label.trim() || fallbackLabel;

  function submit(next: string, cleared: boolean) {
    setError(null);
    setMessage(null);
    startTransition(async () => {
      const result = await saveMapSiteListingLinksAction({
        mapsiteId,
        fastCode,
        listingUrl: next,
        pinId: pin.id,
      });
      if ("error" in result) {
        setError(result.error);
        return;
      }
      const stored = result.listingUrl ?? "";
      setSaved(stored);
      setValue(stored);
      onPinUrlSaved?.(pin.id, result.listingUrl);
      setMessage(cleared ? copy.extraPinUrlCleared : copy.extraPinUrlSaved);
    });
  }

  return (
    <li
      className="space-y-2 rounded-lg border border-neutral-200 bg-white px-3 py-2.5"
      data-testid="mapsite-extra-pin-url-row"
      data-pin-id={pin.id}
    >
      <label className="block text-xs font-medium text-neutral-700">
        {label}
        <input
          type="url"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="https://"
          autoComplete="off"
          data-testid="mapsite-extra-pin-url"
          className="mt-1 block w-full rounded-md border border-neutral-300 px-3 py-2 text-[14px] text-neutral-950"
        />
      </label>
      {message ? <DashboardNotice tone="success">{message}</DashboardNotice> : null}
      {error ? <DashboardNotice tone="error">{error}</DashboardNotice> : null}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => submit(value, false)}
          disabled={pending || value.trim() === saved}
          data-testid="mapsite-extra-pin-url-save"
          className="inline-flex min-h-9 items-center rounded-full bg-[#046BD9] px-4 text-[13px] font-semibold text-white hover:bg-[#0358b3] disabled:opacity-60"
        >
          {pending ? copy.saving : copy.extraPinUrlSave}
        </button>
        <button
          type="button"
          onClick={() => submit("", true)}
          disabled={pending || !saved}
          data-testid="mapsite-extra-pin-url-clear"
          className="inline-flex min-h-9 items-center rounded-full border border-neutral-300 bg-white px-4 text-[13px] font-medium text-neutral-800 hover:bg-neutral-50 disabled:opacity-60"
        >
          {copy.extraPinUrlClear}
        </button>
      </div>
    </li>
  );
}
