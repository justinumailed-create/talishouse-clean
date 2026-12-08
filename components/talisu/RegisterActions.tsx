"use client";

import Link from "next/link";
import { useCallback, useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ADVISER_METAL_BG } from "@/components/talisu/AdviserLayout";
import {
  METAL_TAB,
  METAL_TAB_LABEL,
  METAL_TAB_SELECTED,
  METAL_TAB_SHEEN,
  METAL_TAB_UNSELECTED,
} from "@/components/talisu/metal-tab";
import RegisterAccountLevelsDrawer from "@/components/talisu/RegisterAccountLevelsDrawer";
import { redeemRegisterEntryAction } from "@/app/talisu/reg/actions";
import { checkRegisterPinAction } from "@/app/register/pin-form-actions";
import SecretTextField from "@/components/talispros/SecretTextField";
import { fmt } from "@/lib/i18n/format";
import type { Localized } from "@/lib/i18n/types";
import type { TALISU_REGISTER } from "@/lib/talisu/content";
import {
  registerEntryTargetPath,
  REGISTER_UPGRADE_IDS,
} from "@/lib/talisu/register-checkout";
import {
  displayRegisterCode,
  normalizeRootAccountInput,
  registerAccountCheckoutPath,
  registerLevelFor,
  REGISTER_ACCOUNT_LEVELS,
  REGISTER_DERIVATIVE_LEVEL,
  isRegisterAccountLevel,
  writeRegisterPlanCookie,
  type RegisterAccountLevel,
} from "@/lib/talisu/register-plan";

export type RegisterActionLabels = {
  label: string;
  propose: string;
  claim: string;
  terms: string;
  register: string;
  checkouts: ReadonlyArray<{ id: string; label: string; listLabel?: string }>;
  /** Row under the PIN form (Ralf, Dec 5): PIN plus TEB / TVA / TTV. */
  upgradesLabel: string;
  upgrades: ReadonlyArray<{ id: string; label: string }>;
  consentBefore: string;
  consentTerms: string;
  consentAnd: string;
  consentPrivacy: string;
  consentAfter: string;
  entryTitle: string;
  entryBody: string;
  entryLabel: string;
  entrySubmit: string;
  entryChecking: string;
  entryBad: string;
  entryTooMany: string;
  entryNotReady: string;
  entryNeeded: string;
  close: string;
};

/** The PIN form copy (lib/talisu/content.ts, TALISU_REGISTER.pinForm). */
export type RegisterPinFormLabels = Localized<typeof TALISU_REGISTER.pinForm>;

/** Where the first three buttons go (decided on the server page). */
export type RegisterActionHrefs = {
  propose: string;
  claim: string;
  terms: string;
  /** Structure step, opened once the entry code is accepted. */
  register: string;
};

const LEVEL_GRID = "grid grid-cols-2 gap-2.5 @min-[28rem]:grid-cols-4";
const UPGRADES_GRID = "grid grid-cols-2 gap-2.5 @min-[36rem]:grid-cols-4";
const FIELD =
  "mt-1.5 block w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-[16px] text-neutral-950 outline-none focus:border-[#046BD9] focus:ring-2 focus:ring-[#046BD9]/20";
const LABEL = "block text-[13px] font-semibold text-neutral-700";

/** Every button has its own checkout page: /register/<id>. */
function actionHref(id: string): string | null {
  return registerEntryTargetPath(id);
}

type CheckState = {
  requested: string;
  fastCode: string;
  available: boolean;
  rootAccount: string | null;
};

/**
 * /register (Ralf, Dec 8): one PIN form instead of the four account buttons.
 * 1. "Assign to which Root Account" comes first. Blank: the visitor's own
 *    Root, FSBO or Adpro account, one PIN. Entered: a Derivative under that
 *    Root Account, whose PINs go onto that Root Account Mapsite.
 * 2. The account level is chosen in the form; the side panel only explains
 *    the levels (Terms of Service summaries).
 * 3. The initials check assigns the next free FAST Code (read-only).
 * 4. "Register the Account" opens that level's checkout (after the agent
 *    code), and the checkout leads on to the PIN registration.
 * Below it: the PIN and Upgrades row (PIN, TEB, TVA, TTV).
 */
