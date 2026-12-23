import Link from "next/link";
import { pageMetadata } from "@/lib/seo/page-metadata";
import { getLocale } from "@/lib/i18n/server";
import { getDictionary } from "@/lib/i18n/dictionaries";
import AdviserLayout from "@/components/talisu/AdviserLayout";
import MediaDirectoryClient from "@/components/talisu/pmc/MediaDirectoryClient";
import { pmcMediaCountries } from "@/lib/talisu/pmc-media-directory";
import { MAPSITE_MARKET_PARTNER_FALLBACK_IMAGE } from "@/lib/talispros/market-pages";
import { PMC_PATHS, pmcHref } from "@/lib/talispros/mapsite-contract";
import { loadPinPlacementsForFastCode } from "@/lib/talisu/pin-placement-activity";
import { normalizeAssignedFastCode } from "@/lib/talispros/mapsite-pin-assignment";
import { resolveVisitorFastCode } from "@/lib/talisu/pmc-gate";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return pageMetadata("/talisu/media-directory");
}

function firstParam(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

/**
 * Standalone Media Directory. Aisha layout like /register.
 * Countries only. No outlet identities, no marketing write-up (Ralf, Dec 22).
 * Each country opens a panel with real FAST Code PINs (Ralf, Dec 24).
 */
export default async function MediaDirectoryPage({
  searchParams,
}: {
  searchParams?: Promise<{
    fastCode?: string | string[];
    country?: string | string[];
  }>;
}) {
  const dict = getDictionary(await getLocale());
  const t = dict.pmc;
  const register = dict.talisu.register;
  const params = (await searchParams) ?? {};
  const typedParam = firstParam(params.fastCode);
  const visitorCode = typedParam ? "" : ((await resolveVisitorFastCode()) ?? "");
  const typed = typedParam || visitorCode;
  const normalized = typed ? normalizeAssignedFastCode(typed) : "";
  const group = normalized ? await loadPinPlacementsForFastCode(normalized) : null;
  const countries = pmcMediaCountries();
  const requestedCountry = firstParam(params.country);
  const initialCountry = countries.some((row) => row.location === requestedCountry)
    ? requestedCountry
    : "";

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
            href={pmcHref(`${PMC_PATHS.mediaDirectory}/activity`, { fastCode: normalized || null })}
            data-testid="pmc-media-activity-link"
            className="inline-flex min-h-11 items-center justify-center rounded-md bg-neutral-950 px-4 text-[14px] font-semibold text-white no-underline hover:bg-neutral-800 tsplits-btn tsplits-btn-black"
          >
            {t.media.activityLink}
          </Link>
        </div>
        <div className="mt-6">
          <MediaDirectoryClient
            countries={countries}
            initialCountry={initialCountry}
            pinState={{
              typed,
              normalized: normalized || null,
              pins: group?.pins ?? [],
            }}
          />
        </div>
        <div className="mt-6" data-testid="pmc-media-directory-partner">
          <div className="text-[15px] font-semibold text-neutral-950">{register.leaderLine}</div>
        </div>
      </AdviserLayout>
    </div>
  );
}
