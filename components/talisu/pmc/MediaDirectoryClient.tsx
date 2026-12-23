"use client";

import { useMemo, useState } from "react";
import { useT } from "@/lib/i18n/client";
import type { PmcMediaCountry } from "@/lib/talisu/pmc-media-directory";

/**
 * Country list for the Media Directory. Outlet identities are not shown
 * (Ralf, Dec 22): there are no arrangements with those publishers.
 */
export default function MediaDirectoryClient({
  countries: allCountries,
}: {
  countries: PmcMediaCountry[];
}) {
  const t = useT().pmc.media;
  const [query, setQuery] = useState("");

  const countries = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allCountries;
    return allCountries.filter((row) => row.location.toLowerCase().includes(q));
  }, [query, allCountries]);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.search}
          className="w-full max-w-sm rounded-md border border-black/15 bg-white px-4 py-2.5 text-sm shadow-sm outline-none focus:border-[#0069CF] focus:ring-2 focus:ring-[#0069CF]/20 tsplits-btn tsplits-btn-white"
        />
        <span className="text-sm font-semibold text-neutral-500">
          {t.count.replace("{n}", String(countries.length))}
        </span>
      </div>

      <ul
        className="mt-5 grid list-none grid-cols-1 gap-2 p-0 sm:grid-cols-2"
        data-testid="pmc-media-countries"
      >
        {countries.map((row) => (
          <li
            key={row.location}
            className="flex items-center gap-3 rounded-2xl border border-black/10 bg-white px-4 py-3 text-[15px] font-semibold text-neutral-900 shadow-sm"
          >
            <span className="text-xl leading-none" aria-hidden>
              {row.flag}
            </span>
            {row.location}
          </li>
        ))}
      </ul>
    </div>
  );
}
