"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { loginAdminWithFastCodeAction } from "@/app/admin/actions";
import SecretTextField from "@/components/talispros/SecretTextField";
import { normalizeFastCode, setAdminSession } from "@/lib/fast-code";
import { useT } from "@/lib/i18n/client";
import { safeAdminLoginNextPath } from "@/lib/talisbooks/teb-admin-gate";

export default function AdminLoginForm({
  notice = null,
  nextPath = null,
}: {
  notice?: string | null;
  nextPath?: string | null;
}) {
  const t = useT();
  const copy = t.adminLogin;
  const [fastCode, setFastCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const submittingRef = useRef(false);
  const router = useRouter();

  const unlock = () => {
    submittingRef.current = false;
    setLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current) return;

    setError("");

    const normalizedCode = normalizeFastCode(fastCode);
    if (!normalizedCode) {
      setError(copy.emptyError);
      return;
    }

    submittingRef.current = true;
    setLoading(true);

    try {
      const result = await loginAdminWithFastCodeAction(fastCode.trim());
      if (!result.ok) {
        setError(result.error);
        unlock();
        return;
      }

      setAdminSession(result.fastCode);
      // Stay locked until this page unmounts after the destination opens.
      router.replace(safeAdminLoginNextPath(nextPath) || "/admin/dashboard");
      router.refresh();
    } catch {
      setError(copy.failedError);
      unlock();
    }
  };

  return (
    <div
      className="talis-discuss-surface text-[#1d1d1f] antialiased"
      style={{ minHeight: "calc(100dvh - 68px)" }}
      data-testid="admin-login-page"
    >
      <div className="px-6 pb-24 pt-12 sm:px-10 sm:pt-16 lg:px-14 lg:pb-28 lg:pt-20">
        <div
          className="mx-auto w-full max-w-[560px]"
          style={{ maxWidth: 560 }}
          data-testid="admin-login-content"
        >
          <p className="m-0 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#046BD9]">
            {copy.kicker}
          </p>
          <h1 className="m-0 mt-2 text-[28px] font-semibold text-neutral-950">{copy.title}</h1>
          <p className="mt-3 mb-6 text-[15px] leading-relaxed text-neutral-600">{copy.intro}</p>

          <div className="rounded-2xl bg-white p-5 shadow-[0_4px_18px_rgba(0,0,0,0.08)] ring-1 ring-black/5 sm:p-6">
            {notice ? (
              <p
                role="status"
                data-testid="admin-idle-notice"
                className="mb-6 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-center text-sm text-amber-900"
              >
                {notice}
              </p>
            ) : null}

            <form method="post" onSubmit={handleSubmit} className="grid gap-3">
              <div>
                <label
                  htmlFor="admin-fast-code"
                  className="mb-1 block text-[12px] font-medium text-neutral-600"
                >
                  {t.secretEntry.adminLabel}
                </label>
                <SecretTextField
                  id="admin-fast-code"
                  value={fastCode}
                  onChange={(e) => {
                    setFastCode(e.target.value);
                    setError("");
                  }}
                  className={`h-12 w-full rounded-lg border bg-white px-4 text-center font-mono tracking-[0.3em] text-neutral-900 outline-none focus:border-[#046BD9] ${
                    error ? "border-red-500" : "border-neutral-300"
                  }`}
                  placeholder={t.secretEntry.adminPlaceholder}
                  aria-label={t.secretEntry.adminLabel}
                  autoCapitalize="none"
                  autoFocus
                  disabled={loading}
                  data-testid="admin-fast-code"
                />
                {error ? (
                  <p role="alert" className="mt-2 text-[13px] text-red-700">
                    {error}
                  </p>
                ) : null}
              </div>

              <button
                type="submit"
                disabled={loading}
                aria-busy={loading}
                data-testid="admin-login-continue"
                className="inline-flex min-h-10 w-full items-center justify-center rounded-md bg-[#046BD9] px-5 text-[14px] font-semibold text-white disabled:opacity-60 tsplits-btn tsplits-btn-blue"
              >
                {loading ? copy.signingIn : copy.continue}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
