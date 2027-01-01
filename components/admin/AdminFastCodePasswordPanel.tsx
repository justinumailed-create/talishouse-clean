"use client";

import { useState } from "react";
import {
  adminSendPasswordLinkAction,
  adminSetTemporaryPasswordAction,
} from "@/app/admin/mapsites/password-actions";

export default function AdminFastCodePasswordPanel({
  fastCode,
  sampleMode = false,
}: {
  fastCode: string;
  sampleMode?: boolean;
}) {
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
        setError(result.error || "Could not send the password link.");
        return;
      }
      setNotice("Password link sent to the email on file.");
    } catch {
      setError("Could not send the password link.");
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
        setError(result.error || "Could not set the temporary password.");
        return;
      }
      setPassword("");
      setNotice("Temporary password saved. Share it with the account holder out of band.");
    } catch {
      setError("Could not set the temporary password.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      className="rounded-xl border border-neutral-200 bg-white p-5"
      data-testid="admin-fast-code-password-panel"
    >
      <h2 className="m-0 text-lg font-semibold text-neutral-900">Account password</h2>
      <p className="mt-1 text-sm text-neutral-500">
        FAST Code {fastCode.toUpperCase()}. Send a set or reset link, or set a temporary password.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={loading}
          onClick={() => void sendLink()}
          className="inline-flex min-h-10 items-center justify-center rounded-md bg-[#046BD9] px-4 text-sm font-semibold text-white disabled:opacity-60 tsplits-btn tsplits-btn-blue"
          data-testid="admin-send-password-link"
        >
          Send password link
        </button>
      </div>
      <form method="post" onSubmit={setTempPassword} className="mt-4 grid gap-2 sm:max-w-sm">
        <label htmlFor="admin-temp-password" className="text-[12px] font-medium text-neutral-600">
          Temporary password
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
          className="inline-flex min-h-10 items-center justify-center rounded-md bg-neutral-900 px-4 text-sm font-semibold text-white disabled:opacity-60"
          data-testid="admin-set-temp-password"
        >
          Set temporary password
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