export default function RegisterActions({
  labels,
  form,
  hrefs,
  entryGranted,
  initialOpen = false,
  nextProduct = null,
  initialCode = "",
}: {
  labels: RegisterActionLabels;
  form: RegisterPinFormLabels;
  hrefs: RegisterActionHrefs;
  entryGranted: boolean;
  /** Open the entry-code panel on load (bounced from a locked step). */
  initialOpen?: boolean;
  /** Product the visitor was sent back from, when the checkout was locked. */
  nextProduct?: string | null;
  /** Entry code typed in for the visitor (Home Market, Aisha's public code). */
  initialCode?: string;
}) {
  const router = useRouter();
  const baseId = useId();
  const [open, setOpen] = useState(initialOpen && !entryGranted);
  const [chosen, setChosen] = useState<string | null>(
    nextProduct && registerEntryTargetPath(nextProduct) ? nextProduct : null,
  );
  const [code, setCode] = useState(initialCode);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const [rootAccount, setRootAccount] = useState("");
  const [ownLevel, setOwnLevel] = useState<RegisterAccountLevel | null>(null);
  const [firstName, setFirstName] = useState("");
  const [middleName, setMiddleName] = useState("");
  const [lastName, setLastName] = useState("");
  const [check, setCheck] = useState<CheckState | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [checking, startCheck] = useTransition();
  const [levelsOpen, setLevelsOpen] = useState(false);
  const closeLevels = useCallback(() => setLevelsOpen(false), []);

  const rootValue = normalizeRootAccountInput(rootAccount);
  const level = registerLevelFor(rootValue, ownLevel);
  const levelLabel = (id: string) => {
    const item = labels.checkouts.find((c) => c.id === id);
    return item?.listLabel ?? item?.label ?? id;
  };

  const tab = `${METAL_TAB} ${METAL_TAB_UNSELECTED} cursor-pointer`;

  function renderAction(id: string, label: string) {
    const inner = (
      <>
        <span className={METAL_TAB_SHEEN} aria-hidden />
        <span className={`${METAL_TAB_LABEL} text-balance leading-tight`}>{label}</span>
      </>
    );
    const href = entryGranted ? actionHref(id) : null;
    if (href) {
      return (
        <Link
          key={id}
          href={href}
          data-testid={`register-action-${id}`}
          className={tab}
          style={{ backgroundImage: ADVISER_METAL_BG }}
        >
          {inner}
        </Link>
      );
    }
    return (
      <button
        key={id}
        type="button"
        data-testid={`register-action-${id}`}
        className={tab}
        style={{ backgroundImage: ADVISER_METAL_BG }}
        onClick={() => {
          setChosen(id);
          setError(null);
          setOpen(true);
        }}
      >
        {inner}
      </button>
    );
  }

  function goAfterCode(productId: string | null) {
    const id = productId || chosen;
    router.push((id && actionHref(id)) || hrefs.register);
    router.refresh();
  }

  function runCheck() {
    setFormError(null);
    startCheck(async () => {
      const res = await checkRegisterPinAction({ firstName, middleName, lastName, rootAccount });
      if (res.ok) {
        setCheck({
          requested: res.requested,
          fastCode: res.fastCode,
          available: res.available,
          rootAccount: res.rootAccount,
        });
        return;
      }
      setCheck(null);
      setFormError(form.errors[res.error]);
    });
  }

  function registerAccount() {
    if (!level) {
      setFormError(form.needLevel);
      return;
    }
    if (!check) {
      setFormError(form.needCheck);
      return;
    }
    setFormError(null);
    // Carried to the checkout and the PIN step in this browser only.
    writeRegisterPlanCookie({ level, fastCode: check.fastCode, rootAccount: check.rootAccount });
    if (entryGranted) {
      router.push(registerAccountCheckoutPath(level));
      return;
    }
    setChosen(level);
    setError(null);
    setOpen(true);
  }

  const entryPanel =
    open && !entryGranted ? (
      <form
        id={`${baseId}-entry`}
        data-testid="register-entry"
        method="post"
        className="relative mt-3 rounded-2xl border border-white/80 bg-[#fafaf7] px-4 py-4 text-neutral-900 shadow-[0_10px_30px_rgba(0,0,0,0.16)] sm:px-5"
        onSubmit={(e) => {
          e.preventDefault();
          setError(null);
          start(async () => {
            const res = await redeemRegisterEntryAction({ code });
            if (res.ok) {
              goAfterCode(chosen);
              return;
            }
            setError(
              res.error === "tooMany"
                ? labels.entryTooMany
                : res.error === "notReady"
                  ? labels.entryNotReady
                  : labels.entryBad,
            );
          });
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="text-[15px] font-semibold tracking-wide text-neutral-900 sm:text-[16px]">
            {labels.entryTitle}
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label={labels.close}
            className="-mr-1 -mt-1 rounded-full px-2 text-[20px] leading-none text-neutral-500 hover:bg-black/5 hover:text-neutral-900"
          >
            ×
          </button>
        </div>
        <div className="mt-2 text-[13.5px] leading-relaxed text-neutral-700 sm:text-[14px]">
          {initialOpen ? labels.entryNeeded : labels.entryBody}
        </div>
        <label className="mt-3 block text-[13px] font-semibold text-neutral-700">
          {labels.entryLabel}
          <SecretTextField
            value={code}
            onChange={(e) => setCode(e.target.value)}
            autoCapitalize="off"
            data-testid="register-entry-code"
            aria-label={labels.entryLabel}
            wrapperClassName="relative mt-1.5 w-full"
            className="w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-center font-mono text-lg tracking-[0.2em] outline-none focus:border-[#046BD9] focus:ring-2 focus:ring-[#046BD9]/20"
          />
        </label>
        {error ? (
          <div role="alert" data-testid="register-entry-error" className="mt-2 text-[13px] font-semibold text-red-700">
            {error}
          </div>
        ) : null}
        <button
          type="submit"
          disabled={pending || code.trim().length === 0}
          data-testid="register-entry-submit"
          className="mt-4 inline-flex min-h-12 items-center justify-center rounded-full bg-[#046BD9] px-6 py-2 text-[15px] font-semibold text-white shadow-[0_6px_14px_rgba(4,107,217,0.3)] hover:bg-[#0358b3] disabled:cursor-not-allowed disabled:bg-neutral-300 disabled:shadow-none sm:text-[16px]"
        >
          {pending ? labels.entryChecking : labels.entrySubmit} <span aria-hidden className="ml-2">→</span>
        </button>
      </form>
    ) : null;

  // The code panel opens under the button that asked for it.
  const panelInForm = !chosen || isRegisterAccountLevel(chosen);

  const levelNote = !level
    ? form.levelHint
    : level === REGISTER_DERIVATIVE_LEVEL
      ? fmt(form.derivativeNote, { code: displayRegisterCode(rootValue) })
      : form.onePinNote;

  return (
    <div className="mt-4 sm:mt-6" data-testid="register-actions">
      <div className="mb-3 text-[15px] font-medium leading-relaxed text-neutral-950 sm:text-[16px]">
        {labels.label}
      </div>
      <div
        className="@container rounded-2xl border border-black/10 bg-white/75 px-4 py-4 shadow-[0_6px_20px_rgba(0,0,0,0.06)] sm:px-5"
        data-testid="register-pin-form"
        data-level={level ?? ""}
      >
        <label className={LABEL} htmlFor={`${baseId}-root`}>
          {form.rootLabel}
        </label>
        <input
          id={`${baseId}-root`}
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          maxLength={60}
          data-testid="register-pin-root"
          value={rootAccount}
          onChange={(e) => {
            setRootAccount(e.target.value);
            setCheck(null);
            setFormError(null);
          }}
          className={`${FIELD} uppercase`}
        />
        <p className="mt-1.5 text-[13px] leading-snug text-neutral-600" data-testid="register-pin-root-hint">
          {rootValue ? form.rootDerivativeHint : form.rootBlankHint}
        </p>

        <fieldset className="mt-5" data-testid="register-pin-level" data-level={level ?? ""}>
          <legend className="flex w-full flex-wrap items-center justify-between gap-2">
            <span className={LABEL}>{form.levelLabel}</span>
            <button
              type="button"
              data-testid="register-levels-open"
              onClick={() => setLevelsOpen(true)}
              className="text-[13px] font-semibold text-[#046BD9] underline-offset-2 hover:underline"
            >
              {form.levelsAbout}
            </button>
          </legend>
          <div className={`mt-2 ${LEVEL_GRID}`}>
            {REGISTER_ACCOUNT_LEVELS.map((id) => {
              const on = level === id;
              const disabled = rootValue ? id !== REGISTER_DERIVATIVE_LEVEL : id === REGISTER_DERIVATIVE_LEVEL;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={on}
                  disabled={disabled}
                  data-testid={`register-level-${id}`}
                  onClick={() => {
                    setOwnLevel(id);
                    setFormError(null);
                  }}
                  className={`${METAL_TAB} ${on ? METAL_TAB_SELECTED : METAL_TAB_UNSELECTED} ${
                    disabled ? "cursor-not-allowed opacity-40" : "cursor-pointer"
                  }`}
                  style={{ backgroundImage: ADVISER_METAL_BG }}
                >
                  <span className={METAL_TAB_SHEEN} aria-hidden />
                  <span className={`${METAL_TAB_LABEL} text-balance leading-tight`}>{levelLabel(id)}</span>
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-[13px] leading-snug text-neutral-700" data-testid="register-pin-level-note">
            {levelNote}
          </p>
        </fieldset>

        <div className="mt-5 grid grid-cols-1 gap-3 @min-[28rem]:grid-cols-3">
          {(
            [
              ["first", form.firstName, firstName, setFirstName, "given-name"],
              ["middle", form.middleName, middleName, setMiddleName, "additional-name"],
              ["last", form.lastName, lastName, setLastName, "family-name"],
            ] as const
          ).map(([key, label, value, setValue, autoComplete]) => (
            <label key={key} className={LABEL}>
              {label}
              <input
                autoComplete={autoComplete}
                data-testid={`register-pin-${key}-name`}
                value={value}
                onChange={(e) => {
                  setValue(e.target.value);
                  setCheck(null);
                  setFormError(null);
                }}
                className={FIELD}
              />
            </label>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            data-testid="register-pin-check"
            disabled={checking || !firstName.trim() || !lastName.trim()}
            onClick={runCheck}
            className="inline-flex min-h-11 items-center justify-center rounded-full border border-[#046BD9] bg-white px-5 text-[15px] font-semibold text-[#046BD9] hover:bg-[#EAF3FF] disabled:cursor-not-allowed disabled:border-neutral-300 disabled:text-neutral-400"
          >
            {checking ? form.checking : form.check}
          </button>
          {check ? (
            <div
              data-testid="register-pin-fast-code"
              data-fast-code={check.fastCode}
              className="rounded-xl border border-[#046BD9]/25 bg-[#EAF3FF] px-3 py-2 text-[15px] font-semibold text-neutral-950"
            >
              {check.available
                ? fmt(form.assigned, { code: displayRegisterCode(check.fastCode) })
                : fmt(form.takenAssigned, {
                    requested: displayRegisterCode(check.requested),
                    code: displayRegisterCode(check.fastCode),
                  })}
            </div>
          ) : null}
        </div>

        {formError ? (
          <div role="alert" data-testid="register-pin-error" className="mt-3 text-[13px] font-semibold text-red-700">
            {formError}
          </div>
        ) : null}

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            data-testid="register-pin-submit"
            onClick={registerAccount}
            className="inline-flex min-h-12 items-center justify-center rounded-full bg-[#046BD9] px-6 py-2 text-[15px] font-semibold text-white shadow-[0_6px_14px_rgba(4,107,217,0.3)] hover:bg-[#0358b3] sm:text-[16px]"
          >
            {form.submit} <span aria-hidden className="ml-2">→</span>
          </button>
          <span className="text-[13px] leading-snug text-neutral-600">{form.submitNote}</span>
        </div>
        {panelInForm ? entryPanel : null}
      </div>

      <div className="@container">
        <div className="mt-5 text-[15px] font-medium leading-relaxed text-neutral-950 sm:text-[16px]" data-testid="register-upgrades-label">
          {labels.upgradesLabel}
        </div>
        <div className={`mt-3 ${UPGRADES_GRID}`} data-testid="register-upgrades">
          {labels.upgrades
            .filter((item) => (REGISTER_UPGRADE_IDS as ReadonlyArray<string>).includes(item.id))
            .map((item) => renderAction(item.id, item.label))}
        </div>
        {panelInForm ? null : entryPanel}
      </div>
      <p className="mx-auto mt-3 max-w-[40rem] text-center text-[13px] leading-relaxed text-neutral-600" data-testid="register-consent">
        {labels.consentBefore}{" "}
        <Link href="/terms" className="font-semibold text-[#046BD9] underline-offset-2 hover:underline">
          {labels.consentTerms}
        </Link>{" "}
        {labels.consentAnd}{" "}
        <Link href="/privacy" className="font-semibold text-[#046BD9] underline-offset-2 hover:underline">
          {labels.consentPrivacy}
        </Link>
        {labels.consentAfter}
      </p>

      <RegisterAccountLevelsDrawer open={levelsOpen} onClose={closeLevels} labels={form.levelsPanel} />
    </div>
  );
}
