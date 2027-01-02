"use client";

import { useState } from "react";
import { useT } from "@/lib/i18n/client";
import { completeSetPasswordAction } from "@/app/account/actions";

export default function SetPasswordForm({
  token,
  valid,
}: {
  token: string;
  valid: boolean;
}) {
  const copy = useT().accountAuth;
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState(valid ? "" : copy.linkInvalid);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!valid) return;
    setError("");
    if (password !== confirm) {
      setError(copy.passwordMismatch);
      return;
    }
    setLoading(true);
    try {
      const result = await completeSetPasswordAction({ token, password });
      if (!result.ok) {
        setError(result.error || copy.failed);
        return;
      }
      if (result.href) window.location.assign(result.href);
    } catch {
      setError(copy.failed);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full" data-testid="account-set-password-column">
      <p className="m-0 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#046BD9]">
        {copy.kicker}
      </p>
      <h1 className="m-0 mt-2 text-[28px] font-semibold text-neutral-950">{copy.setTitle}</h1>
      <p className="mt-3 mb-6 text-[15px] leading-relaxed text-neutral-600">{copy.setIntro}</p>
      <div className="rounded-2xl bg-white p-5 shadow-[0_4px_18px_rgba(0,0,0,0.08)] ring-1 ring-black/5 sm:p-6">
        <form method="post" onSubmit={handleSubmit} className="grid gap-3">
          <div>
            <label htmlFor="new-password" className="mb-1 block text-[12px] font-medium text-neutral-600">
              {copy.passwordLabel}
            </label>
            <input
              id="new-password"
              type="password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setError("");
              }}
              className="h-12 w-full rounded-md border border-neutral-300 bg-white px-4 text-neutral-900 outline-none focus:border-[#046BD9]"
              autoComplete="new-password"
              disabled={loading || !valid}
              required
              data-testid="set-password"
            />
          </div>
          <div>
            <label htmlFor="confirm-password" className="mb-1 block text-[12px] font-medium text-neutral-600">
              {copy.confirmLabel}
            </label>
            <input
              id="confirm-password"
              type="password"
              value={confirm}
              onChange={(event) => {
                setConfirm(event.target.value);
                setError("");
              }}
              className="h-12 w-full rounded-md border border-neutral-300 bg-white px-4 text-neutral-900 outline-none focus:border-[#046BD9]"
              autoComplete="new-password"
              disabled={loading || !valid}
              required
              data-testid="confirm-password"
            />
          </div>
          <p className="m-0 text-[12px] text-neutral-500">{copy.passwordRules}</p>
          {error ? (
            <p role="alert" className="text-[13px] text-red-700">
              {error}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={loading || !valid}
            className="inline-flex min-h-10 w-full items-center justify-center rounded-md bg-[#046BD9] px-5 text-[14px] font-semibold text-white disabled:opacity-60 tsplits-btn tsplits-btn-blue"
            data-testid="set-password-submit"
          >
            {loading ? copy.saving : copy.savePassword}
          </button>
        </form>
      </div>
    </div>
  );
}
