import Link from "next/link";
import { pageMetadata } from "@/lib/seo/page-metadata";
import { getLocale } from "@/lib/i18n/server";
import { getDictionary } from "@/lib/i18n/dictionaries";
import AdviserLayout from "@/components/talisu/AdviserLayout";
import { MAPSITE_MARKET_PARTNER_FALLBACK_IMAGE } from "@/lib/talispros/market-pages";
import { PMC_PATHS } from "@/lib/talispros/mapsite-contract";
import { loadPinPlacementsByFastCode } from "@/lib/talisu/pin-placement-activity";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return pageMetadata("/talisu/media-directory/activity");
}

/**
 * Real PIN placements grouped by FAST Code.
 * These are not confirmed posts to outside listing sites.
 */
export default async function MediaDirectoryActivityPage() {
  const dict = getDictionary(await getLocale());
  const t = dict.pmc.media;
  const register = dict.talisu.register;
  const groups = await loadPinPlacementsByFastCode();

  return (
    <div data-testid="pmc-media-activity">
      <AdviserLayout
        testId="pmc-media-activity-adviser"
        imageSrc={MAPSITE_MARKET_PARTNER_FALLBACK_IMAGE}
        imageAlt={register.leaderLine}
        imagePosition="center 20%"
        kicker={t.activityTitle}
        kickerClassName="text-[15px] font-semibold leading-snug text-neutral-950 sm:text-[16px]"
        title=""
      >
        <p className="mt-4 text-[15px] leading-relaxed text-neutral-800" data-testid="pmc-media-activity-note">
          {t.activityNote}
        </p>
        <p className="mt-3">
          <Link
            href={PMC_PATHS.mediaDirectory}
            className="text-[14px] font-semibold text-[#046BD9] underline-offset-2 hover:underline"
          >
            {t.activityBack}
          </Link>
        </p>
        {groups.length === 0 ? (
          <p className="mt-6 text-[15px] text-neutral-700" data-testid="pmc-media-activity-empty">
            {t.activityEmpty}
          </p>
        ) : (
          <div className="mt-6 space-y-5" data-testid="pmc-media-activity-groups">
            {groups.map((group) => (
              <section
                key={group.fastCode}
                className="rounded-2xl border border-black/10 bg-white px-4 py-4 shadow-sm"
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
            ))}
          </div>
        )}
      </AdviserLayout>
    </div>
  );
}
