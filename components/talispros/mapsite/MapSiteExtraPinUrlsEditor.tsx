"use client";

import { useState, useTransition } from "react";
import { saveMapSiteListingLinksAction } from "@/app/talispros/mapsite/dashboard-actions";
import { useT } from "@/lib/i18n/client";
import { fmt } from "@/lib/i18n/format";
import { parsePinPresentation } from "@/lib/talispros/mapsite-pin-presentation";
import { DashboardNotice } from "./MapSiteDashboardPanel";
import MapSitePinPresentationEditor, {
  emptyPinPresentationEditorValue,
  type PinPresentationEditorValue,
} from "./MapSitePinPresentationEditor";

export type ExtraPinUrlRow = {
  id: string;
  label: string;
  listingUrl: string | null;
  presentation?: unknown;
};

/**
 * Owner: view, edit and clear the Presentation Page of each extra PIN.
 * Each save writes only that PIN's listing_url and presentation.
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
  onPinUrlSaved?: (pinId: string, url: string | null, presentation?: unknown) => void;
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
  onPinUrlSaved?: (pinId: string, url: string | null, presentation?: unknown) => void;
}) {
  const copy = useT().mapsite.dashboardPage;
  const [value, setValue] = useState<PinPresentationEditorValue>(() =>
    emptyPinPresentationEditorValue(pin.listingUrl ?? "", parsePinPresentation(pin.presentation)),
  );
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const label = pin.label.trim() || fallbackLabel;

  function submit(next: PinPresentationEditorValue, cleared: boolean) {
    setError(null);
    setMessage(null);
    startTransition(async () => {
      const result = await saveMapSiteListingLinksAction({
        mapsiteId,
        fastCode,
        listingUrl: cleared ? "" : next.listingUrl,
        pinId: pin.id,
        presentation: cleared ? parsePinPresentation(null) : parsePinPresentation(next),
      });
      if ("error" in result) {
        setError(result.error);
        return;
      }
      const stored = emptyPinPresentationEditorValue(result.listingUrl ?? "", result.presentation);
      setValue(stored);
      onPinUrlSaved?.(pin.id, result.listingUrl, result.presentation);
      setMessage(cleared ? copy.extraPinUrlCleared : copy.extraPinUrlSaved);
    });
  }

  return (
    <li
      className="space-y-2 rounded-lg border border-neutral-200 bg-white px-3 py-2.5"
      data-testid="mapsite-extra-pin-url-row"
      data-pin-id={pin.id}
    >
      <p className="m-0 text-xs font-medium text-neutral-700">{label}</p>
      <div data-testid="mapsite-extra-pin-url">
        <MapSitePinPresentationEditor fastCode={fastCode} value={value} onChange={setValue} compact />
      </div>
      {message ? <DashboardNotice tone="success">{message}</DashboardNotice> : null}
      {error ? <DashboardNotice tone="error">{error}</DashboardNotice> : null}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => submit(value, false)}
          disabled={pending}
          data-testid="mapsite-extra-pin-url-save"
          className="inline-flex min-h-9 items-center rounded-md bg-[#046BD9] px-4 text-[13px] font-semibold text-white hover:bg-[#0358b3] disabled:opacity-60 tsplits-btn tsplits-btn-blue"
        >
          {pending ? copy.saving : copy.extraPinUrlSave}
        </button>
        <button
          type="button"
          onClick={() => submit(emptyPinPresentationEditorValue(""), true)}
          disabled={pending}
          data-testid="mapsite-extra-pin-url-clear"
          className="inline-flex min-h-9 items-center rounded-md border border-neutral-300 bg-white px-4 text-[13px] font-medium text-neutral-800 hover:bg-neutral-50 disabled:opacity-60 tsplits-btn tsplits-btn-white"
        >
          {copy.extraPinUrlClear}
        </button>
      </div>
    </li>
  );
}
