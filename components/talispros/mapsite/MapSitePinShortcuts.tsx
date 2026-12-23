"use client";

import type { MapEnginePin } from "@/lib/talismaps/map-engine";
import { useT } from "@/lib/i18n/client";
import { fmt } from "@/lib/i18n/format";

/**
 * Shortcuts to the other PINs on this Mapsite (Arun, Dec 13). Once a PIN card
 * is open the map is zoomed in close, so the other PINs are usually off screen.
 * Each chip moves the map to that PIN and opens its card in place of the
 * current one.
 */
export default function MapSitePinShortcuts({
  pins,
  selectedPinId,
  onPick,
  onShowAll,
}: {
  pins: ReadonlyArray<MapEnginePin>;
  selectedPinId: string | null;
  onPick: (pinId: string) => void;
  /**
   * Compact (mobile) layout only: on phones the open PIN card covers the
   * left card's Show All button, so the bar offers Show All too (Arun, Dec 13).
   */
  onShowAll?: () => void;
}) {
  const t = useT().mapsite;
  const copy = t.pinShortcuts;
  const others = pins.filter(
    (pin) => pin.id !== selectedPinId && !(pin.metadata as { partner?: boolean } | undefined)?.partner,
  );
  if (others.length === 0) return null;
  return (
    <nav
      aria-label={copy.title}
      data-testid="mapsite-pin-shortcuts"
      className="fixed bottom-[4.5rem] left-1/2 z-30 flex max-w-[92vw] -translate-x-1/2 items-center gap-2 rounded-2xl bg-white/95 px-3 py-2 shadow-[0_8px_24px_rgba(0,0,0,0.28)] ring-1 ring-black/10 sm:bottom-4 sm:left-auto sm:right-4 sm:max-w-[min(34rem,60vw)] sm:translate-x-0"
    >
      <span className="shrink-0 text-[11px] font-semibold uppercase tracking-wide text-neutral-600">
        {copy.title}
      </span>
      {onShowAll ? (
        <button
          type="button"
          onClick={onShowAll}
          aria-label={t.leftCard.showAllAria}
          data-testid="mapsite-pin-shortcuts-show-all"
          className="shrink-0 rounded-md bg-[#035bb8] px-3 py-1.5 text-[13px] font-semibold text-white ring-1 ring-[#035bb8] transition hover:bg-[#024a94] tsplits-btn tsplits-btn-blue-deep"
        >
          {t.leftCard.showAll}
        </button>
      ) : null}
      <ul className="m-0 flex min-w-0 list-none items-center gap-1.5 overflow-x-auto p-0">
        {others.map((pin, index) => (
          <li key={pin.id} className="shrink-0">
            <button
              type="button"
              onClick={() => onPick(pin.id)}
              data-testid="mapsite-pin-shortcut"
              className="max-w-[14rem] truncate rounded-md bg-neutral-50 px-3 py-1.5 text-[13px] font-medium text-neutral-900 ring-1 ring-black/10 transition hover:bg-[#035bb8] hover:text-white tsplits-btn tsplits-btn-blue-deep"
            >
              {pin.label?.trim() || fmt(copy.untitled, { n: String(index + 1) })}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
