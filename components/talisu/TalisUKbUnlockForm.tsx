"use client";

import { useId, useState, useTransition, type FormEvent } from "react";
import { notifyTalisUKbUnlocked, writeTalisUKbUnlocked } from "@/lib/talisu/kb-gate";
import { unlockTalisUKbAction } from "@/app/talisu/kb/access-actions";
import { useT } from "@/lib/i18n/client";
import SecretTextField from "@/components/talispros/SecretTextField";

export type TalisUKbUnlockFormProps = {
  /** Called after the FAST Code is accepted and session unlock is stored. */
  onSuccess: () => void;
  /**
   * PayPal-style light floating card (navbar drop-pop + inline gate).
   * Dark navbar chrome was retired — unlock always uses the light card.
   */
  variant?: "navbar" | "inline";
  className?: string;
};

/**
 * Knowledge Base FAST Code form (Unlock).
 * Light floating card — same look in the TalisU navbar popover and on-page gate.
 */
export default function TalisUKbUnlockForm({
  onSuccess,
  variant = "navbar",
  className = "",
}: TalisUKbUnlockFormProps) {
  const t = useT();
  const k = t.kbUnlock;
  const titleId = useId();
  const fieldId = useId();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const value = password;
    startTransition(async () => {
      // Server-only check: admin or paid-up account FAST Code (no shared password).
      const result = await unlockTalisUKbAction(value).catch(() => ({ ok: false }));
      if (!result.ok) {
        setError(k.error);
        return;
      }
      writeTalisUKbUnlocked();
      notifyTalisUKbUnlocked();
      onSuccess();
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={`space-y-4 ${className}`}
      aria-labelledby={titleId}
      data-variant={variant}
    >
      <div>
        <p
          id={titleId}
          className="text-[15px] font-semibold tracking-tight text-neutral-900"
        >
          {k.title}
        </p>
        <p className="mt-1 text-[13px] leading-snug text-neutral-500">
          {k.prompt}
        </p>
      </div>
      <div>
        <label htmlFor={fieldId} className="sr-only">
          {k.passwordLabel}
        </label>
        <SecretTextField
          id={fieldId}
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            setError("");
          }}
          className="h-11 w-full rounded-lg border border-neutral-300 bg-white px-3.5 text-[14px] text-neutral-900 shadow-sm placeholder:text-neutral-400 focus:border-[#0070ba] focus:outline-none focus:ring-2 focus:ring-[#0070ba]/25"
          placeholder={k.placeholder}
          aria-label={k.passwordLabel}
          autoCapitalize="characters"
          autoFocus
          required
          data-testid="kb-fast-code"
        />
      </div>
      {error ? (
        <p className="text-[13px] text-red-600" role="alert">
          {error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-11 w-full items-center justify-center rounded-md bg-[#0070ba] text-[15px] font-semibold text-white shadow-sm transition hover:bg-[#005ea6] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0070ba]/40 focus-visible:ring-offset-2 tsplits-btn tsplits-btn-blue-deep"
      >
        {pending ? k.checking : k.submit}
      </button>
    </form>
  );
}
