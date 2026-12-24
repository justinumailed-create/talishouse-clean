"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useT } from "@/lib/i18n/client";
import {
  AUTO_TEB_FAST_CODE_STORAGE_KEY,
  readAutoTebStoredFastCode,
} from "@/lib/talispros/auto-teb-fast-code";
import {
  AUTO_TEB_REQUEST_STORAGE_KEY,
  readAutoTebStoredRequest,
} from "@/lib/talispros/auto-teb-request";
import {
  assignAutoTebFastCodeAction,
  checkAutoTebFastCodeAction,
  openAutoTebFastCodeAction,
} from "@/app/mapsites/auto-teb/fast-code/actions";
import { displayRegisterFastCode } from "@/lib/talisu/register-fast-code";

const NAV_BLUE_BUTTON =
  "inline-flex items-center justify-center rounded-md bg-[var(--talis-nav-blue)] font-semibold text-white transition hover:bg-[var(--talis-nav-blue-hover)] disabled:opacity-60 tsplits-btn tsplits-btn-blue";
const FIELD =
  "h-12 w-full rounded-md border border-neutral-300 bg-white px-4 text-[15px] text-neutral-950 outline-none focus:border-[var(--talis-nav-blue)]";

function storeFastCode(code: string) {
  window.localStorage.setItem(AUTO_TEB_FAST_CODE_STORAGE_KEY, code.trim().toLowerCase());
}

