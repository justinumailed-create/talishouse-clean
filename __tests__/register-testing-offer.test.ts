import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const env = vi.hoisted(() => ({
  locale: "en" as "en" | "de",
  entry: true,
}));

vi.mock("@/lib/talisu/register-entry", () => ({
  hasRegisterEntry: async () => env.entry,
  hasCheckoutAccess: async () => env.entry,
}));
vi.mock("@/lib/i18n/server", () => ({ getLocale: async () => env.locale }));
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => ({ push: () => undefined, refresh: () => undefined }),
  redirect: (url: string) => {
    throw new Error(`NEXT_REDIRECT;${url}`);
  },
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }));
vi.mock("server-only", () => ({}));

import RegisterProductCheckout from "../components/talisu/RegisterProductCheckout";
import RegisterTestingOfferFreePage from "../app/register/root/free/page";
import { completeRegisterTestingOfferAction } from "../app/register/root/free/actions";
import { en } from "../lib/i18n/dictionaries/en";
import { de } from "../lib/i18n/dictionaries/de";
import {
  REGISTER_TESTING_OFFER_ENDS_AT,
  isRegisterTestingOfferActive,
  registerTestingOfferWindow,
} from "../lib/talisu/register-testing-offer";

const OFFER_ENDS_AT_MS = Date.parse("2026-12-31T23:59:59+05:30");
const BEFORE_OFFER_END_MS = Date.parse("2026-12-31T23:59:58+05:30");
const AFTER_OFFER_END_MS = Date.parse("2026-12-31T23:59:59+05:30") + 1;

