"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ADVISER_METAL_BG } from "@/components/talisu/AdviserLayout";
import {
  METAL_TAB,
  METAL_TAB_LABEL,
  METAL_TAB_SELECTED,
  METAL_TAB_SHEEN,
  METAL_TAB_UNSELECTED,
} from "@/components/talisu/metal-tab";
import { redeemRegisterEntryAction } from "@/app/talisu/reg/actions";
import {
  checkExistingFastCodeAction,
  checkRegisterPinAction,
} from "@/app/register/pin-form-actions";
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
  REGISTER_ACCOUNT_LEVELS,
  REGISTER_DERIVATIVE_LEVEL,
  REGISTER_EXISTING_LEVEL,
  writeRegisterPlanCookie,
  type RegisterAccountLevel,
} from "@/lib/talisu/register-plan";

/** Level buttons with a mouseover label (Ralf, Dec 22). */
const LEVEL_HOVER_IDS: readonly string[] = ["broker", REGISTER_DERIVATIVE_LEVEL, "fsbo", "adpro"];

export type RegisterActionLabels = {
  label: string;
  propose: string;
  claim: string;
  terms: string;
  register: string;
  checkouts: ReadonlyArray<{ id: string; label: string; listLabel?: string }>;
  /** Full-width Root registration, default account level (Ralf, Dec 21). */
  rootRegister: string;
  /** Note under the choices: TEB, TVA and TTV are PIN upgrades. */
  upgradesLabel: string;
  upgrades: ReadonlyArray<{ id: string; label: string; hint: string }>;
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
const CHOICE_GRID = "grid grid-cols-2 gap-x-2.5 gap-y-3 sm:grid-cols-4";
const FIELD =
  "mt-1.5 block w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-[16px] text-neutral-950 outline-none focus:border-[#046BD9] focus:ring-2 focus:ring-[#046BD9]/20";
const LABEL = "block text-[13px] font-semibold text-neutral-700";
const PRIMARY =
  "inline-flex min-h-12 items-center justify-center rounded-md bg-[#046BD9] px-6 py-2 text-[15px] font-semibold text-white shadow-[0_6px_14px_rgba(4,107,217,0.3)] hover:bg-[#0358b3] disabled:cursor-not-allowed disabled:bg-neutral-300 disabled:shadow-none sm:text-[16px] tsplits-btn tsplits-btn-blue";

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

type ModalView = "pin" | "entry" | null;
type PathChoice = "existing" | "new";

/**
 * /register (Ralf, Dec 11): a clean page with four plain choices, PIN, TEB,
 * TVA and TTV (the last three upgrade a PIN). The PIN form opens only as a
 * pop-up.
 *
 * PIN pop-up:
 * 1. "I already have a FAST Code": the code is looked up (read-only), nothing
 *    is generated, and the visitor goes on to PIN registration.
 * 2. "I'm new": "What best describes you?" (Root, Derivative, FSBO, Adpro;
 *    a Derivative also enters its Root Account), the
 *    initials check for the next free FAST Code (read-only), then
 *    "Register the Account", which opens that level's checkout (after the
 *    agent code), and the checkout leads on to the PIN registration.
 * The registration code (agent entry) is asked in the same pop-up.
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
  /** Open the entry-code pop-up on load (bounced from a locked step). */
  initialOpen?: boolean;
  /** Product the visitor was sent back from, when the checkout was locked. */
  nextProduct?: string | null;
  /** Entry code typed in for the visitor (Home Market, Aisha's public code). */
  initialCode?: string;
}) {
  const router = useRouter();
  const baseId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const [modal, setModal] = useState<ModalView>(initialOpen && !entryGranted ? "entry" : null);
  const [chosen, setChosen] = useState<string | null>(
    nextProduct && registerEntryTargetPath(nextProduct) ? nextProduct : null,
  );
  const [code, setCode] = useState(initialCode);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const [path, setPath] = useState<PathChoice | null>(null);
  const [existingCode, setExistingCode] = useState("");
  const [rootAccount, setRootAccount] = useState("");
  const [ownLevel, setOwnLevel] = useState<RegisterAccountLevel | null>(null);
  const [firstName, setFirstName] = useState("");
  const [middleName, setMiddleName] = useState("");
  const [lastName, setLastName] = useState("");
  const [check, setCheck] = useState<CheckState | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [checking, startCheck] = useTransition();

  // "I'm new" (Ralf, Dec 13): "What best describes you?" comes first (Root,
  // Derivative, FSBO or Adpro). Only a Derivative names a Root Account.
  const level = ownLevel;
  const isDerivative = level === REGISTER_DERIVATIVE_LEVEL;
  const rootValue = isDerivative ? normalizeRootAccountInput(rootAccount) : "";
  const levelLabel = (id: string) => {
    const item = labels.checkouts.find((c) => c.id === id);
    return item?.listLabel ?? item?.label ?? id;
  };

  const closeModal = useCallback(() => {
    setModal(null);
    setError(null);
  }, []);

  // Escape closes the pop-up; the page behind it does not scroll.
  useEffect(() => {
    if (!modal) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeModal();
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [modal, closeModal]);

  const tab = `${METAL_TAB} ${METAL_TAB_UNSELECTED} cursor-pointer`;
  const pinButtonRef = useRef<HTMLButtonElement>(null);

  // Homepage PINs opens /register?product=pin. Keep that choice selected and on screen.
  useEffect(() => {
    if (nextProduct !== "pin") return;
    const button = pinButtonRef.current;
    if (!button) return;
    const rect = button.getBoundingClientRect();
    const fullyVisible = rect.top >= 0 && rect.bottom <= window.innerHeight;
    if (!fullyVisible) button.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [nextProduct]);

  function renderRootRegister() {
    const inner = (
      <>
        <span className={METAL_TAB_SHEEN} aria-hidden />
        <span className={`${METAL_TAB_LABEL} text-balance leading-tight`}>{labels.rootRegister}</span>
      </>
    );
    // Same gate as TEB, TVA and TTV: ask for the registration code, then
    // open the first-party /register/root checkout.
    const href = entryGranted ? actionHref("root") : null;
    const className = `${tab} mb-2.5 w-full`;
    return href ? (
      <Link
        href={href}
        data-testid="register-root-account"
        className={className}
        style={{ backgroundImage: ADVISER_METAL_BG }}
      >
        {inner}
      </Link>
    ) : (
      <button
        type="button"
        data-testid="register-root-account"
        className={className}
        style={{ backgroundImage: ADVISER_METAL_BG }}
        onClick={() => {
          setError(null);
          setChosen("root");
          setModal("entry");
        }}
      >
        {inner}
      </button>
    );
  }

  function renderChoice(id: string, label: string) {
    const inner = (
      <>
        <span className={METAL_TAB_SHEEN} aria-hidden />
        <span className={`${METAL_TAB_LABEL} text-balance leading-tight`}>{label}</span>
      </>
    );
    // PIN always opens the pop-up. The upgrades go straight to their checkout
    // once the registration code is accepted, and ask for it in the pop-up first.
    const href = id !== "pin" && entryGranted ? actionHref(id) : null;
    const selected = chosen === id;
    const choiceClass = `${METAL_TAB} ${selected ? METAL_TAB_SELECTED : METAL_TAB_UNSELECTED} cursor-pointer`;
    return (
      <div
        key={id}
        className={`flex min-w-0 flex-col items-stretch${
          selected ? " rounded-xl outline outline-2 outline-offset-2 outline-[#046BD9]" : ""
        }`}
      >
        {href ? (
          <Link
            href={href}
            data-testid={`register-action-${id}`}
            data-selected={selected ? "1" : "0"}
            aria-pressed={selected}
            className={choiceClass}
            style={{ backgroundImage: ADVISER_METAL_BG }}
          >
            {inner}
          </Link>
        ) : (
          <button
            ref={id === "pin" ? pinButtonRef : undefined}
            type="button"
            data-testid={`register-action-${id}`}
            data-selected={selected ? "1" : "0"}
            aria-pressed={selected}
            className={choiceClass}
            style={{ backgroundImage: ADVISER_METAL_BG }}
            onClick={() => {
              setError(null);
              if (id === "pin") {
                setChosen("pin");
                setModal("pin");
                return;
              }
              setChosen(id);
              setModal("entry");
            }}
          >
            {inner}
          </button>
        )}
      </div>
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
      const res = await checkRegisterPinAction({ firstName, middleName, lastName, rootAccount: rootValue });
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
    if (isDerivative && !rootValue) {
      setFormError(form.errors.rootAccount);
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
    setModal("entry");
  }

  /** Existing FAST Code: looked up only (nothing is generated), then on to the PIN. */
  function continueWithExistingCode() {
    setFormError(null);
    startCheck(async () => {
      const res = await checkExistingFastCodeAction({ fastCode: existingCode });
      if (!res.ok) {
        setFormError(form.errors[res.error]);
        return;
      }
      writeRegisterPlanCookie({ level: REGISTER_EXISTING_LEVEL, fastCode: res.fastCode, rootAccount: null });
      if (entryGranted) {
        router.push(actionHref("pin") ?? hrefs.register);
        return;
      }
      setChosen("pin");
      setError(null);
      setModal("entry");
    });
  }

  const entryView = (
    <form
      id={`${baseId}-entry`}
      data-testid="register-entry"
      method="post"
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
      <div className="text-[13.5px] leading-relaxed text-neutral-700 sm:text-[14px]">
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
        className={`mt-4 ${PRIMARY}`}
      >
        {pending ? labels.entryChecking : labels.entrySubmit} <span aria-hidden className="ml-2">→</span>
      </button>
    </form>
  );

  function pathButton(id: PathChoice, text: string) {
    const on = path === id;
    return (
      <button
        type="button"
        aria-pressed={on}
        data-testid={`register-path-${id}`}
        onClick={() => {
          setPath(id);
          setFormError(null);
        }}
        className={`flex min-h-12 items-center justify-center rounded-xl border px-3 py-2 text-center text-[14.5px] font-semibold leading-snug transition ${
          on
            ? "border-[#046BD9] bg-[#EAF3FF] text-[#046BD9] ring-2 ring-[#046BD9]/20"
            : "border-black/15 bg-white text-neutral-900 hover:border-[#046BD9]/50"
        }`}
      >
        {text}
      </button>
    );
  }

  const pinView = (
    <div data-testid="register-pin-form" data-level={level ?? ""} data-path={path ?? ""} className="@container">
      <fieldset data-testid="register-pin-path">
        <legend className={LABEL}>{form.pathLabel}</legend>
        <div className="mt-2 grid grid-cols-1 gap-2.5 @min-[26rem]:grid-cols-2">
          {pathButton("existing", form.haveCode)}
          {pathButton("new", form.isNew)}
        </div>
      </fieldset>

      {path === "existing" ? (
        <div className="mt-5" data-testid="register-pin-existing">
          <label className={LABEL} htmlFor={`${baseId}-code`}>
            {form.existingLabel}
          </label>
          <input
            id={`${baseId}-code`}
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            maxLength={12}
            data-testid="register-pin-existing-code"
            value={existingCode}
            onChange={(e) => {
              setExistingCode(e.target.value);
              setFormError(null);
            }}
            className={`${FIELD} uppercase`}
          />
          <p className="mt-1.5 text-[13px] leading-snug text-neutral-600">{form.existingNote}</p>
          {formError ? (
            <div role="alert" data-testid="register-pin-error" className="mt-3 text-[13px] font-semibold text-red-700">
              {formError}
            </div>
          ) : null}
          <button
            type="button"
            data-testid="register-pin-existing-submit"
            disabled={checking || !existingCode.trim()}
            onClick={continueWithExistingCode}
            className={`mt-5 ${PRIMARY}`}
          >
            {checking ? form.checking : form.existingSubmit} <span aria-hidden className="ml-2">→</span>
          </button>
        </div>
      ) : null}

      {path === "new" ? (
        <div className="mt-5" data-testid="register-pin-new">
          <fieldset data-testid="register-pin-level" data-level={level ?? ""}>
            <legend className={LABEL}>{form.levelLabel}</legend>
            {/* Extra top gap leaves room for the Root and Derivative hover labels. */}
            <div className={`mt-7 ${LEVEL_GRID}`}>
              {REGISTER_ACCOUNT_LEVELS.map((id) => {
                const on = level === id;
                // Mouseover on Root and Derivative: Broker and Agent (Arun, Dec 14).
                const hover = LEVEL_HOVER_IDS.includes(id)
                  ? (form.levelHover as Record<string, string | undefined>)[id]
                  : undefined;
                return (
                  <span key={id} className="group/level relative block">
                  <button
                    type="button"
                    aria-pressed={on}
                    data-testid={`register-level-${id}`}
                    aria-describedby={hover ? `${baseId}-level-${id}-tip` : undefined}
                    onClick={() => {
                      setOwnLevel(id);
                      setCheck(null);
                      setFormError(null);
                    }}
                    className={`${METAL_TAB} ${on ? METAL_TAB_SELECTED : METAL_TAB_UNSELECTED} cursor-pointer`}
                    style={{ backgroundImage: ADVISER_METAL_BG }}
                  >
                    <span className={METAL_TAB_SHEEN} aria-hidden />
                    <span className={`${METAL_TAB_LABEL} text-balance leading-tight`}>{levelLabel(id)}</span>
                  </button>
                  {hover ? (
                    <span
                      role="tooltip"
                      id={`${baseId}-level-${id}-tip`}
                      data-testid={`register-level-${id}-tip`}
                      className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-1 hidden w-max max-w-[16rem] -translate-x-1/2 rounded-md bg-neutral-950 px-2 py-1 text-center text-[11px] font-semibold tracking-wide text-white shadow-lg group-hover/level:block"
                    >
                      {hover}
                    </span>
                  ) : null}
                  </span>
                );
              })}
            </div>
            {level ? (
              <p className="mt-2 text-[13px] leading-snug text-neutral-700" data-testid="register-pin-level-note">
                {isDerivative ? form.rootDerivativeHint : form.onePinNote}
              </p>
            ) : null}
          </fieldset>

          {isDerivative ? (
            <div className="mt-5" data-testid="register-pin-root-field">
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
            </div>
          ) : null}


          <div className="mt-5 grid grid-cols-1 gap-3 @min-[28rem]:grid-cols-3">
            {(
              [
                ["first", form.firstName, firstName, setFirstName, "given-name"],
                ["middle", form.middleName, middleName, setMiddleName, "additional-name"],
                ["last", form.lastName, lastName, setLastName, "family-name"],
              ] as const
            ).map(([key, label, value, setValue, autoComplete]) => (
              <label key={key} className={`${LABEL} flex flex-col`}>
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
                  className={`${FIELD} mt-auto!`}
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
              className="inline-flex min-h-11 items-center justify-center rounded-md border border-[#046BD9] bg-white px-5 text-[15px] font-semibold text-[#046BD9] hover:bg-[#EAF3FF] disabled:cursor-not-allowed disabled:border-neutral-300 disabled:text-neutral-400 tsplits-btn tsplits-btn-white"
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
            <button type="button" data-testid="register-pin-submit" onClick={registerAccount} className={PRIMARY}>
              {form.submit} <span aria-hidden className="ml-2">→</span>
            </button>
            <span className="text-[13px] leading-snug text-neutral-600">{form.submitNote}</span>
          </div>
        </div>
      ) : null}
    </div>
  );

  const modalTitle = modal === "entry" ? labels.entryTitle : form.modalTitle;

  return (
    <div className="mt-4 sm:mt-6" data-testid="register-actions">
      <div className="mb-3 text-[15px] font-medium leading-relaxed text-neutral-950 sm:text-[16px]">
        {labels.label}
      </div>
      <div className="@container">
        {renderRootRegister()}
        <div className={CHOICE_GRID} data-testid="register-upgrades">
          {labels.upgrades
            .filter((item) => item.id === "pin" || (REGISTER_UPGRADE_IDS as ReadonlyArray<string>).includes(item.id))
            .map((item) => renderChoice(item.id, item.label))}
        </div>
      </div>
      <p className="mt-5 max-w-[40rem] text-[13px] leading-relaxed text-neutral-600" data-testid="register-consent">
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

      {modal ? (
        <div
          className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-4"
          data-testid="register-modal"
          data-view={modal}
        >
          <button
            type="button"
            tabIndex={-1}
            aria-label={labels.close}
            className="absolute inset-0 cursor-default bg-neutral-950/45"
            onClick={closeModal}
          />
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={`${baseId}-title`}
            tabIndex={-1}
            className="relative max-h-[92dvh] w-full max-w-[34rem]! overflow-y-auto rounded-t-2xl bg-[#fafaf7] px-5 pb-6 pt-5 text-neutral-900 shadow-[0_20px_60px_rgba(0,0,0,0.35)] outline-none sm:rounded-2xl sm:px-6"
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <h2
                id={`${baseId}-title`}
                className="m-0 text-[18px] font-semibold tracking-wide text-neutral-950 sm:text-[20px]"
              >
                {modalTitle}
              </h2>
              <button
                type="button"
                onClick={closeModal}
                data-testid="register-modal-close"
                aria-label={labels.close}
                className="-mr-1 -mt-1 rounded-full px-2 text-[22px] leading-none text-neutral-500 hover:bg-black/5 hover:text-neutral-900"
              >
                ×
              </button>
            </div>
            {modal === "entry" ? entryView : pinView}
          </div>
        </div>
      ) : null}

    </div>
  );
}
