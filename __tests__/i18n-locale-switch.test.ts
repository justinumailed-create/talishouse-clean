import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE,
  LOCALE_HEADER,
  normalizeLocale,
  readLocaleQuery,
} from "../lib/i18n/config";
import { buildLocaleCookie, persistLocale, stripLocaleQuery } from "../lib/i18n/cookie";
import { localeAlternates, localizedUrl } from "../lib/i18n/metadata";
import { createTalisUMetadata } from "../lib/talisu/seo";
import { createMetadata } from "../lib/seo";
import { config as middlewareConfig, middleware } from "../middleware";
import { NextRequest } from "next/server";
import { de } from "../lib/i18n/dictionaries/de";
import { en } from "../lib/i18n/dictionaries/en";

describe("EN | DE switch", () => {
  it("defaults to English", () => {
    expect(DEFAULT_LOCALE).toBe("en");
    expect(normalizeLocale(undefined)).toBe("en");
    expect(normalizeLocale("fr")).toBe("en");
    expect(normalizeLocale("DE")).toBe("de");
    expect(normalizeLocale("de-DE")).toBe("de");
  });

  it("persists the choice in a 1-year cookie and sets <html lang>", () => {
    const doc = {
      cookie: "",
      documentElement: { lang: "en" },
      location: { protocol: "https:" },
    };
    persistLocale("de", doc);
    expect(doc.cookie).toBe(
      `${LOCALE_COOKIE}=de; path=/; max-age=31536000; samesite=lax; secure`,
    );
    expect(doc.documentElement.lang).toBe("de");

    persistLocale("en", { ...doc, location: { protocol: "http:" } });
    expect(buildLocaleCookie("en")).toBe(
      `${LOCALE_COOKIE}=en; path=/; max-age=31536000; samesite=lax`,
    );
  });

  it("drops a ?lang= override after switching (keeps other params + hash)", () => {
    expect(stripLocaleQuery("https://x.test/talisu?lang=de#faq")).toBe("/talisu#faq");
    expect(stripLocaleQuery("https://x.test/talisu/engage?product=P07&lang=en")).toBe(
      "/talisu/engage?product=P07",
    );
    expect(stripLocaleQuery("https://x.test/talisu")).toBeNull();
  });

  it("renders the switch in the blue navbar after Markets", () => {
    const header = readFileSync(resolve("components/talisu/TalisUMktsHeader.tsx"), "utf8");
    const markets = header.indexOf("<MarketsNavDropdown");
    const sw = header.indexOf("<LanguageSwitch");
    expect(markets).toBeGreaterThan(-1);
    expect(sw).toBeGreaterThan(markets);
    const switchSrc = readFileSync(resolve("components/i18n/LanguageSwitch.tsx"), "utf8");
    expect(switchSrc).toContain("persistLocale(next, document)");
    expect(switchSrc).toContain("router.refresh()");
    expect(switchSrc).toContain("aria-pressed");
    expect(switchSrc).toContain("t.langSwitch.comingSoon");
    expect(switchSrc).toContain('aria-disabled="true"');
    expect(switchSrc).toContain('role="tooltip"');
  });

  it("switches EN and DE, and labels only FR and ES as coming soon", () => {
    const switchSrc = readFileSync(resolve("components/i18n/LanguageSwitch.tsx"), "utf8");
    expect(switchSrc).toContain('{ code: "de", label: "DE", enabled: true }');
    expect(switchSrc).toContain('{ code: "fr", label: "FR", enabled: false }');
    expect(switchSrc).toContain('{ code: "es", label: "ES", enabled: false }');
    expect(switchSrc.indexOf('code: "de"')).toBeLessThan(switchSrc.indexOf('code: "fr"'));
    expect(switchSrc).toContain("choose(item.code)");
    expect(switchSrc).not.toContain('choose("en")');
    expect(switchSrc).toContain("englishOnly");
    expect(switchSrc).toContain('!(englishOnly && item.code !== "en")');
    expect(en.langSwitch.comingSoon).toBe("Coming soon");
    expect(de.langSwitch.comingSoon).toBe("Demnächst");
    expect(de.langSwitch.deName).toBe("Deutsch");
  });

  it("sets <html lang> from the server locale in the root layout", () => {
    const layout = readFileSync(resolve("app/layout.tsx"), "utf8");
    expect(layout).toContain("<html lang={LOCALE_HTML_LANG[locale]}>");
    expect(layout).toContain("<LocaleProvider locale={locale}>");
  });
});

describe("?lang= alternates", () => {
  it("reads only supported values", () => {
    expect(readLocaleQuery(new URLSearchParams("lang=de"))).toBe("de");
    expect(readLocaleQuery(new URLSearchParams("lang=xx"))).toBeNull();
    expect(readLocaleQuery(new URLSearchParams(""))).toBeNull();
  });

  it("builds canonical + hreflang (en, de, x-default)", () => {
    expect(localizedUrl("https://www.talispros.com/talisu", "de")).toBe(
      "https://www.talispros.com/talisu?lang=de",
    );
    expect(localeAlternates("https://www.talispros.com/talisu", "de")).toEqual({
      canonical: "https://www.talispros.com/talisu?lang=de",
      languages: {
        en: "https://www.talispros.com/talisu",
        de: "https://www.talispros.com/talisu?lang=de",
        "x-default": "https://www.talispros.com/talisu",
      },
    });
    const meta = createTalisUMetadata({ title: "t", description: "d", path: "/talisu", locale: "de" });
    expect(meta.alternates?.canonical).toBe("https://www.tsplits.com/talisu?lang=de");
    expect((meta.openGraph as { locale?: string }).locale).toBe("de_DE");
    // Untranslated pages keep their plain English canonical.
    const plain = createMetadata({ title: "t", description: "d", path: "/x" });
    expect(plain.alternates).toEqual({ canonical: "https://www.tsplits.com/x" });
  });

  it("middleware forwards ?lang= as a header and persists the cookie", async () => {
    const res = await middleware(new NextRequest("https://www.talispros.com/talisu?lang=de"));
    expect(res.headers.get(`x-middleware-request-${LOCALE_HEADER}`)).toBe("de");
    expect(res.cookies.get(LOCALE_COOKIE)?.value).toBe("de");
    const matcher = JSON.stringify(middlewareConfig.matcher);
    expect(matcher).toContain('"key":"lang"');
    expect(matcher).toContain("/business-office/:path*");
    expect(matcher).toContain("/aisha");
    expect(matcher).toContain("/webster/:path*");
    expect(matcher).toContain("/thorsten");
  });

  it("keeps standalone bot pages in English without rewriting the language cookie", async () => {
    const res = await middleware(
      new NextRequest("https://www.tsplits.com/aisha?lang=de", {
        headers: { cookie: `${LOCALE_COOKIE}=de` },
      }),
    );
    expect(res.headers.get(`x-middleware-request-${LOCALE_HEADER}`)).toBe("en");
    expect(res.cookies.get(LOCALE_COOKIE)?.value).toBeUndefined();
    const project = await middleware(new NextRequest("https://www.tsplits.com/webster/project"));
    expect(project.headers.get(`x-middleware-request-${LOCALE_HEADER}`)).toBe("en");
  });

  it("middleware still guards /business-office without auth", async () => {
    const res = await middleware(new NextRequest("https://www.talispros.com/business-office"));
    expect(res.status).toBe(307);
    const open = await middleware(new NextRequest("https://www.talispros.com/business-office/apply"));
    expect(open.status).toBe(200);
  });
});
