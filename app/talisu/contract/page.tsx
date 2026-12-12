import Link from "next/link";
import { pageMetadata } from "@/lib/seo/page-metadata";
import { getLocale } from "@/lib/i18n/server";
import { getDictionary } from "@/lib/i18n/dictionaries";
import PmcFooter from "@/components/talisu/pmc/PmcFooter";
import { ContractSigner } from "@/components/talisu/pmc/ContractSigner";
import { ContractUnlockForm } from "@/components/talisu/pmc/ContractClient";
import { readSignedContractId, readUnlockedContractAgent } from "@/app/talisu/contract/actions";
import { getSignedContractById } from "@/lib/talispros/mapsite-contract-service";
import { findClaimedMapSite, resolveVisitorFastCode } from "@/lib/talisu/pmc-gate";
import {
  PMC_PATHS,
  normalizeAgentCode,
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
  // Per-signer contract (Oct 31 fix). The page used to resolve "the
  // visitor's" FAST Code through every fallback (90-day signed cookie, Mapsite
  // owner/root cookies), redirect anyone without one to the demo builder, and
  // show the latest signature on file for that FAST Code to whoever opened it.
  // Now: everyone gets the agreement to sign; the FAST Code is only prefilled
  // (editable) and the signed banner is shown only to the browser that signed
  // that very record (its signed-contract cookie), never to other visitors.
  const fresh = params.new === "1";
  const signedId = fresh ? null : await readSignedContractId();
  const ownSigned = signedId ? await getSignedContractById(signedId) : null;
  const claimed = fresh
    ? await findClaimedMapSite(params.fastCode)
    : await findClaimedMapSite(await resolveVisitorFastCode(params.fastCode));
  const fastCode = claimed?.fastCode ?? null;
  const signed =
    ownSigned && (!fastCode || ownSigned.fastCode?.toLowerCase() === fastCode) ? ownSigned : null;
  const agent = signed ? null : await readUnlockedContractAgent();

  return (
    <div data-testid="pmc-contract" className="pmc-page">
      {signed || !agent ? (
      <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        {signed ? (
          <div className="mb-8 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-800">
            <p className="font-semibold">
              ✓ {t.contract.alreadySigned}{" "}
              <span className="font-normal">
                ({signed.signerName}
                {signed.fastCode ? ` · ${signed.fastCode.toUpperCase()}` : ""} ·{" "}
                {t.contract.signedOn.replace(
                  "{date}",
                  new Date(signed.signedAt).toLocaleDateString(locale === "de" ? "de-CA" : "en-CA"),
                )}
                )
              </span>
            </p>
            <Link
              href={pmcHref(PMC_PATHS.register, { fastCode: signed.fastCode })}
              className="mt-3 inline-flex rounded-full bg-emerald-600 px-5 py-2 text-sm font-bold text-white hover:bg-emerald-700"
            >
              {t.contract.continue} →
            </Link>
            <Link
              href={`${PMC_PATHS.contract}?new=1`}
              data-testid="pmc-contract-new"
              className="ml-4 mt-3 inline-flex text-sm font-semibold text-emerald-800 underline-offset-2 hover:underline"
            >
              {t.contract.signAnother}
            </Link>
          </div>
        ) : null}

        {signed || agent ? null : (
          <ContractUnlockForm fastCode={fastCode} initialCode={normalizeAgentCode(params.agent ?? "")} />
        )}
      </section>
      ) : (
        <ContractSigner
          sections={SERVICE_AGREEMENT_SIGNED}
          intro={SERVICE_AGREEMENT_INTRO}
          version={SERVICE_AGREEMENT_VERSION}
          fastCode={fastCode}
        />
      )}

      <PmcFooter
        labels={t}
        fastCode={fastCode}
        back={{ href: pmcHref(PMC_PATHS.mediaDirectory, { fastCode }) }}
      />
    </div>
  );
}
