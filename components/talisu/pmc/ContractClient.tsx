"use client";

import { useState, useTransition } from "react";
import { useT } from "@/lib/i18n/client";
import { unlockPmcContractAction, type SignedForSession } from "@/app/talisu/contract/actions";

const field =
  "w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-[15px] outline-none focus:border-[#0069CF] focus:ring-2 focus:ring-[#0069CF]/20";

/** Agent code → unlock. Signing lives in ContractSigner. */
export function ContractUnlockForm({
  fastCode,
  initialCode,
  onUnlocked,
}: {
  fastCode: string | null;
  initialCode: string;
  /** Receives the in-memory signing session token. */
  onUnlocked: (token: string, signed: SignedForSession | null) => void;
}) {
  const t = useT().pmc.contract;
  const [code, setCode] = useState(initialCode);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <form
      data-testid="pmc-contract-unlock"
      className="mx-auto max-w-md rounded-3xl border border-black/10 bg-white p-7 shadow-xl"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        start(async () => {
          const res = await unlockPmcContractAction({ code, fastCode });
          if (res.ok) onUnlocked(res.token, res.signed);
          else setError(res.error === "tooMany" ? t.tooMany : t.badCode);
        });
      }}
    >
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[#0069CF]/10 text-2xl">🔒</div>
      <h2 className="mt-4 text-center text-2xl font-black text-[#06182f]">{t.lockedTitle}</h2>
      <p className="mt-2 text-center text-[15px] text-neutral-600">{t.lockedBody}</p>
      <label className="mt-6 block text-[13px] font-semibold text-neutral-700">
        {t.codeLabel}
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder=""
          autoComplete="off"
          spellCheck={false}
          className={`${field} mt-1.5 text-center font-mono text-xl tracking-[0.25em]`}
        />
      </label>
      {error ? <p className="mt-3 text-center text-sm font-medium text-red-600">{error}</p> : null}
      <button
        type="submit"
        disabled={pending || code.trim().length < 6}
        className="mt-5 w-full rounded-md bg-[#0069CF] py-3 text-sm font-bold text-white shadow-lg shadow-[#0069CF]/25 hover:bg-[#0058ad] disabled:opacity-50 tsplits-btn tsplits-btn-blue-deep"
      >
        {pending ? t.unlocking : t.unlock}
      </button>
    </form>
  );
}
