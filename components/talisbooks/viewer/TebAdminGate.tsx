"use client";

import { useEffect, useId, useRef } from "react";
import { useT } from "@/lib/i18n/client";

export default function TebAdminGate({
  bookTitle,
  coverImageUrl,
  loginHref,
}: {
  bookTitle: string;
  coverImageUrl?: string | null;
  loginHref: string;
}) {
  const t = useT().tebAdminGate;
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.focus();

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
      }
    }
    window.addEventListener("keydown", onKey, true);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey, true);
    };
  }, []);

  return (
    <div className="relative min-h-dvh bg-neutral-900" data-testid="teb-admin-gate">
      <div className="fixed inset-0 z-[90] overflow-hidden" aria-hidden="true">
        {coverImageUrl ? (
          // Public front cover only. Interior pages are never passed here.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={coverImageUrl}
            alt=""
            className="h-full w-full object-cover object-center"
          />
        ) : (
          <div className="h-full w-full bg-neutral-900" />
        )}
      </div>

      <div
        className="fixed inset-0 z-[100] flex items-end justify-center bg-black/55 md:items-center md:p-6"
        data-testid="teb-admin-overlay"
      >
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          tabIndex={-1}
          data-testid="teb-admin-dialog"
          className="flex max-h-[85dvh] w-full translate-y-0 flex-col overflow-hidden rounded-t-md bg-white shadow-2xl outline-none md:max-h-[min(90dvh,52rem)] md:rounded-md"
          style={{ maxWidth: "48rem" }}
        >
          <div className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-md bg-neutral-300 md:hidden" />
          <header className="shrink-0 border-b border-neutral-200 px-4 py-3 md:px-6 md:py-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
              {t.kicker}
            </p>
            <h1
              id={titleId}
              className="mt-1 text-xl font-semibold text-neutral-900 md:text-2xl"
            >
              {bookTitle}
            </h1>
            <p className="mt-1 text-sm text-neutral-600">{t.intro}</p>
          </header>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 md:px-6">
            <p className="text-sm leading-6 text-neutral-800">{t.body}</p>
          </div>

          <footer className="shrink-0 border-t border-neutral-200 bg-white px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:px-6">
            <a
              href={loginHref}
              data-testid="teb-admin-signin"
              className="inline-flex w-full items-center justify-center rounded-md bg-[#046bd9] px-4 py-2 text-sm font-semibold text-white hover:bg-[#035bb8] md:w-auto"
            >
              {t.submit}
            </a>
          </footer>
        </div>
      </div>
    </div>
  );
}
