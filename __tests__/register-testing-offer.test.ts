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
  });

  afterEach(() => {
    process.env.TSPLITS_BUILD_AT = originalBuild;
    process.env.TSPLITS_DEPLOY_ENV = originalDeploy;
    if (originalOverride === undefined) delete process.env.REGISTER_TESTING_OFFER_ENDS_AT;
    else process.env.REGISTER_TESTING_OFFER_ENDS_AT = originalOverride;
  });

  it("keeps the end time in one empty constant so production can start the four hours", () => {
    expect(REGISTER_TESTING_OFFER_ENDS_AT).toBe("");
    const source = readFileSync(resolve("lib/talisu/register-testing-offer.ts"), "utf8");
    expect(source).toContain("REGISTER_TESTING_OFFER_DURATION_MS = 4 * 60 * 60 * 1000");
    expect(source).toContain("TSPLITS_BUILD_AT");
    expect(readFileSync(resolve("next.config.ts"), "utf8")).toContain("TSPLITS_BUILD_AT");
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
    process.env.TSPLITS_BUILD_AT = String(Date.now() - 5 * 60 * 60 * 1000);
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
    process.env.REGISTER_TESTING_OFFER_ENDS_AT = "2020-01-01T00:00:00.000Z";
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