export default function AutoTebAssignFastCode() {
  const t = useT().autoTebProcess;
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [existingCode, setExistingCode] = useState("");
  const [checkedCode, setCheckedCode] = useState("");
  const [assignedCode, setAssignedCode] = useState("");
  const [bookshelfHref, setBookshelfHref] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<"check" | "assign" | "open" | null>(null);

  useEffect(() => {
    const stored = readAutoTebStoredFastCode(
      window.localStorage.getItem(AUTO_TEB_FAST_CODE_STORAGE_KEY),
    );
    if (!stored) return;
    setAssignedCode(stored);
    setBookshelfHref(`/talisbooks/fast/${encodeURIComponent(stored)}`);
  }, []);

  function requestBinding() {
    const stored = readAutoTebStoredRequest(
      window.localStorage.getItem(AUTO_TEB_REQUEST_STORAGE_KEY),
    );
    return stored
      ? { requestId: stored.requestId, claimToken: stored.claimToken }
      : { requestId: null, claimToken: null };
  }

  async function onCheck(event: FormEvent) {
    event.preventDefault();
    setError("");
    setBusy("check");
    try {
      const result = await checkAutoTebFastCodeAction({ firstName, lastName });
      if (!result.ok) {
        setCheckedCode("");
        setError(
          result.error === "name"
            ? t.assignNeedName
            : result.error === "noneLeft"
              ? t.assignNoneLeft
              : result.error === "unavailable"
                ? t.assignUnavailable
                : t.assignFailed,
        );
        return;
      }
      setCheckedCode(result.fastCode);
    } catch {
      setError(t.assignFailed);
    } finally {
      setBusy(null);
    }
  }

  async function onAssign() {
    if (!checkedCode) {
      setError(t.assignNeedCheck);
      return;
    }
    setError("");
    setBusy("assign");
    try {
      const result = await assignAutoTebFastCodeAction({
        firstName,
        lastName,
        ...requestBinding(),
      });
      if (!result.ok) {
        setError(
          result.error === "name"
            ? t.assignNeedName
            : result.error === "noneLeft"
              ? t.assignNoneLeft
              : result.error === "unavailable"
                ? t.assignUnavailable
                : t.assignFailed,
        );
        return;
      }
      storeFastCode(result.fastCode);
      setAssignedCode(result.fastCode);
      setBookshelfHref(result.href);
    } catch {
      setError(t.assignFailed);
    } finally {
      setBusy(null);
    }
  }

  async function onOpenExisting(event: FormEvent) {
    event.preventDefault();
    setError("");
    setBusy("open");
    try {
      const result = await openAutoTebFastCodeAction({ fastCode: existingCode });
      if (!result.ok) {
        setError(
          result.error === "fastCode"
            ? t.assignNeedCode
            : result.error === "fastCodeNotFound"
              ? t.assignCodeNotFound
              : t.assignFailed,
        );
        return;
      }
      storeFastCode(result.fastCode);
      window.location.assign("/mapsites/auto-teb");
    } catch {
      setError(t.assignFailed);
      setBusy(null);
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 sm:py-10" data-testid="auto-teb-assign-fast-code">
      <p className="m-0 text-[12px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
        {t.eyebrow}
      </p>
      <h1 className="mt-2 text-[28px] font-semibold tracking-tight text-neutral-950 sm:text-[34px]">
        {t.assignTitle}
      </h1>
      <p className="mt-3 text-[16px] leading-relaxed text-neutral-700">{t.assignBody}</p>

      {assignedCode ? (
        <section
          className="mt-8 rounded-2xl border border-neutral-200 bg-white p-5 shadow-[0_8px_24px_rgba(0,0,0,0.06)] sm:p-6"
          data-testid="auto-teb-assigned"
        >
          <p className="m-0 text-[16px] font-semibold text-neutral-950">
            {t.assignReady.replace("{code}", displayRegisterFastCode(assignedCode))}
          </p>
          <p className="mt-2 text-[15px] leading-relaxed text-neutral-700">{t.assignReadyBody}</p>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/mapsites/auto-teb"
              data-testid="auto-teb-continue-request"
              className={`${NAV_BLUE_BUTTON} h-11 px-5 text-[14px]`}
            >
              {t.requestButton}
            </Link>
            <Link
              href={bookshelfHref || `/talisbooks/fast/${encodeURIComponent(assignedCode)}`}
              data-testid="auto-teb-open-bookshelf"
              className={`${NAV_BLUE_BUTTON} h-11 px-5 text-[14px]`}
            >
              {t.assignOpenBookshelf}
            </Link>
          </div>
        </section>
      ) : (
        <section
          className="mt-8 rounded-2xl border border-neutral-200 bg-white p-5 shadow-[0_8px_24px_rgba(0,0,0,0.06)] sm:p-6"
          data-testid="auto-teb-assign-form"
        >
          <form className="flex flex-col gap-3" onSubmit={onCheck}>
            <label className="text-[13px] font-medium text-neutral-700" htmlFor="auto-teb-first-name">
              {t.assignFirstName}
            </label>
            <input
              id="auto-teb-first-name"
              name="firstName"
              value={firstName}
              onChange={(event) => {
                setFirstName(event.target.value);
                setCheckedCode("");
              }}
              autoComplete="given-name"
              data-testid="auto-teb-first-name"
              className={FIELD}
            />
            <label className="text-[13px] font-medium text-neutral-700" htmlFor="auto-teb-last-name">
              {t.assignLastName}
            </label>
            <input
              id="auto-teb-last-name"
              name="lastName"
              value={lastName}
              onChange={(event) => {
                setLastName(event.target.value);
                setCheckedCode("");
              }}
              autoComplete="family-name"
              data-testid="auto-teb-last-name"
              className={FIELD}
            />
            <button
              type="submit"
              disabled={busy !== null}
              data-testid="auto-teb-check-fast-code"
              className={`${NAV_BLUE_BUTTON} h-12 px-5 text-[15px]`}
            >
              {busy === "check" ? t.assignChecking : t.assignCheck}
            </button>
          </form>
          {checkedCode ? (
            <div className="mt-4" data-testid="auto-teb-checked-code">
              <p className="m-0 text-[15px] font-medium text-neutral-800">
                {t.assignAvailable.replace("{code}", displayRegisterFastCode(checkedCode))}
              </p>
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => void onAssign()}
                data-testid="auto-teb-assign-button"
                className={`${NAV_BLUE_BUTTON} mt-3 h-12 px-5 text-[15px]`}
              >
                {busy === "assign" ? t.assigning : t.assignButton}
              </button>
            </div>
          ) : null}
        </section>
      )}

      <section
        className="mt-6 rounded-2xl border border-neutral-200 bg-white p-5 shadow-[0_8px_24px_rgba(0,0,0,0.06)] sm:p-6"
        data-testid="auto-teb-open-existing"
      >
        <h2 className="m-0 text-[18px] font-semibold tracking-tight text-neutral-950">
          {t.assignHaveCode}
        </h2>
        <p className="mt-2 text-[15px] leading-relaxed text-neutral-700">{t.assignHaveCodeBody}</p>
        <form className="mt-4 flex flex-col gap-3 sm:flex-row" onSubmit={onOpenExisting}>
          <label className="sr-only" htmlFor="auto-teb-existing-code">
            {t.assignCodeLabel}
          </label>
          <input
            id="auto-teb-existing-code"
            name="fastCode"
            value={existingCode}
            onChange={(event) => setExistingCode(event.target.value)}
            placeholder={t.assignCodePlaceholder}
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            data-testid="auto-teb-existing-code"
            className={`${FIELD} sm:flex-1`}
          />
          <button
            type="submit"
            disabled={busy !== null}
            data-testid="auto-teb-open-code"
            className={`${NAV_BLUE_BUTTON} h-12 px-5 text-[15px]`}
          >
            {busy === "open" ? t.assignOpening : t.requestButton}
          </button>
        </form>
      </section>

      {error ? (
        <p className="mt-3 text-[14px] text-neutral-800" data-testid="auto-teb-assign-error" role="alert">
          {error}
        </p>
      ) : null}

      <p className="mt-6 flex flex-col gap-2 sm:flex-row sm:gap-4">
        <Link href="/mapsites/auto-teb" className="text-[14px] font-medium text-neutral-700 underline-offset-2 hover:underline">
          {t.assignBackToProcess}
        </Link>
        <Link href="/mapsites" className="text-[14px] font-medium text-neutral-700 underline-offset-2 hover:underline">
          {t.backToSamples}
        </Link>
      </p>
    </div>
  );
}