describe("Register Root testing offer", () => {
  const originalBuild = process.env.TSPLITS_BUILD_AT;
  const originalDeploy = process.env.TSPLITS_DEPLOY_ENV;
  const originalOverride = process.env.REGISTER_TESTING_OFFER_ENDS_AT;

  beforeEach(() => {
    env.locale = "en";
    env.entry = true;
    process.env.TSPLITS_BUILD_AT = String(Date.now());
    process.env.TSPLITS_DEPLOY_ENV = "preview";
    delete process.env.REGISTER_TESTING_OFFER_ENDS_AT;
    vi.useFakeTimers();
    vi.setSystemTime(BEFORE_OFFER_END_MS);
  });

  afterEach(() => {
    vi.useRealTimers();
    process.env.TSPLITS_BUILD_AT = originalBuild;
    process.env.TSPLITS_DEPLOY_ENV = originalDeploy;
    if (originalOverride === undefined) delete process.env.REGISTER_TESTING_OFFER_ENDS_AT;
    else process.env.REGISTER_TESTING_OFFER_ENDS_AT = originalOverride;
  });

  it("pins the offer end to 31 December 2026, 23:59:59 IST", () => {
    expect(REGISTER_TESTING_OFFER_ENDS_AT).toBe("2026-12-31T23:59:59+05:30");
    expect(OFFER_ENDS_AT_MS).toBe(Date.parse("2026-12-31T18:29:59.000Z"));
    const window = registerTestingOfferWindow();
    expect(window.endsAt).toBe(OFFER_ENDS_AT_MS);
    expect(window.source).toBe("override");
    const source = readFileSync(resolve("lib/talisu/register-testing-offer.ts"), "utf8");
    expect(source).toContain('REGISTER_TESTING_OFFER_ENDS_AT = "2026-12-31T23:59:59+05:30"');
  });

  it("keeps the offer open before the fixed end time", () => {
    vi.setSystemTime(BEFORE_OFFER_END_MS);
    expect(isRegisterTestingOfferActive()).toBe(true);
    expect(registerTestingOfferWindow().endsAt).toBe(OFFER_ENDS_AT_MS);
    expect(registerTestingOfferWindow().active).toBe(true);
  });

  it("closes the offer after the fixed end time", async () => {
    vi.setSystemTime(AFTER_OFFER_END_MS);
    expect(isRegisterTestingOfferActive()).toBe(false);
    expect(registerTestingOfferWindow().active).toBe(false);
    const html = renderToStaticMarkup(
      (await RegisterProductCheckout({ product: "root" })) as ReactElement,
    );
    expect(html).not.toContain('data-testid="register-testing-offer"');
    expect(html).toContain('product="accounts"');
  });

  it("does not extend the offer when a new build time is set", () => {
    vi.setSystemTime(AFTER_OFFER_END_MS);
    process.env.TSPLITS_BUILD_AT = String(AFTER_OFFER_END_MS);
    process.env.TSPLITS_DEPLOY_ENV = "production";
    expect(registerTestingOfferWindow().endsAt).toBe(OFFER_ENDS_AT_MS);
    expect(isRegisterTestingOfferActive()).toBe(false);

    vi.setSystemTime(BEFORE_OFFER_END_MS);
    process.env.TSPLITS_BUILD_AT = String(BEFORE_OFFER_END_MS + 60_000);
    expect(registerTestingOfferWindow().endsAt).toBe(OFFER_ENDS_AT_MS);
    expect(isRegisterTestingOfferActive()).toBe(true);
  });

  it("shows the testing offer and countdown above the SamCart checkout on /register/root", async () => {
    const html = renderToStaticMarkup(
      (await RegisterProductCheckout({ product: "root" })) as ReactElement,
    );
    expect(html).toContain('data-testid="register-testing-offer"');
    expect(html).toContain("Testing offer");
    expect(html).toContain('data-testid="register-testing-offer-countdown"');
    expect(html).toContain('data-testid="register-testing-offer-root"');
    expect(html).toContain('data-testid="register-testing-offer-derivative"');
    expect(html).toContain('data-testid="register-testing-offer-fsbo"');
    expect(html).toContain('data-testid="register-testing-offer-adpro"');
    expect(html.indexOf("register-testing-offer")).toBeLessThan(html.indexOf("register-checkout-grid"));
    expect(html.indexOf("register-testing-offer")).toBeLessThan(html.indexOf("samcart-web-checkout"));
    expect(html).toContain('product="accounts"');
    expect(html).not.toMatch(/\u2014/);
    expect(html).not.toMatch(/TODO|placeholder|scraped/i);
  });

  it("does not put the testing offer on the PIN checkout", async () => {
    const html = renderToStaticMarkup(
      (await RegisterProductCheckout({ product: "pin" })) as ReactElement,
    );
    expect(html).not.toContain('data-testid="register-testing-offer"');
  });

  it("hides the offer after the window ends", async () => {
    vi.setSystemTime(AFTER_OFFER_END_MS);
    process.env.TSPLITS_BUILD_AT = String(Date.now());
    expect(isRegisterTestingOfferActive()).toBe(false);
    const html = renderToStaticMarkup(
      (await RegisterProductCheckout({ product: "root" })) as ReactElement,
    );
    expect(html).not.toContain('data-testid="register-testing-offer"');
    expect(html).toContain('product="accounts"');
  });

  it("opens the free registration step for a listed account type", async () => {
    const html = renderToStaticMarkup(
      (await RegisterTestingOfferFreePage({
        searchParams: Promise.resolve({ account: "root" }),
      })) as ReactElement,
    );
    expect(html).toContain('data-testid="register-testing-offer-form"');
    expect(html).toContain("Free registration");
    expect(html).toContain("Register Root Account free");
  });

  it("refuses the free registration on the server after the end time", async () => {
    vi.setSystemTime(AFTER_OFFER_END_MS);
    expect(registerTestingOfferWindow().active).toBe(false);
    await expect(
      completeRegisterTestingOfferAction({
        account: "root",
        firstName: "Ada",
        lastName: "Lovelace",
        email: "ada@example.com",
      }),
    ).resolves.toEqual({ ok: false, error: "closed" });
  });

  it("refuses the free registration without checkout access", async () => {
    env.entry = false;
    await expect(
      completeRegisterTestingOfferAction({
        account: "fsbo",
        firstName: "Ada",
        lastName: "Lovelace",
        email: "ada@example.com",
      }),
    ).resolves.toEqual({ ok: false, error: "locked" });
  });

  it("uses German copy for the testing offer", async () => {
    env.locale = "de";
    const html = renderToStaticMarkup(
      (await RegisterProductCheckout({ product: "root" })) as ReactElement,
    );
    expect(html).toContain(de.talisu.register.testingOffer.title);
    expect(html).toContain(de.talisu.register.testingOffer.accounts.root);
    expect(en.talisu.register.testingOffer.title).toBe("Testing offer");
    expect(de.talisu.register.testingOffer.title).toBe("Testangebot");
    expect(JSON.stringify(en.talisu.register.testingOffer)).not.toMatch(/\u2014/);
    expect(JSON.stringify(de.talisu.register.testingOffer)).not.toMatch(/\u2014/);
  });
});
