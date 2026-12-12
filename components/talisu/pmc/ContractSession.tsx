"use client";

import { useEffect, useState } from "react";
import { ContractUnlockForm } from "@/components/talisu/pmc/ContractClient";
import { ContractSigner } from "@/components/talisu/pmc/ContractSigner";
import type { LegalSection } from "@/lib/talisu/pmc-legal";

/**
 * One signing session per page visit (Arun, Dec 13). The agent code unlock is
 * kept only in this component's memory: closing the page, reloading it, opening
 * it in a new tab or navigating away ends the session, and the next visit asks
 * for the code again and starts a blank agreement.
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
  const [token, setToken] = useState<string | null>(null);
  const [round, setRound] = useState(0);

  // Back/forward cache can restore a page exactly as it was left. End the
  // session in that case too.
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) {
        setToken(null);
        setRound((n) => n + 1);
      }
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  const endSession = () => {
    setToken(null);
    setRound((n) => n + 1);
    window.scrollTo({ top: 0 });
  };

  if (!token) {
    return (
      <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <ContractUnlockForm key={round} fastCode={fastCode} initialCode={initialCode} onUnlocked={setToken} />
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
