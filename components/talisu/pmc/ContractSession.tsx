"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ContractUnlockForm } from "@/components/talisu/pmc/ContractClient";
import { ContractSigner } from "@/components/talisu/pmc/ContractSigner";
import type { LegalSection } from "@/lib/talisu/pmc-legal";
import { useLocale, useT } from "@/lib/i18n/client";
import { PMC_PATHS, pmcHref } from "@/lib/talispros/mapsite-contract";
import type { SignedForSession } from "@/app/talisu/contract/actions";

/**
 * One signing session per page visit (Arun, Dec 13). The agent code unlock is
 * kept only in this component's memory: closing the page, reloading it, opening
 * it in a new tab or navigating away ends the session, and the next visit asks
 * for the code again.
 *
 * After a valid code, an agreement that the server records show as already
 * signed gets the green banner; otherwise the blank agreement opens. Signed
 * status never comes from a browser cookie.
 */
export function ContractSession({
  sections,
  intro,
  version,
  fastCode,
  initialCode,
}: {
  sections: LegalSection[];
  intro: string;
  version: string;
  fastCode: string | null;
  initialCode: string;
}) {
  const t = useT().pmc.contract;
  const locale = useLocale();
  const [token, setToken] = useState<string | null>(null);
  const [signed, setSigned] = useState<SignedForSession | null>(null);
  const [signAnother, setSignAnother] = useState(false);
  const [round, setRound] = useState(0);

  // Back/forward cache can restore a page exactly as it was left. End the
  // session in that case too.
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) {
        setToken(null);
        setSigned(null);
        setSignAnother(false);
        setRound((n) => n + 1);
      }
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  const endSession = () => {
    setToken(null);
    setSigned(null);
    setSignAnother(false);
    setRound((n) => n + 1);
    window.scrollTo({ top: 0 });
  };

  if (!token) {
    return (
      <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <ContractUnlockForm
          key={round}
          fastCode={fastCode}
          initialCode={initialCode}
          onUnlocked={(tok, alreadySigned) => {
            setSigned(alreadySigned);
            setToken(tok);
          }}
        />
      </section>
    );
  }

  if (signed && !signAnother) {
    return (
      <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <div
          data-testid="pmc-contract-signed-banner"
          className="mb-8 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-800"
        >
          <p className="font-semibold">
            ✓ {t.alreadySigned}{" "}
            <span className="font-normal">
              ({signed.signerName}
              {signed.fastCode ? " · " + signed.fastCode.toUpperCase() : ""} ·{" "}
              {t.signedOn.replace(
                "{date}",
                new Date(signed.signedAt).toLocaleDateString(locale === "de" ? "de-CA" : "en-CA"),
              )}
              )
            </span>
          </p>
          <Link
            href={pmcHref(PMC_PATHS.register, { fastCode: signed.fastCode })}
            className="mt-3 inline-flex rounded-md bg-emerald-600 px-5 py-2 text-sm font-bold text-white hover:bg-emerald-700 tsplits-btn tsplits-btn-green"
          >
            {t.continue} →
          </Link>
          <button
            type="button"
            onClick={() => setSignAnother(true)}
            data-testid="pmc-contract-new"
            className="ml-4 mt-3 inline-flex text-sm font-semibold text-emerald-800 underline-offset-2 hover:underline"
          >
            {t.signAnother}
          </button>
        </div>
      </section>
    );
  }

  return (
    <ContractSigner
      key={round}
      sections={sections}
      intro={intro}
      version={version}
      fastCode={fastCode}
      unlockToken={token}
      onExit={endSession}
    />
  );
}
