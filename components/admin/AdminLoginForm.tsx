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
      setError("Enter your FAST code");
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
      setError("Could not sign in. Please try again.");
      unlock();
    }
  };

  return (
    <main className="min-h-screen bg-white flex items-center justify-center px-6">
      <div
        className="w-full rounded-2xl border border-neutral-200 bg-white px-6 py-8 shadow-sm"
        style={{ maxWidth: 384 }}
      >
        <h1 className="text-2xl font-semibold text-center mb-2">Admin Login</h1>
        <p className="text-sm text-[#6e6e73] text-center mb-8">
          Enter your authorized admin FAST code
        </p>

        {notice ? (
          <p
            role="status"
            data-testid="admin-idle-notice"
            className="mb-6 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-center text-sm text-amber-900"
          >
            {notice}
          </p>
        ) : null}

        <form method="post" onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <SecretTextField
              value={fastCode}
              onChange={(e) => {
                setFastCode(e.target.value);
                setError("");
              }}
              className={`w-full h-12 px-4 text-center font-mono tracking-[0.3em] border rounded-xl focus:outline-none focus:ring-2 focus:ring-neutral-900/20 ${
                error ? "border-red-500" : "border-neutral-200"
              }`}
              placeholder={t.secretEntry.adminPlaceholder}
              aria-label={t.secretEntry.adminLabel}
              autoCapitalize="none"
              autoFocus
              disabled={loading}
              data-testid="admin-fast-code"
            />
            {error && <p className="text-red-500 text-sm text-center font-medium">{error}</p>}
          </div>

          <button
            type="submit"
            disabled={loading}
            aria-busy={loading}
            data-testid="admin-login-continue"
            className="btn-primary w-full rounded-md disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:translate-y-0 disabled:hover:shadow-none"
          >
            {loading ? "Signing in..." : "Continue"}
          </button>
        </form>
        <p className="mt-4 text-center text-xs text-[#6e6e73]">
          Associate?{" "}
          <a href="/associate" className="underline hover:text-[#111]">
            Sign in with your login ID
          </a>
        </p>

        <div className="mt-8 text-center">
          <button
            type="button"
            onClick={() => {
              router.push("/");
              router.refresh();
            }}
            className="text-sm text-[#6e6e73] hover:text-[#111] transition-colors"
          >
            Back to Tsplits™
          </button>
        </div>
      </div>
    </main>
  );
}
