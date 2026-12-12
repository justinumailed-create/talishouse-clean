"use client";

import Link from "next/link";
import { useEffect } from "react";

export type RegisterAccountLevelsPanelLabels = {
  title: string;
  intro: string;
  close: string;
  terms: string;
  note: string;
  levels: ReadonlyArray<{ id: string; title: string; items: ReadonlyArray<string> }>;
};

/**
 * Side panel on /register (Ralf, Dec 8), like "About these structures" on
 * Project Vision. It only explains the account levels, with summaries from
 * the Terms of Service; the level is chosen in the form.
 */
export default function RegisterAccountLevelsDrawer({
  open,
  onClose,
  labels,
}: {
  open: boolean;
  onClose: () => void;
  labels: RegisterAccountLevelsPanelLabels;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <div
      className={`fixed inset-0 z-[70] ${open ? "" : "pointer-events-none"}`}
      aria-hidden={open ? undefined : true}
      data-testid="register-levels-drawer"
      data-open={open ? "1" : "0"}
    >
      <button
        type="button"
        tabIndex={open ? 0 : -1}
        aria-label={labels.close}
        className={`absolute inset-0 bg-neutral-950/35 transition-opacity ${open ? "opacity-100" : "opacity-0"}`}
        onClick={onClose}
      />
      <aside
        role="region"
        aria-label={labels.title}
        className={`absolute inset-y-0 right-0 flex w-[min(100%,26rem)] flex-col bg-[#fafaf7] text-neutral-950 shadow-2xl transition-transform duration-200 ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-start justify-between gap-3 border-b border-neutral-200 px-5 py-4">
          <div>
            <h2 className="m-0 text-[18px] font-semibold text-neutral-950">{labels.title}</h2>
            <p className="m-0 mt-1 text-[13px] text-neutral-600">{labels.intro}</p>
          </div>
          <button
            type="button"
            tabIndex={open ? 0 : -1}
            onClick={onClose}
            data-testid="register-levels-close"
            className="rounded-md px-2 py-1 text-[14px] font-medium text-neutral-600 hover:bg-neutral-100"
          >
            {labels.close}
          </button>
        </div>
        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
          {labels.levels.map((level) => (
            <section key={level.id} data-testid={`register-levels-${level.id}`}>
              <h3 className="text-[16px] font-semibold text-neutral-950">{level.title}</h3>
              <ul className="m-0 mt-2 list-disc space-y-1.5 pl-5 text-[15px] leading-relaxed text-neutral-800">
                {level.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
          ))}
          <p className="text-[13px] leading-relaxed text-neutral-600">{labels.note}</p>
          <Link
            href="/terms"
            tabIndex={open ? 0 : -1}
            data-testid="register-levels-terms"
            className="inline-block text-[14px] font-semibold text-[#046BD9] underline-offset-2 hover:underline"
          >
            {labels.terms}
          </Link>
        </div>
      </aside>
    </div>
  );
}
