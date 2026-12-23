"use client";

import type { AutoTebBuildLayout, AutoTebBuildListing } from "@/lib/talispros/auto-teb-collection";
import type { AutoTebMarket } from "@/lib/talispros/auto-teb-markets";
import AutoTebMarketMap from "@/components/talispros/auto-teb/AutoTebMarketMap";

type Labels = {
  buildHeading: string;
  listingsPlaced: string;
  layoutFull: string;
  layoutQuarter: string;
  layoutClassifieds: string;
  marketMapCaption: string;
  listingLines: string;
};

const LAYOUTS: AutoTebBuildLayout[] = ["full", "quarter", "classified"];

function ListingPhoto({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className: string;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} className={className} loading="eager" decoding="async" />
  );
}

export default function AutoTebBuildBoard({
  listings,
  placed,
  labels,
  market,
  embedded = false,
}: {
  listings: AutoTebBuildListing[];
  placed: number;
  labels: Labels;
  market: AutoTebMarket;
  embedded?: boolean;
}) {
  const visible = listings.slice(0, placed);
  const current = placed > 0 ? listings[placed - 1] : listings[0] ?? null;
  const total = listings.length;
  const counter = labels.listingsPlaced
    .replace("{n}", String(placed))
    .replace("{total}", String(total));

  return (
    <section
      className={
        embedded
          ? "mt-4"
          : "mt-6 rounded-2xl border border-neutral-200 bg-white p-4 shadow-[0_8px_24px_rgba(0,0,0,0.06)] sm:p-5"
      }
      data-testid="auto-teb-build"
    >
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 className="m-0 text-[18px] font-semibold tracking-tight text-neutral-950">{labels.buildHeading}</h2>
        <p className="m-0 text-[14px] font-semibold text-neutral-800" data-testid="auto-teb-listings-placed">
          {counter}
        </p>
      </div>

      {current ? (
        <article
          key={current.id}
          className="auto-teb-drop mt-4 grid gap-3 rounded-xl border border-neutral-200 bg-neutral-50 p-3 sm:grid-cols-[7.5rem_minmax(0,1fr)]"
          data-testid="auto-teb-incoming-listing"
        >
          <div className="overflow-hidden rounded-lg bg-neutral-200">
            <ListingPhoto
              src={current.photo}
              alt={current.name}
              className="block h-24 w-full object-cover sm:h-full"
            />
          </div>
          <div className="min-w-0">
            <p className="m-0 text-[12px] font-semibold uppercase tracking-[0.12em] text-neutral-500">{current.place}</p>
            <p className="mt-1 text-[16px] font-semibold text-neutral-950">{current.name}</p>
            <p className="mt-1 text-[14px] text-neutral-700">{current.price}</p>
            <p className="mt-1 text-[13px] text-neutral-600">{current.facts}</p>
          </div>
        </article>
      ) : null}

      <div className="mt-4">
        <AutoTebMarketMap
          market={market}
          caption={labels.marketMapCaption.replace("{market}", `${market.code} ${market.name}`)}
        />
      </div>

      <div className="mt-4 grid gap-3 lg:grid-cols-3">
        {LAYOUTS.map((layout) => {
          const title =
            layout === "full"
              ? labels.layoutFull
              : layout === "quarter"
                ? labels.layoutQuarter
                : labels.layoutClassifieds;
          const items = visible.filter((listing) => listing.layout === layout);
          return (
            <div
              key={layout}
              className="rounded-xl border border-neutral-200 bg-[#f7f7f8] p-3"
              data-testid={`auto-teb-layout-${layout}`}
            >
              <p className="m-0 text-[13px] font-semibold text-neutral-800">{title}</p>
              <div
                className={`mt-2 grid gap-2 ${
                  layout === "full" ? "grid-cols-2" : layout === "quarter" ? "grid-cols-4" : "grid-cols-6"
                }`}
              >
                {items.map((listing) => (
                  <div
                    key={listing.id}
                    className="auto-teb-drop overflow-hidden rounded-md bg-white shadow-sm"
                    title={`${listing.name}, ${listing.place}`}
                  >
                    <div className="relative aspect-[4/3] bg-neutral-200">
                      <ListingPhoto src={listing.photo} alt="" className="absolute inset-0 h-full w-full object-cover" />
                    </div>
                    {layout !== "classified" ? (
                      <p className="m-0 truncate px-1 py-1 text-[10px] font-medium text-neutral-700">{listing.place}</p>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-4" data-testid="auto-teb-listing-lines">
        <p className="m-0 text-[13px] font-semibold text-neutral-800">{labels.listingLines}</p>
        <ul className="mt-2 max-h-56 list-none space-y-2 overflow-auto p-0">
          {visible.map((listing) => (
            <li
              key={listing.id}
              className="auto-teb-drop flex items-center gap-3 rounded-lg border border-neutral-200 bg-white px-2 py-1.5"
              data-testid="auto-teb-listing-line"
            >
              <span className="h-10 w-12 shrink-0 overflow-hidden rounded-md bg-neutral-200">
                <ListingPhoto src={listing.photo} alt="" className="h-full w-full object-cover" />
              </span>
              <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-neutral-800">{listing.place}</span>
              <span className="shrink-0 text-[13px] text-neutral-700">{listing.price}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
