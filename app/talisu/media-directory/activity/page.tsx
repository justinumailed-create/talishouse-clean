import Link from "next/link";
import { pageMetadata } from "@/lib/seo/page-metadata";
import { getLocale } from "@/lib/i18n/server";
import { getDictionary } from "@/lib/i18n/dictionaries";
import AdviserLayout from "@/components/talisu/AdviserLayout";
import { MAPSITE_MARKET_PARTNER_FALLBACK_IMAGE } from "@/lib/talispros/market-pages";
import { PMC_PATHS } from "@/lib/talispros/mapsite-contract";
import { loadPinPlacementsForFastCode } from "@/lib/talisu/pin-placement-activity";
import { normalizeAssignedFastCode } from "@/lib/talispros/mapsite-pin-assignment";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return pageMetadata("/talisu/media-directory/activity");
}

function firstParam(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

/** PIN placements for the FAST Code the visitor enters. */
export default async function MediaDirectoryActivityPage({
  searchParams,
}: {
  searchParams?: Promise<{ fastCode?: string | string[] }>;
}) {
  const dict = getDictionary(await getLocale());
  const t = dict.pmc.media;
  const register = dict.talisu.register;
  const params = (await searchParams) ?? {};
  const typed = firstParam(params.fastCode);
  const normalized = typed ? normalizeAssignedFastCode(typed) : "";
  const group = normalized ? await loadPinPlacementsForFastCode(normalized) : null;

  return (
    <div data-testid="pmc-media-activity">
      <AdviserLayout
        testId="pmc-media-activity-adviser"
        imageSrc={MAPSITE_MARKET_PARTNER_FALLBACK_IMAGE}
        imageAlt={register.leaderLine}
        imagePosition="center 20%"
        photoSize="short"
        kicker={t.activityTitle}
        kickerClassName="text-[15px] font-semibold leading-snug text-neutral-950 sm:text-[16px]"
        title=""
      >
        <h1 className="mt-4 mb-0 text-[22px] font-semibold leading-snug text-neutral-950" data-testid="pmc-media-activity-heading">
          {t.activityHeading}
        </h1>
        <p className="mt-3">
          <Link
            href={PMC_PATHS.mediaDirectory}
            className="text-[14px] font-semibold text-[#046BD9] underline-offset-2 hover:underline"
          >
            {t.activityBack}
          </Link>
        </p>
        <form
          method="get"
          action={`${PMC_PATHS.mediaDirectory}/activity`}
          className="mt-6 flex flex-wrap items-end gap-3"
          data-testid="pmc-media-activity-form"
        >
          <label className="block min-w-[12rem] flex-1 text-[14px] font-semibold text-neutral-800">
            {t.activityCodeLabel}
            <input
              name="fastCode"
              defaultValue={typed}
              autoComplete="off"
              spellCheck={false}
              data-testid="pmc-media-activity-code"
              className="mt-1.5 block w-full rounded-md border border-black/15 bg-white px-4 py-2.5 font-mono text-[15px] uppercase tracking-wide text-neutral-950 shadow-sm outline-none focus:border-[#0069CF] focus:ring-2 focus:ring-[#0069CF]/20 tsplits-btn tsplits-btn-white"
            />
          </label>
          <button
            type="submit"
            data-testid="pmc-media-activity-submit"
            className="inline-flex min-h-11 items-center justify-center rounded-md bg-neutral-950 px-4 text-[14px] font-semibold text-white hover:bg-neutral-800 tsplits-btn tsplits-btn-black"
          >
            {t.activitySubmit}
          </button>
        </form>
        {!typed ? (
          <p className="mt-6 text-[15px] text-neutral-700" data-testid="pmc-media-activity-prompt">
            {t.activityPrompt}
          </p>
        ) : !normalized ? (
          <p className="mt-6 text-[15px] text-neutral-700" data-testid="pmc-media-activity-invalid">
            {t.activityInvalid}
          </p>
        ) : !group || group.pins.length === 0 ? (
          <p className="mt-6 text-[15px] text-neutral-700" data-testid="pmc-media-activity-empty">
            {t.activityNoneForCode}
          </p>
        ) : (
          <section
            className="mt-6 rounded-2xl border border-black/10 bg-white px-4 py-4 shadow-sm"
            data-testid="pmc-media-activity-group"
            data-fast-code={group.fastCode}
          >
            <h2 className="m-0 text-[16px] font-semibold uppercase tracking-wide text-neutral-950">
              {group.fastCode}
            </h2>
            <ul className="mt-3 list-none space-y-2 p-0">
              {group.pins.map((row, index) => (
                <li
                  key={`${row.fastCode}-${row.pin}-${row.placedAt ?? "none"}-${index}`}
                  className="flex flex-wrap items-baseline justify-between gap-2 text-[14px] text-neutral-800"
                >
                  <span>{row.pin}</span>
                  <span className="font-medium text-neutral-600">{row.placedAt || t.activityNoDate}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </AdviserLayout>
    </div>
  );
}
