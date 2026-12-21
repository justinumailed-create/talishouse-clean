import { TALISU_DISCUSS_PATH, talisuHref } from "@/lib/talisu/talisu-links";
import Image from "next/image";
import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { enforcePmcRegistrationGate, firstParam } from "@/lib/talisu/pmc-gate";
import { createTalisUMetadata } from "@/lib/talisu/seo";
import { getLocale } from "@/lib/i18n/server";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { MAPSITE_MARKET_PARTNER_FALLBACK_IMAGE } from "@/lib/talispros/market-pages";
import SectionShell from "@/components/talisu/SectionShell";
import SamCartEmbed from "@/components/talisu/SamCartEmbed";
import AdviserLayout from "@/components/talisu/AdviserLayout";
import RegisterStructureTabs from "@/components/talisu/RegisterStructureTabs";
import RegisterActions from "@/components/talisu/RegisterActions";
import { hasCheckoutAccess, hasRegisterEntry } from "@/lib/talisu/register-entry";
import { DEMO_MAPSITE_PUBLIC_PATH } from "@/lib/talispros/demo-mapsite";
import { PMC_PATHS } from "@/lib/talispros/mapsite-contract";
import { isTalisURegisterCheckoutStep } from "@/lib/talisu/ask-step";
import {
  REGISTER_STRUCTURE_COOKIE,
  normalizeRegisterLockReason,
  parseSingleRegisterStructure,
  registerLockedHref,
  registerStructureCheckoutUrl,
  talisURegisterStructureHref,
} from "@/lib/talisu/register-structure";

export async function generateMetadata() {
  const locale = await getLocale();
  const m = getDictionary(locale).meta.talisuRegister;
  return createTalisUMetadata({
    title: m.title,
    description: m.description,
    path: "/register",
    locale,
    // Dedicated share card (Aisha + tree logo), not the shared brand card.
    image: {
      url: m.ogImage,
      width: 1200,
      height: 630,
      alt: m.ogImageAlt,
    },
  });
}

type TalisURegisterPageProps = {
  searchParams?: Promise<{
    step?: string | string[];
    fastCode?: string | string[];
    structure?: string | string[];
    locked?: string | string[];
    product?: string | string[];
    code?: string | string[];
  }>;
};

/** Structure step, opened after a valid agent entry code. */
const REGISTER_CHOOSE_STEP = "choose";
const REGISTER_ENTRY_LOCK = "code";

/** Where a register URL without a valid agent entry goes back to. */
function registerEntryLockedHref(fastCode?: string | null): string {
  const params = new URLSearchParams({ locked: REGISTER_ENTRY_LOCK });
  const code = fastCode?.trim();
  if (code) params.set("fastCode", code);
  return `/register?${params.toString()}`;
}

