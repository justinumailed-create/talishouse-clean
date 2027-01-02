"use client";

import { FormEvent, Suspense, useEffect, useRef, useState } from "react";
import { loginAccountAction } from "@/app/account/actions";
import TalisUMktsHeader from "@/components/talisu/TalisUMktsHeader";
import TalisprosSamCartReturnBanner from "@/components/talispros/TalisprosSamCartReturnBanner";
import { getFastCode, setFastCode } from "@/lib/fast-code";
import { ACCOUNT_FORGOT_PATH } from "@/lib/fast-code-account-auth/constants";
import { useT } from "@/lib/i18n/client";
import Link from "next/link";
import AccountSignOutButton from "@/components/account/AccountSignOutButton";

/**
 * Public /app entry: FAST Code plus password. Later visits prefill the
 * remembered FAST Code. After a SamCart success return, the same page
 * accepts orderid / email query params. Dashboard access needs the password.
 */
export default function ClientAppEntry({
  signedIn = false,
  fastCode = null,
  sampleData = false,
}: {
  signedIn?: boolean;
  fastCode?: string | null;
  sampleData?: boolean;
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-white">
      <TalisUMktsHeader />
      <Suspense fallback={null}>
        <TalisprosSamCartReturnBanner />
      </Suspense>
      {sampleData ? (
        <p className="bg-amber-50 px-4 py-2 text-center text-sm text-amber-900">
          Sample data for local screenshots. FAST Code RM22.
        </p>
      ) : null}
      {signedIn && fastCode ? <ClientAppDashboard fastCode={fastCode} /> : <ClientAppForm />}
    </div>
  );
}

function ClientAppDashboard({ fastCode }: { fastCode: string }) {
  const app = useT().appPage;
  const code = fastCode.trim().toLowerCase();
  return (
    <main
      className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-6 py-12"
      data-testid="app-dashboard"
    >
      <div className="mb-6 flex items-center justify-between gap-3">
        <h1 className="m-0 text-[28px] font-semibold tracking-tight text-neutral-950">
          {app.dashboardTitle}
        </h1>
        <AccountSignOutButton variant="light" />
      </div>
      <p className="mt-0 text-[15px] leading-relaxed text-neutral-700">
        {app.dashboardIntro.replace("{code}", code.toUpperCase())}
      </p>
      <div className="mt-8 flex flex-col gap-3">
        <Link
          href={`/home/${encodeURIComponent(code)}`}
          className="inline-flex h-12 items-center justify-center rounded-md bg-[#046BD9] text-[16px] font-semibold text-white tsplits-btn tsplits-btn-blue"
        >
          {app.openHome}
        </Link>
        <Link
          href={`/map/${encodeURIComponent(code)}`}
          className="inline-flex h-12 items-center justify-center rounded-md border border-neutral-300 bg-white text-[16px] font-semibold text-neutral-900"
        >
          {app.openMapsite}
        </Link>
      </div>
    </main>
  );
}

function ClientAppForm() {
  const t = useT();
  const copy = t.accountAuth;
  const app = t.appPage;
  const inputRef = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState("");
  const [password, setPassword] = useState("");
  const [remembered, setRemembered] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const stored = getFastCode()?.trim() || "";
    if (!stored) return;
    const id = window.requestAnimationFrame(() => {
      setRemembered(stored);
      setValue(stored);
    });
    return () => window.cancelAnimationFrame(id);
  }, []);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) {
      setError(app.errEmpty);
      inputRef.current?.focus();
      return;
    }
    setLoading(true);
    setError("");
    try {
      const result = await loginAccountAction({
        fastCode: trimmed,
        password,
      });
      if (!result.ok || !result.href) {
        setError(result.error || app.errOpen);
        inputRef.current?.focus();
        setLoading(false);
        return;
      }
      setFastCode(trimmed);
      window.location.assign(result.href);
    } catch {
      setError(app.errOpen);
      inputRef.current?.focus();
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-6 py-12">
      <h1 className="m-0 text-[28px] font-semibold tracking-tight text-neutral-950">
        {copy.loginTitle}
      </h1>
      <p className="mt-3 text-[15px] leading-relaxed text-neutral-700">{copy.loginIntro}</p>

      <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-3" aria-label={copy.loginTitle}>
        <label htmlFor="app-fast-code" className="text-[13px] font-semibold text-neutral-800">
          {copy.fastCodeLabel}
        </label>
        <input
          id="app-fast-code"
          ref={inputRef}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          autoCapitalize="characters"
          autoCorrect="off"
          autoComplete="username"
          spellCheck={false}
          placeholder={copy.fastCodePlaceholder}
          className="h-12 rounded-md border border-neutral-300 px-3 text-[16px] text-neutral-950 outline-none ring-[#046BD9] focus:border-[#046BD9] focus:ring-2"
        />
        <label htmlFor="app-password" className="text-[13px] font-semibold text-neutral-800">
          {copy.passwordLabel}
        </label>
        <input
          id="app-password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="current-password"
          className="h-12 rounded-md border border-neutral-300 px-3 text-[16px] text-neutral-950 outline-none ring-[#046BD9] focus:border-[#046BD9] focus:ring-2"
        />
        {error ? (
          <p className="m-0 text-[13px] text-red-700" role="alert">
            {error}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={loading}
          className="mt-1 flex h-12 items-center justify-center rounded-md bg-[#046BD9] text-[16px] font-semibold text-white shadow-[0_6px_14px_rgba(4,107,217,0.3)] transition hover:bg-[#0558b3] disabled:opacity-70 tsplits-btn tsplits-btn-blue"
        >
          {loading ? copy.signingIn : remembered && value.trim().toUpperCase() === remembered.toUpperCase() ? app.rememberedCta : copy.signIn}
        </button>
        <Link href={ACCOUNT_FORGOT_PATH} className="text-center text-[13px] text-[#046BD9]">
          {copy.forgot}
        </Link>
      </form>
    </main>
  );
}
