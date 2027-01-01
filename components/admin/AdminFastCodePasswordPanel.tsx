"use client";

import { useState } from "react";
import {
  adminSendPasswordLinkAction,
  adminSetTemporaryPasswordAction,
} from "@/app/admin/mapsites/password-actions";
import { useT } from "@/lib/i18n/client";

export default function AdminFastCodePasswordPanel({
  fastCode,
  sampleMode = false,
}: {
  fastCode: string;
  sampleMode?: boolean;
}) {
  const copy = useT().accountAuth;
  const [password, setPassword] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function sendLink() {
    setLoading(true);
    setError("");
    setNotice("");
    try {
      const result = await adminSendPasswordLinkAction(fastCode, sampleMode);
      if (!result.ok) {
        setError(result.error || copy.adminLinkFailed);
        return;
      }
      setNotice(copy.adminLinkSent);
    } catch {
      setError(copy.adminLinkFailed);
    } finally {
      setLoading(false);
    }
  }

  async function setTempPassword(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setNotice("");
    try {
      const result = await adminSetTemporaryPasswordAction(fastCode, password, sampleMode);
      if (!result.ok) {
        setError(result.error || copy.adminTempFailed);
        return;
      }
      setPassword("");
      setNotice(copy.adminTempSaved);
    } catch {
      setError(copy.adminTempFailed);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      className="rounded-xl border border-neutral-200 bg-white p-5"
      data-testid="admin-fast-code-password-panel"
    >
      <h2 className="m-0 text-lg font-semibold text-neutral-900">{copy.adminTitle}</h2>
      <p className="mt-1 text-sm text-neutral-500">
        {copy.adminIntro.replace("{code}", fastCode.toUpperCase())}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={loading}
          onClick={() => void sendLink()}
          className="inline-flex min-h-10 items-center justify-center rounded-md bg-[#046BD9] px-4 text-sm font-semibold text-white disabled:opacity-60 tsplits-btn tsplits-btn-blue"
          data-testid="admin-send-password-link"
        >
          {copy.adminSendLink}
        </button>
      </div>
      <form method="post" onSubmit={setTempPassword} className="mt-4 grid gap-2 sm:max-w-sm">
        <label htmlFor="admin-temp-password" className="text-[12px] font-medium text-neutral-600">
          {copy.adminTempLabel}
        </label>
        <input
          id="admin-temp-password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="h-11 rounded-md border border-neutral-300 px-3"
          autoComplete="new-password"
          disabled={loading}
          required
          data-testid="admin-temp-password"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex min-h-10 items-center justify-center rounded-md bg-[#046BD9] px-4 text-sm font-semibold text-white disabled:opacity-60 tsplits-btn tsplits-btn-blue"
          data-testid="admin-set-temp-password"
        >
          {copy.adminSetTemp}
        </button>
      </form>
      {notice ? (
        <p role="status" className="mt-3 text-sm text-emerald-800">
          {notice}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="mt-3 text-sm text-red-700">
          {error}
        </p>
      ) : null}
    </section>
  );
}
