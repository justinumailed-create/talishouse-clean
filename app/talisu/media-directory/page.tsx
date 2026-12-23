import Link from "next/link";
import { pageMetadata } from "@/lib/seo/page-metadata";
import { getLocale } from "@/lib/i18n/server";
import { getDictionary } from "@/lib/i18n/dictionaries";
import AdviserLayout from "@/components/talisu/AdviserLayout";
import MediaDirectoryClient from "@/components/talisu/pmc/MediaDirectoryClient";
import { pmcMediaCountries } from "@/lib/talisu/pmc-media-directory";
import { MAPSITE_MARKET_PARTNER_FALLBACK_IMAGE } from "@/lib/talispros/market-pages";
import { PMC_PATHS } from "@/lib/talispros/mapsite-contract";

export async function generateMetadata() {
  return pageMetadata("/talisu/media-directory");
}

/**
 * Standalone Media Directory. Aisha layout like /register.
 * Countries only. No outlet identities, no marketing write-up (Ralf, Dec 22).
 */
export default async function MediaDirectoryPage() {
  const dict = getDictionary(await getLocale());
  const t = dict.pmc;
  const register = dict.talisu.register;

  return (
    <div data-testid="pmc-media-directory">
      <AdviserLayout
        testId="pmc-media-directory-adviser"
        imageSrc={MAPSITE_MARKET_PARTNER_FALLBACK_IMAGE}
        imageAlt={register.leaderLine}
        imagePosition="center 20%"
        photoSize="short"
        kicker={t.media.pageHeading}
        kickerClassName="text-[15px] font-semibold leading-snug text-neutral-950 sm:text-[16px]"
        title=""
      >
        <div className="mt-5">
          <Link
            href={`${PMC_PATHS.mediaDirectory}/activity`}
            data-testid="pmc-media-activity-link"
            className="inline-flex min-h-11 items-center justify-center rounded-md bg-neutral-950 px-4 text-[14px] font-semibold text-white no-underline hover:bg-neutral-800 tsplits-btn tsplits-btn-black"
          >
            {t.media.activityLink}
          </Link>
        </div>
        <div className="mt-6">
          <MediaDirectoryClient countries={pmcMediaCountries()} />
        </div>
        <div className="mt-6" data-testid="pmc-media-directory-partner">
          <div className="text-[15px] font-semibold text-neutral-950">{register.leaderLine}</div>
        </div>
      </AdviserLayout>
    </div>
  );
}
