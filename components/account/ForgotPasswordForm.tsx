"use client";

import { useState } from "react";
import Link from "next/link";
import { useT } from "@/lib/i18n/client";
import { requestForgotPasswordAction } from "@/app/account/actions";
import { ACCOUNT_LOGIN_PATH } from "@/lib/fast-code-account-auth/constants";

export default function ForgotPasswordForm() {
  const copy = useT().accountAuth;
  const [fastCode, setFastCode] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setNotice("");
    setLoading(true);
    try {
      const result = await requestForgotPasswordAction(fastCode);
      if (!result.ok) {
        setError(result.error || copy.failed);
        return;
      }
      setNotice(copy.forgotSent);
    } catch {
      setError(copy.failed);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full" data-testid="account-forgot-column">
      <p className="m-0 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#046BD9]">
        {copy.kicker}
      </p>
      <h1 className="m-0 mt-2 text-[28px] font-semibold text-neutral-950">{copy.forgotTitle}</h1>
      <p className="mt-3 mb-6 text-[15px] leading-relaxed text-neutral-600">{copy.forgotIntro}</p>
      <div className="rounded-2xl bg-white p-5 shadow-[0_4px_18px_rgba(0,0,0,0.08)] ring-1 ring-black/5 sm:p-6">
        <form method="post" onSubmit={handleSubmit} className="grid gap-3">
          <div>
            <label htmlFor="forgot-fast-code" className="mb-1 block text-[12px] font-medium text-neutral-600">
              {copy.fastCodeLabel}
            </label>
            <input
              id="forgot-fast-code"
              value={fastCode}
              onChange={(event) => {
                setFastCode(event.target.value);
                setError("");
              }}
              className="h-12 w-full rounded-md border border-neutral-300 bg-white px-4 font-mono uppercase tracking-[0.18em] text-neutral-900 outline-none focus:border-[#046BD9]"
              placeholder={copy.fastCodePlaceholder}
              autoCapitalize="characters"
              autoComplete="username"
              autoFocus
              disabled={loading}
              required
              data-testid="forgot-fast-code"
            />
          </div>
          {error ? (
            <p role="alert" className="text-[13px] text-red-700">
              {error}
            </p>
          ) : null}
          {notice ? (
            <p role="status" className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
              {notice}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={loading}
            className="inline-flex min-h-10 w-full items-center justify-center rounded-md bg-[#046BD9] px-5 text-[14px] font-semibold text-white disabled:opacity-60 tsplits-btn tsplits-btn-blue"
            data-testid="forgot-password-submit"
          >
            {loading ? copy.sending : copy.forgotCta}
          </button>
          <Link href={ACCOUNT_LOGIN_PATH} className="text-center text-[13px] text-[#046BD9]">
            {copy.backToLogin}
          </Link>
        </form>
      </div>
    </div>
  );
}
