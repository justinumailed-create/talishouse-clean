"use client";

import { useState, useTransition } from "react";
import { useLocale } from "@/lib/i18n/client";
import {
  derivativeUpgradeCopy,
  fill,
  UPGRADE_ACCOUNT_TYPES,
  type DerivativeUpgradeMode,
  type UpgradeAccountType,
} from "@/lib/talispros/derivative-upgrade";
import { startDerivativeRootUpgrade } from "@/app/talispros/mapsites/[fastCode]/upgrade/actions";
import type { DerivativeUpgradeView } from "@/lib/talispros/derivative-upgrade-server";

type Props = {
  view: DerivativeUpgradeView;
  backHref: string;
};

function upper(code: string | null | undefined): string {
  return (code || "").trim().toUpperCase();
}

/**
 * Upgrade to Root (Ralf, Dec 8): keep or give up the Derivative status,
 * choose the new account type and market, then reserve the new FAST Code
 * and continue to the existing checkout for that account level.
 */
export default function DerivativeUpgradeForm({ view, backHref }: Props) {
  const copy = derivativeUpgradeCopy(useLocale());
  const [mode, setMode] = useState<DerivativeUpgradeMode>("keep");
  const [accountType, setAccountType] = useState<UpgradeAccountType>("root");
  const [market, setMarket] = useState("");
  const [country, setCountry] = useState("");
  const [confirmGiveUp, setConfirmGiveUp] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ newFastCode: string; checkoutHref: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const root = upper(view.rootFastCode) || copy.rootCode;
  const old = upper(view.fastCode);
  const nextCode = done ? upper(done.newFastCode) : upper(view.previewFastCode);
  const typeTitle = copy.accountTypes[accountType].title;
  const marketText = [market.trim(), country.trim()].filter(Boolean).join(", ");

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await startDerivativeRootUpgrade(view.fastCode, {
        mode,
        accountType,
        market,
        country,
        confirmGiveUp,
      });
      if (result.ok) {
        setDone({ newFastCode: result.newFastCode, checkoutHref: result.checkoutHref });
        return;
      }
      setError(copy.errors[result.error] ?? copy.errors.generic);
    });
  }

  if (done) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5" data-testid="derivative-upgrade-done">
        <h2 className="m-0! text-[18px] font-semibold text-neutral-950!">
          {fill(copy.doneTitle, { code: upper(done.newFastCode) })}
        </h2>
        <p className="mt-2 text-[14px] leading-snug text-neutral-700">
          {fill(copy.doneBody, { type: typeTitle })}
        </p>
        <a
          href={done.checkoutHref}
          className="mt-4 inline-flex min-h-11 items-center rounded-md bg-[#046BD9] px-6 text-[15px] font-semibold text-white no-underline hover:bg-[#0359b5] hover:text-white tsplits-btn tsplits-btn-blue"
          data-testid="derivative-upgrade-checkout"
        >
          {copy.checkout}
        </a>
      </div>
    );
  }

  const optionClass = (active: boolean) =>
    `flex w-full cursor-pointer gap-3 rounded-2xl border p-4 text-left transition ${
      active
        ? "border-[#046BD9] bg-[#046BD9]/5 ring-2 ring-[#046BD9]/30"
        : "border-neutral-200 bg-white hover:border-neutral-300"
    }`;

  return (
    <form onSubmit={submit} className="space-y-6" data-testid="derivative-upgrade-form" noValidate>
      <dl className="grid grid-cols-1 gap-3 rounded-2xl border border-neutral-200 bg-neutral-50 p-4 text-[13px] sm:grid-cols-3">
        <div>
          <dt className="text-neutral-500">{copy.currentCode}</dt>
          <dd className="mt-0.5 font-mono text-[15px] font-semibold text-neutral-950">{old}</dd>
        </div>
        <div>
          <dt className="text-neutral-500">{copy.rootCode}</dt>
          <dd className="mt-0.5 font-mono text-[15px] font-semibold text-neutral-950">{root}</dd>
        </div>
        {view.homeMarket ? (
          <div>
            <dt className="text-neutral-500">{copy.homeMarket}</dt>
            <dd className="mt-0.5 text-[14px] text-neutral-950">{view.homeMarket}</dd>
          </div>
        ) : null}
      </dl>

      <fieldset className="space-y-3">
        <legend className="mb-2 text-[15px] font-semibold text-neutral-950">{copy.stepStatus}</legend>
        {(["keep", "give-up"] as const).map((value) => (
          <label key={value} className={optionClass(mode === value)} data-testid={`derivative-upgrade-mode-${value}`}>
            <input
              type="radio"
              name="mode"
              value={value}
              checked={mode === value}
              onChange={() => setMode(value)}
              className="mt-1 h-4 w-4 shrink-0 accent-[#046BD9]"
            />
            <span>
              <span className="block text-[15px] font-semibold text-neutral-950">
                {value === "keep" ? copy.keepTitle : copy.giveUpTitle}
              </span>
              <span className="mt-1 block text-[13px] leading-snug text-neutral-600">
                {fill(value === "keep" ? copy.keepBody : copy.giveUpBody, { root, code: old })}
              </span>
            </span>
          </label>
        ))}
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="mb-2 text-[15px] font-semibold text-neutral-950">{copy.stepAccount}</legend>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {UPGRADE_ACCOUNT_TYPES.map((value) => (
            <label key={value} className={optionClass(accountType === value)} data-testid={`derivative-upgrade-type-${value}`}>
              <input
                type="radio"
                name="accountType"
                value={value}
                checked={accountType === value}
                onChange={() => setAccountType(value)}
                className="mt-1 h-4 w-4 shrink-0 accent-[#046BD9]"
              />
              <span>
                <span className="block text-[14px] font-semibold text-neutral-950">{copy.accountTypes[value].title}</span>
                <span className="mt-1 block text-[12px] leading-snug text-neutral-600">{copy.accountTypes[value].body}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="mb-1 text-[15px] font-semibold text-neutral-950">{copy.stepMarket}</legend>
        <p className="text-[13px] text-neutral-600">{mode === "keep" ? copy.marketHint : copy.marketHintGiveUp}</p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block text-[13px] font-medium text-neutral-800">
            {copy.marketLabel}
            <input
              type="text"
              value={market}
              maxLength={120}
              onChange={(event) => setMarket(event.target.value)}
              placeholder={copy.marketPlaceholder}
              className="mt-1 block min-h-11 w-full rounded-xl border border-neutral-300 bg-white px-3 text-[15px] text-neutral-950"
              data-testid="derivative-upgrade-market"
            />
          </label>
          <label className="block text-[13px] font-medium text-neutral-800">
            {copy.countryLabel}
            <input
              type="text"
              value={country}
              maxLength={120}
              autoComplete="country-name"
              onChange={(event) => setCountry(event.target.value)}
              placeholder={copy.countryPlaceholder}
              className="mt-1 block min-h-11 w-full rounded-xl border border-neutral-300 bg-white px-3 text-[15px] text-neutral-950"
              data-testid="derivative-upgrade-country"
            />
          </label>
        </div>
      </fieldset>

      <div className="rounded-2xl border border-[#046BD9]/30 bg-[#046BD9]/5 p-4">
        <p className="text-[13px] font-medium text-neutral-600">{copy.newCode}</p>
        {nextCode ? (
          <>
            <p className="mt-0.5 font-mono text-[22px] font-semibold text-[#046BD9]" data-testid="derivative-upgrade-new-code">
              {nextCode}
            </p>
            <p className="mt-1 text-[13px] leading-snug text-neutral-700">{fill(copy.newCodePreview, { code: nextCode })}</p>
          </>
        ) : (
          <p className="mt-1 text-[13px] leading-snug text-neutral-700">{copy.newCodeUnknown}</p>
        )}
        <p className="mt-3 text-[13px] leading-snug text-neutral-800" data-testid="derivative-upgrade-summary">
          {fill(mode === "keep" ? copy.summaryKeep : copy.summaryGiveUp, {
            old,
            root,
            new: nextCode || "…",
            type: typeTitle,
            market: marketText || "…",
          })}
        </p>
      </div>

      {mode === "give-up" ? (
        <label className="flex items-start gap-3 text-[14px] text-neutral-800">
          <input
            type="checkbox"
            checked={confirmGiveUp}
            onChange={(event) => setConfirmGiveUp(event.target.checked)}
            className="mt-1 h-4 w-4 shrink-0 accent-[#046BD9]"
            data-testid="derivative-upgrade-confirm"
          />
          <span>{fill(copy.confirmGiveUp, { root })}</span>
        </label>
      ) : null}

      {error ? (
        <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-[14px] text-red-700">
          {error}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="inline-flex min-h-11 items-center rounded-md bg-[#046BD9] px-6 text-[15px] font-semibold text-white hover:bg-[#0359b5] disabled:opacity-60 tsplits-btn tsplits-btn-blue"
          data-testid="derivative-upgrade-submit"
        >
          {pending ? copy.working : copy.submit}
        </button>
        <a href={backHref} className="text-[14px] font-medium text-neutral-600 hover:underline">
          {copy.backToMapsite}
        </a>
      </div>
    </form>
  );
}