export default async function TalisURegisterPage({
  searchParams,
}: TalisURegisterPageProps) {
  const TALISU_REGISTER = getDictionary(await getLocale()).talisu.register;
  const params = (await searchParams) ?? {};

  // Selected structure (Oct 26): exactly one of the four ids, from
  // ?structure=<id>. The landing loads with none selected unless the URL
  // names one (an older remembered choice is ignored there).
  const urlStructure = parseSingleRegisterStructure(params.structure);

  // Register entry (Oct 31): registration needs an entry code issued by an
  // agent, checked server-side (lib/talisu/register-entry.ts). Without it the
  // structure step and the SamCart checkout are never rendered.
  const entryGranted = await hasRegisterEntry();
  const checkoutGranted = await hasCheckoutAccess();
  const step = firstParam(params.step)?.trim().toLowerCase() ?? "";
  const lockedParam = firstParam(params.locked)?.trim().toLowerCase() ?? "";
  const nextProduct = firstParam(params.product)?.trim().toLowerCase() ?? null;
  // Home Market "Register this Market" (Nov 22): the public Agent Code is
  // typed in for the visitor. Letters and digits only; still checked on submit.
  const prefillCode = (firstParam(params.code)?.trim() ?? "").match(/^[A-Za-z0-9]{1,24}$/)?.[0] ?? "";

  if (!isTalisURegisterCheckoutStep(params.step)) {
    // Landing (Ralf, Dec 11): a clean page with four plain choices, PIN, TEB,
    // TVA and TTV (the last three upgrade a PIN). The PIN form (assign to which
    // account, FAST Code, account level) opens only as a pop-up, so this page
    // keeps room for SPLITS content below the choices later.
    // The Dec 7 FAST Code entry is no longer linked (/register/fast-code stays).
    const wantsStructures =
      step === REGISTER_CHOOSE_STEP ||
      params.structure !== undefined ||
      lockedParam === "structure";
    if (!entryGranted || !wantsStructures) {
      return (
        <AdviserLayout
          testId="talisu-register-landing"
          imageSrc={MAPSITE_MARKET_PARTNER_FALLBACK_IMAGE}
          imageAlt={TALISU_REGISTER.partnerName}
          imagePosition="center 20%"
          kicker={TALISU_REGISTER.adviserKicker}
          kickerClassName="text-[15px] font-semibold leading-snug text-neutral-950 sm:text-[16px]"
          title={TALISU_REGISTER.adviserTitle}
          titleLink={{ text: TALISU_REGISTER.adviserTitleLink, href: PMC_PATHS.mediaDirectory }}
        >
          <RegisterActions
            // Remount on ?locked=code / ?product=, so the agent-code panel
            // opens on a client-side navigation too.
            key={`${lockedParam}:${nextProduct ?? ""}`}
            labels={TALISU_REGISTER.actions}
            form={TALISU_REGISTER.pinForm}
            entryGranted={checkoutGranted}
            nextProduct={nextProduct}
            initialCode={prefillCode}
            initialOpen={wantsStructures || lockedParam === REGISTER_ENTRY_LOCK}
            hrefs={{
              propose: talisuHref(TALISU_DISCUSS_PATH),
              claim: DEMO_MAPSITE_PUBLIC_PATH,
              terms: PMC_PATHS.contract,
              register: `/register?step=${REGISTER_CHOOSE_STEP}`,
            }}
          />
          <RegisterAishaLine
            line={TALISU_REGISTER.leaderLine}
            footnote={TALISU_REGISTER.leaderFootnote}
          />
        </AdviserLayout>
      );
    }

    // Structure step (entry accepted): the four single-select structure
    // tabs. "Register now" unlocks once one is chosen; the SamCart checkout
    // only renders after it (?step=register&structure=<id>).
    return (
      <AdviserLayout
        testId="talisu-register-landing"
        imageSrc={MAPSITE_MARKET_PARTNER_FALLBACK_IMAGE}
        imageAlt={TALISU_REGISTER.partnerName}
        imagePosition="center 20%"
        kicker={TALISU_REGISTER.adviserKicker}
        kickerClassName="text-[15px] font-semibold leading-snug text-neutral-950 sm:text-[16px]"
        title={TALISU_REGISTER.adviserTitle}
        titleLink={{ text: TALISU_REGISTER.adviserTitleLink, href: PMC_PATHS.mediaDirectory }}
      >
        <RegisterStructureTabs
          tabs={TALISU_REGISTER.structures}
          initialId={urlStructure}
          bouncedReason={normalizeRegisterLockReason(params.locked)}
          label={TALISU_REGISTER.structuresLabel}
          selectedLabel={TALISU_REGISTER.structureSelected}
          lockLabel={TALISU_REGISTER.lockNeedStructure}
          closeLabel={TALISU_REGISTER.structureClose}
          ctaLabel={TALISU_REGISTER.ctaLabel}
          ctaNote={TALISU_REGISTER.ctaNote}
        />
        <RegisterAishaLine
          line={TALISU_REGISTER.leaderLine}
          footnote={TALISU_REGISTER.leaderFootnote}
        />
      </AdviserLayout>
    );
  }

  // Server side of the entry lock: no agent entry code, no checkout.
  if (!entryGranted) {
    redirect(registerEntryLockedHref(firstParam(params.fastCode)));
  }

  // Server side of the lock: the checkout needs exactly one valid structure.
  // A ?structure= that is a comma list or unknown goes back to the landing
  // (?locked=structure); only with no ?structure= at all is the choice
  // remembered on this page (cookie, one value) used.
  const cookieStore = await cookies();
  const structure =
    params.structure === undefined
      ? parseSingleRegisterStructure(cookieStore.get(REGISTER_STRUCTURE_COOKIE)?.value)
      : urlStructure;
  if (!structure) {
    redirect(registerLockedHref(firstParam(params.fastCode)));
  }
  const structureTab = TALISU_REGISTER.structures.find((s) => s.id === structure) ?? null;

  // PMC gate (every registrant): Demo → claim Mapsite → Tsplits™ → Media
  // Directory → Contract (agent code) → sign → here → payment. No claimed
  // Mapsite → demo/claim start; unsigned → the sequence. Paid users pass.
  await enforcePmcRegistrationGate(firstParam(params.fastCode));

  const checkoutUrl = registerStructureCheckoutUrl(TALISU_REGISTER.samcartUrl, structure);

  return (
    <SectionShell title={TALISU_REGISTER.title} maxWidthClass="max-w-[1920px]">
      {/* A narrow partner column leaves the SamCart iframe wide enough for its
          own two-column checkout at typical desktop widths (about 1280–1440px). */}
      <div className="mb-14 grid items-start gap-6 xl:grid-cols-[minmax(0,10.75rem)_minmax(0,1fr)] xl:gap-5">
        <div className="min-w-0 rounded-2xl bg-white p-3 shadow-[0_8px_24px_rgba(0,0,0,0.08)] ring-1 ring-black/5">
          <div className="mb-3 flex justify-center">
            <Image
              src={MAPSITE_MARKET_PARTNER_FALLBACK_IMAGE}
              alt={TALISU_REGISTER.partnerName}
              width={896}
              height={1200}
              className="h-auto w-full max-w-[108px] rounded-lg object-cover shadow-sm"
              sizes="108px"
              priority
            />
          </div>
          <h2 className="text-base font-semibold leading-snug text-[#0069CF]">
            {TALISU_REGISTER.leaderLine}
          </h2>
          <div
            className="mt-1 text-[11px] leading-snug text-neutral-400"
            data-testid="talisu-register-aisha-footnote"
          >
            {TALISU_REGISTER.leaderFootnote}
          </div>
          {structureTab ? (
            <div
              data-testid="register-structure"
              data-structure-id={structureTab.id}
              className="mt-4 rounded-xl border border-[#046BD9]/25 bg-[#EAF3FF] px-3 py-2.5 text-sm text-neutral-800"
            >
              <span className="font-semibold text-neutral-950">
                {TALISU_REGISTER.structureSelected}
              </span>{" "}
              {structureTab.label}
              {" · "}
              <Link
                href={talisURegisterStructureHref(structureTab.id)}
                className="font-semibold text-[#046BD9] underline-offset-2 hover:underline"
              >
                {TALISU_REGISTER.structureChange}
              </Link>
            </div>
          ) : null}
        </div>

        <div className="min-w-0">
          <SamCartEmbed
            key={checkoutUrl}
            src={checkoutUrl}
            title="TalisU Register — SamCart"
            height={1500}
          />
        </div>
      </div>
    </SectionShell>
  );
}

/** Aisha's bottom line on /register, with the same GEB footnote as /home-market. */
function RegisterAishaLine({ line, footnote }: { line: string; footnote: string }) {
  return (
    <div className="mt-6" data-testid="talisu-register-partner">
      <div className="text-[15px] font-semibold text-neutral-950">{line}</div>
      <div
        className="mt-1 text-[11px] leading-snug text-neutral-400"
        data-testid="talisu-register-aisha-footnote"
      >
        {footnote}
      </div>
    </div>
  );
}
