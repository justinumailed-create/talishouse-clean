"use client";

import { useTransition } from "react";
import { logoutAccountAction } from "@/app/account/actions";
import { useT } from "@/lib/i18n/client";

export default function AccountSignOutButton({
  variant = "nav",
}: {
  variant?: "nav" | "light";
}) {
  const copy = useT().accountAuth;
  const [pending, start] = useTransition();
  const className =
    variant === "nav"
      ? "inline-flex min-h-9 items-center rounded-md px-3 py-1.5 text-[13px] font-medium text-white no-underline transition hover:bg-white/15 sm:text-[15px]"
      : "inline-flex min-h-10 items-center justify-center rounded-md bg-[#046BD9] px-4 text-sm font-semibold text-white disabled:opacity-60 tsplits-btn tsplits-btn-blue";

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => start(() => logoutAccountAction())}
      className={className}
      data-testid="account-sign-out"
    >
      {pending ? copy.signingOut : copy.signOut}
    </button>
  );
}
