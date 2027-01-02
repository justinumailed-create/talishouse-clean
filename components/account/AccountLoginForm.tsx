"use client";

import { useState } from "react";
import Link from "next/link";
import { useT } from "@/lib/i18n/client";
import { loginAccountAction, requestSetPasswordAction } from "@/app/account/actions";
import { ACCOUNT_FORGOT_PATH } from "@/lib/fast-code-account-auth/constants";

export default function AccountLoginForm({
  nextPath = null,
  initialFastCode = "",
}: {
  nextPath?: string | null;
  initialFastCode?: string;
}) {
  const t = useT();
  const copy = t.accountAuth;
  const [fastCode, setFastCode] = useState(initialFastCode);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [needsPassword, setNeedsPassword] = useState(false);
  const [maskedEmail, setMaskedEmail] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setNotice("");
    setNeedsPassword(false);
    setLoading(true);
    try {
      const result = await loginAccountAction({ fastCode, password, nextPath });
      if (!result.ok) {
        if (result.needsPassword) {
          setNeedsPassword(true);
          setMaskedEmail(result.maskedEmail ?? null);
          setError("");
          return;
        }
        setError(result.error || copy.invalid);
        return;
      }
      if (result.href) window.location.assign(result.href);
    } catch {
      setError(copy.failed);
    } finally {
      setLoading(false);
    }
  }

  async function sendSetPassword() {
    setLoading(true);
    setError("");
    try {
      const result = await requestSetPasswordAction(fastCode);
      if (!result.ok) {
        setError(result.error || copy.failed);
        return;
      }
      setNotice(
        result.maskedEmail
          ? copy.linkSentHint.replace("{email}", result.maskedEmail)
          : copy.linkSent,
      );
    } catch {
      setError(copy.failed);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full" data-testid="account-login-column">
      <p className="m-0 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#046BD9]">
        {copy.kicker}
      </p>
      <h1 className="m-0 mt-2 text-[28px] font-semibold text-neutral-950">{copy.loginTitle}</h1>
      <p className="mt-3 mb-6 text-[15px] leading-relaxed text-neutral-600">{copy.loginIntro}</p>

      <div className="rounded-2xl bg-white p-5 shadow-[0_4px_18px_rgba(0,0,0,0.08)] ring-1 ring-black/5 sm:p-6">
        {needsPassword ? (
          <div className="space-y-4" data-testid="account-set-password-prompt">
            <p className="m-0 text-[15px] leading-relaxed text-neutral-700">{copy.needsPassword}</p>
            {maskedEmail ? (
              <p className="m-0 text-[13px] text-neutral-500">
                {copy.emailHint.replace("{email}", maskedEmail)}
              </p>
            ) : null}
            {notice ? (
              <p role="status" className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
                {notice}
              </p>
            ) : null}
            {error ? (
              <p role="alert" className="text-[13px] text-red-700">
                {error}
              </p>
            ) : null}
            <button
              type="button"
              disabled={loading}
              onClick={() => void sendSetPassword()}
              className="inline-flex min-h-10 w-full items-center justify-center rounded-md bg-[#046BD9] px-5 text-[14px] font-semibold text-white disabled:opacity-60 tsplits-btn tsplits-btn-blue"
              data-testid="account-send-set-password"
            >
              {loading ? copy.sending : copy.setPasswordCta}
            </button>
            <button
              type="button"
              className="w-full text-center text-[13px] text-neutral-600 underline"
              onClick={() => {
                setNeedsPassword(false);
                setNotice("");
              }}
            >
              {copy.backToLogin}
            </button>
          </div>
        ) : (
          <form method="post" onSubmit={handleSubmit} className="grid gap-3">
            <div>
              <label htmlFor="account-fast-code" className="mb-1 block text-[12px] font-medium text-neutral-600">
                {copy.fastCodeLabel}
              </label>
              <input
                id="account-fast-code"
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
                data-testid="account-fast-code"
              />
            </div>
            <div>
              <label htmlFor="account-password" className="mb-1 block text-[12px] font-medium text-neutral-600">
                {copy.passwordLabel}
              </label>
              <input
                id="account-password"
                type="password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  setError("");
                }}
                className="h-12 w-full rounded-md border border-neutral-300 bg-white px-4 text-neutral-900 outline-none focus:border-[#046BD9]"
                autoComplete="current-password"
                disabled={loading}
                required
                data-testid="account-password"
              />
            </div>
            {error ? (
              <p role="alert" className="text-[13px] text-red-700">
                {error}
              </p>
            ) : null}
            <button
              type="submit"
              disabled={loading}
              className="inline-flex min-h-10 w-full items-center justify-center rounded-md bg-[#046BD9] px-5 text-[14px] font-semibold text-white disabled:opacity-60 tsplits-btn tsplits-btn-blue"
              data-testid="account-login-submit"
            >
              {loading ? copy.signingIn : copy.signIn}
            </button>
            <Link href={ACCOUNT_FORGOT_PATH} className="text-center text-[13px] text-[#046BD9]">
              {copy.forgot}
            </Link>
          </form>
        )}
      </div>
    </div>
  );
}
