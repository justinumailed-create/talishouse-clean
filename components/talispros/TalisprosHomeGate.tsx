"use client";

import Image from "next/image";
import Link from "next/link";
import HomeAgentPair from "@/components/talispros/HomeAgentPair";
import TalisprosLegalCopy from "@/components/talispros/TalisprosLegalCopy";
import { ACCOUNT_LOGIN_PATH } from "@/lib/fast-code-account-auth/constants";
import { TALISPROS_HOME_SYSTEM_DEMO_HREF } from "@/lib/talispros/start-content";
import { useT } from "@/lib/i18n/client";

/**
 * Homepage gate left column: Tsplits™ logo + account login + Claim Market.
 * Dashboard access uses FAST Code plus password.
 */
export default function TalisprosHomeGate() {
  const t = useT();

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-white px-5 pb-8 pt-5 sm:px-10 sm:pb-10 sm:pt-6 lg:px-12 lg:pb-3.5 lg:pt-12">
      <div className="mx-auto flex w-full max-w-[26rem] flex-1 flex-col justify-center lg:justify-between">
        <div className="lg:flex lg:flex-1 lg:flex-col lg:justify-center">
        <div className="mb-6 flex items-center gap-3 text-left lg:mb-10 lg:block lg:text-center">
          <Image
            src="/logo.png"
            alt="Tsplits™"
            width={72}
            height={72}
            className="h-12 w-12 flex-none object-contain lg:mx-auto lg:mb-4 lg:h-16 lg:w-16"
            priority
          />
          <div>
          <h1 className="text-[24px] leading-[1.1] tracking-[0.14em] text-neutral-900 lg:text-[34px]">
            Tsplits™
          </h1>
          <p className="mt-1 text-[11px] font-medium tracking-[0.14em] text-neutral-500 lg:mt-2 lg:text-[15px]">
            {t.home.motto}
          </p>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <Link
            href={ACCOUNT_LOGIN_PATH}
            className="w-full border-2 border-[var(--talis-nav-blue)] bg-white px-4 py-3.5 text-center text-[15px] font-medium tracking-wide text-[var(--talis-nav-blue)] transition hover:bg-[var(--talis-nav-blue)] hover:text-white active:scale-[0.99] sm:text-base"
            data-testid="home-open-account"
          >
            {t.home.openAccount}
          </Link>

          <Link
            href={TALISPROS_HOME_SYSTEM_DEMO_HREF}
            className="w-full border-2 border-neutral-300 bg-white px-4 py-3.5 text-center text-[15px] font-medium tracking-wide text-neutral-900 transition hover:border-neutral-900 hover:bg-neutral-50 active:scale-[0.99] sm:text-base"
          >
            {t.home.systemDemo}
          </Link>
        </div>

        <TalisprosLegalCopy
          className="mt-6 text-center sm:mt-6"
          primaryClassName="text-xs font-medium leading-snug text-neutral-600 sm:text-sm"
          secondaryClassName="mt-1.5 text-xs font-medium text-neutral-500"
        />
        </div>
        <HomeAgentPair />
      </div>
    </div>
  );
}
