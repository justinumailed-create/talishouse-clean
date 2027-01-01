"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Locale } from "@/lib/i18n/config";
import { persistLocale, stripLocaleQuery } from "@/lib/i18n/cookie";
import { useLocale, useT } from "@/lib/i18n/client";

/**
 * Blue-navbar language control. Visible order is EN | DE, then FR and ES.
 * English and German switch the site (cookie, same mechanism as `?lang=`).
 * French and Spanish stay visibly disabled, with a Coming soon label.
 */
const SWITCH_ITEMS = [
  { code: "en", label: "EN", enabled: true },
  { code: "de", label: "DE", enabled: true },
  { code: "fr", label: "FR", enabled: false },
  { code: "es", label: "ES", enabled: false },
] as const;

export default function LanguageSwitch({
  className = "",
  size = "default",
  englishOnly = false,
}: {
  className?: string;
  /** `touch`: 44px tap targets (mobile header menu). */
  size?: "default" | "touch";
  /**
   * Standalone English bot pages: EN stays active, and DE, FR and ES
   * stay visible but disabled.
   */
  englishOnly?: boolean;
}) {
  const localeFromSite = useLocale();
  const locale = englishOnly ? "en" : localeFromSite;
  const t = useT();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function choose(next: Locale) {
    if (englishOnly || next === locale || pending) return;
    persistLocale(next, document);
    const cleaned = stripLocaleQuery(window.location.href);
    startTransition(() => {
      if (cleaned) {
        router.replace(cleaned, { scroll: false });
      }
      router.refresh();
    });
  }

  const names: Record<(typeof SWITCH_ITEMS)[number]["code"], string> = {
    en: t.langSwitch.enName,
    fr: "Français",
    es: "Español",
    de: t.langSwitch.deName,
  };

  return (
    <div
      role="group"
      aria-label={t.langSwitch.groupLabel}
      data-testid="language-switch"
      data-pitch-free=""
      className={`inline-flex shrink-0 items-center rounded-md text-[12px] font-semibold leading-none sm:text-[13px] ${
        pending ? "opacity-70" : ""
      } ${className}`}
    >
      {SWITCH_ITEMS.map((item, index) => {
        const enabled = item.enabled && !(englishOnly && item.code !== "en");
        const active = enabled && item.code === locale;
        const touch = size === "touch";
        return (
          <span key={item.code} className="inline-flex items-center">
            {index > 0 ? (
              <span aria-hidden className="px-0.5 text-white/55">
                |
              </span>
            ) : null}
            {enabled ? (
              <button
                type="button"
                lang={item.code}
                onClick={() => choose(item.code)}
                aria-pressed={active}
                aria-label={names[item.code]}
                title={names[item.code]}
                className={`rounded transition ${
                  touch
                    ? "inline-flex min-h-11 min-w-11 items-center justify-center px-3 text-[14px]"
                    : "px-1.5 py-1"
                } ${
                  active
                    ? "bg-white text-[#046BD9]"
                    : touch
                      ? "text-white hover:bg-white/15"
                      : "text-white/90 hover:bg-white/15 hover:text-white"
                }`}
              >
                {item.label}
              </button>
            ) : (
              <span
                lang={item.code}
                aria-disabled="true"
                title={t.langSwitch.comingSoon}
                aria-label={`${names[item.code]} — ${t.langSwitch.comingSoon}`}
                data-testid={`language-blind-${item.code}`}
                className={`group relative cursor-not-allowed select-none text-white/40 ${
                  touch
                    ? "inline-flex min-h-11 min-w-11 items-center justify-center px-3 text-[14px]"
                    : "px-1.5 py-1"
                }`}
              >
                {item.label}
                <span
                  role="tooltip"
                  className="pointer-events-none absolute top-full left-1/2 z-50 mt-1 hidden -translate-x-1/2 whitespace-nowrap rounded bg-neutral-950 px-2 py-1 text-[11px] font-medium normal-case text-white shadow-lg group-hover:block group-focus-within:block"
                >
                  {t.langSwitch.comingSoon}
                </span>
              </span>
            )}
          </span>
        );
      })}
    </div>
  );
}
