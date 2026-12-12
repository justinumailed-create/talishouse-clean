import { pageMetadata } from "@/lib/seo/page-metadata";
import { getLocale } from "@/lib/i18n/server";
import { getDictionary } from "@/lib/i18n/dictionaries";
import PmcFooter from "@/components/talisu/pmc/PmcFooter";
import { ContractSession } from "@/components/talisu/pmc/ContractSession";
import { findClaimedMapSite } from "@/lib/talisu/pmc-gate";
import { getMapSiteOwnerSession, getRegisteredMapSiteFastCode } from "@/lib/mapsite-edit-auth";
import {
  PMC_PATHS,
  normalizeAgentCode,
  normalizeFastCodeParam,
  pmcHref,
} from "@/lib/talispros/mapsite-contract";
import {
  SERVICE_AGREEMENT_SIGNED,
  SERVICE_AGREEMENT_VERSION,
  SERVICE_AGREEMENT_INTRO,
} from "@/lib/talisu/pmc-legal";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return pageMetadata("/talisu/contract");
}

type Props = { searchParams?: Promise<{ fastCode?: string; agent?: string; new?: string }> };

export default async function PmcContractPage({ searchParams }: Props) {
  const locale = await getLocale();
  const t = getDictionary(locale).pmc;
  const params = (await searchParams) ?? {};
  // Every visit starts at the code gate (Arun, Dec 13). Whether the agreement
  // is already signed is decided after a valid code, from the server-side
  // signature records, never from a browser cookie.
  // FAST Code of the visitor's claimed Mapsite: explicit param, else the
  // Mapsite owner/root cookies (the old signed-contract cookie is not used).
  const explicit = normalizeFastCodeParam(params.fastCode);
  const claimed = await findClaimedMapSite(
    explicit || (await getMapSiteOwnerSession()) || (await getRegisteredMapSiteFastCode()) || null,
  );
  const fastCode = claimed?.fastCode ?? null;

  return (
    <div data-testid="pmc-contract" className="pmc-page">
      <ContractSession
        sections={SERVICE_AGREEMENT_SIGNED}
        intro={SERVICE_AGREEMENT_INTRO}
        version={SERVICE_AGREEMENT_VERSION}
        fastCode={fastCode}
        initialCode={normalizeAgentCode(params.agent ?? "")}
      />

      <PmcFooter
        labels={t}
        fastCode={fastCode}
        back={{ href: pmcHref(PMC_PATHS.mediaDirectory, { fastCode }) }}
      />
    </div>
  );
}
