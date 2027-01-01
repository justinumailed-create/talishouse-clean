"use client";

import Link from "next/link";
import { ACCOUNT_LOGIN_PATH } from "@/lib/fast-code-account-auth/constants";
import { useT } from "@/lib/i18n/client";

export default function MapSiteEditGate({ fastCode }: { fastCode: string }) {
  const copy = useT().accountAuth;
  const href = `${ACCOUNT_LOGIN_PATH}?code=${encodeURIComponent(fastCode)}&next=${encodeURIComponent(`/map/${fastCode.trim().toLowerCase()}`)}`;

  return (
    <div className="min-h-[60vh] flex items-center justify-center px-5 py-16">
      <div className="w-full max-w-sm">
        <h1 className="text-2xl font-semibold text-neutral-900 text-center mb-2">
          {copy.editTitle}
        </h1>
        <p className="text-sm text-neutral-500 text-center mb-8">
          {copy.editIntro.replace("{code}", fastCode.toUpperCase())}
        </p>
        <Link
          href={href}
          className="inline-flex h-11 w-full items-center justify-center rounded-md bg-[#046BD9] text-sm font-semibold text-white tsplits-btn tsplits-btn-blue"
          data-testid="mapsite-edit-login"
        >
          {copy.signIn}
        </Link>
      </div>
    </div>
  );
}
