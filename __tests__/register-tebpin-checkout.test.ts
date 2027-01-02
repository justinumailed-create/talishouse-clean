import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const env = vi.hoisted(() => ({
  locale: "en" as "en" | "de",
  entry: false,
}));

vi.mock("@/lib/talisu/register-entry", () => ({
  hasRegisterEntry: async () => env.entry,
  hasCheckoutAccess: async () => env.entry,
}));
vi.mock("@/app/talisu/reg/actions", () => ({ redeemRegisterEntryAction: vi.fn() }));
vi.mock("@/app/register/pin-form-actions", () => ({
  checkRegisterPinAction: vi.fn(),
  checkExistingFastCodeAction: vi.fn(),
}));
vi.mock("@/lib/talisu/pmc-gate", () => ({
  enforcePmcRegistrationGate: vi.fn(async () => undefined),
  firstParam: (v: unknown) => (Array.isArray(v) ? v[0] : v),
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

import TalisURegisterPage from "../app/register/page";
import RegisterProductCheckout from "../components/talisu/RegisterProductCheckout";
import {
  registerEntryTargetPath,
  REGISTER_PINPIN_PRODUCT,
  REGISTER_ROOT_PRODUCT,
  REGISTER_TEBPIN_PRODUCT,
} from "../lib/talisu/register-checkout";
import { registerCheckoutProduct, registerCheckoutUrl } from "../lib/talisu/register-checkout.server";
import { en } from "../lib/i18n/dictionaries/en";
import { de } from "../lib/i18n/dictionaries/de";

const PINPIN = "https://talispros.mysamcart.com/checkout/pinpin";
const TEBPIN = "https://talispros.mysamcart.com/checkout/tebpin";
const TVAPIN = "https://talispros.mysamcart.com/checkout/tvapin";
const TTVPIN = "https://talispros.mysamcart.com/checkout/ttvpin";
const ACCOUNTS = "https://talispros.mysamcart.com/checkout/accounts";

async function landingHtml() {
  const tree = await TalisURegisterPage({ searchParams: Promise.resolve({}) });
  return renderToStaticMarkup(tree as ReactElement);
}

function hint(locale: typeof en | typeof de, id: string) {
  return locale.talisu.register.actions.upgrades.find((item) => item.id === id)?.hint ?? "";
}

beforeEach(() => {
  env.locale = "en";
  env.entry = false;
});

describe("Register PIN and TEB checkout (Ralf, Dec 21)", () => {
  it("routes PIN to pinpin and TEB to tebpin, not a 404 PIN product", () => {
    expect(REGISTER_PINPIN_PRODUCT).toBe("pinpin");
    expect(REGISTER_TEBPIN_PRODUCT).toBe("tebpin");
    expect(registerEntryTargetPath("pin")).toBe("/register/pin");
    expect(registerEntryTargetPath("teb")).toBe("/register/teb");
    expect(registerCheckoutProduct("pin")).toBe("pinpin");
    expect(registerCheckoutProduct("teb")).toBe("tebpin");
    expect(registerCheckoutUrl("pin")).toBe(PINPIN);
    expect(registerCheckoutUrl("teb")).toBe(TEBPIN);
    expect(registerCheckoutUrl("pin")).not.toContain("/checkout/listpin");
    expect(registerCheckoutUrl("pin")).not.toContain("/checkout/tebpin");
    expect(registerCheckoutProduct("tva")).toBe("tvapin");
    expect(registerCheckoutProduct("ttv")).toBe("ttvpin");
    expect(registerCheckoutUrl("tva")).toBe(TVAPIN);
    expect(registerCheckoutUrl("ttv")).toBe(TTVPIN);
    expect(registerEntryTargetPath("tva")).toBe("/register/tva");
    expect(registerEntryTargetPath("ttv")).toBe("/register/ttv");
    expect(REGISTER_ROOT_PRODUCT).toBe("accounts");
    expect(registerEntryTargetPath("root")).toBe("/register/root");
    expect(registerCheckoutProduct("root")).toBe("accounts");
    expect(registerCheckoutUrl("root")).toBe(ACCOUNTS);
    expect(registerCheckoutUrl("root")).not.toContain("/checkout/root");
  });

  it("opens the PIN pop-up and asks TEB for the registration code first", async () => {
    const ui = readFileSync(resolve("components/talisu/RegisterActions.tsx"), "utf8");
    expect(ui).toContain('setModal("pin")');
    expect(ui).toContain("form.haveCode");
    expect(ui).toContain("form.isNew");
    expect(ui).toContain('setModal("entry")');
    expect(ui).not.toContain("isPublicPinTebCheckout");
    expect(ui).not.toContain("mysamcart");

    const english = await landingHtml();
    expect(english).toContain('data-testid="register-action-pin"');
    expect(english).toContain('data-testid="register-action-teb"');
    expect(english).not.toContain("mysamcart");
    expect(english).not.toContain('href="/register/pin"');
    expect(english).not.toContain('href="/register/teb"');
    expect(english).toMatch(/<button[^>]*data-testid="register-action-pin"/);
    expect(english).toMatch(/<button[^>]*data-testid="register-action-teb"/);
    expect(english).toMatch(/data-testid="register-action-pin"[^>]*data-selected="0"/);

    const pinLanding = await TalisURegisterPage({
      searchParams: Promise.resolve({ product: "pin" }),
    });
    const pinHtml = renderToStaticMarkup(pinLanding as ReactElement);
    expect(pinHtml).toMatch(/data-testid="register-action-pin"[^>]*data-selected="1"/);
    expect(pinHtml).toMatch(/data-testid="register-action-teb"[^>]*data-selected="0"/);

    env.entry = true;
    const granted = await landingHtml();
    expect(granted).not.toContain('href="/register/pin"');
    expect(granted).toMatch(/<button[^>]*data-testid="register-action-pin"/);
    expect(granted.match(/data-testid="register-action-teb"[^>]*href="([^"]+)"/)?.[1]).toBe("/register/teb");
    expect(granted.match(/data-testid="register-root-account"[^>]*href="([^"]+)"/)?.[1]).toBe("/register/root");
    expect(granted).not.toContain("mysamcart");
  });

  it("requires hasCheckoutAccess() on /register/pin and /register/teb, then embeds pinpin and tebpin", async () => {
    env.entry = false;
    await expect(RegisterProductCheckout({ product: "pin" })).rejects.toThrow(
      "NEXT_REDIRECT;/register?locked=code&product=pin",
    );
    await expect(RegisterProductCheckout({ product: "teb" })).rejects.toThrow(
      "NEXT_REDIRECT;/register?locked=code&product=teb",
    );

    env.entry = true;
    const pin = await RegisterProductCheckout({ product: "pin" });
    const teb = await RegisterProductCheckout({ product: "teb" });
    const pinHtml = renderToStaticMarkup(pin as ReactElement);
    const tebHtml = renderToStaticMarkup(teb as ReactElement);
    expect(pinHtml).toContain('data-testid="register-checkout-pin"');
    expect(tebHtml).toContain('data-testid="register-checkout-teb"');
    expect(pinHtml).toContain('product="pinpin"');
    expect(tebHtml).toContain('product="tebpin"');
    expect(pinHtml).not.toContain('product="tebpin"');
    expect(tebHtml).not.toContain('product="pinpin"');
    expect(pinHtml).not.toContain("listpin");
    expect(tebHtml).not.toContain("listpin");
    expect(tebHtml).not.toContain("404");
    const checkout = readFileSync(resolve("components/talisu/RegisterProductCheckout.tsx"), "utf8");
    expect(checkout).toContain("hasCheckoutAccess()");
    expect(checkout).not.toContain("isPublicPinTebCheckout");
    expect(checkout.indexOf("hasCheckoutAccess()")).toBeLessThan(checkout.indexOf("<SamCartWebCheckout"));
    expect(readFileSync(resolve("app/register/pin/page.tsx"), "utf8")).toContain(
      '<RegisterProductCheckout product="pin" />',
    );
    expect(readFileSync(resolve("app/register/teb/page.tsx"), "utf8")).toContain(
      '<RegisterProductCheckout product="teb" />',
    );
  });

  it("keeps PIN names on the landing and leaves pricing to SamCart", async () => {
    expect(hint(en, "pin")).toBe("");
    expect(hint(en, "teb")).toBe("");
    expect(hint(en, "tva")).toBe("");
    expect(hint(en, "ttv")).toBe("");
    expect(en.talisu.register.actions.rootRegister).toBe("Register Account");
    expect(en.talisu.register.actions).not.toHaveProperty("rootRegisterHref");
    expect(en.talisu.register.pinForm.haveCode).toBe("I have a FAST Code");
    expect(en.talisu.register.pinForm.isNew).toBe("I\u2019m new");
    expect(en.talisu.register.pinForm.levelLabel).toBe("What best describes you?");

    const english = await landingHtml();
    expect(english).toContain("Register Account");
    expect(english).toMatch(/<button[^>]*data-testid="register-root-account"/);
    expect(english).not.toContain("https://talispros.samcart.com/products/root");
    expect(english).not.toContain('href="/register/root"');
    expect(english).toContain(">PIN<");
    expect(english).toContain(">TEB<");
    expect(english).toContain(">TVA<");
    expect(english).toContain(">TTV<");
    expect(english).not.toContain("$7/week");
    expect(english).not.toContain("$200 TVA promotion + $50/month");
    expect(english).not.toContain("$500 TTV promotion + $100/month");
    expect(english).not.toContain("TEB, TVA and TTV are PIN upgrades.");
    expect(english).not.toContain("Optional TVA and TTV");
    expect(english).not.toContain("Same checkout as TEB");
    expect(english).not.toContain("mysamcart");
    expect(english).not.toContain("404");
    expect(english).not.toMatch(/\u2014/);
    expect(english).not.toMatch(/TODO|PLACEHOLDER|scraped/i);

    env.locale = "de";
    const german = await landingHtml();
    expect(german).toContain("Konto registrieren");
    expect(german).not.toContain("https://talispros.samcart.com/products/root");
    expect(german).not.toContain("7 $ pro Woche");
    expect(german).not.toContain("200 $ TVA-Aktion + 50 $ pro Monat");
    expect(german).not.toContain("500 $ TTV-Aktion + 100 $ pro Monat");
    expect(german).not.toContain("Optionale TVA und TTV");
    expect(german).not.toContain("Derselbe Checkout wie TEB");
    expect(german).not.toContain("mysamcart");
    expect(german).not.toMatch(/\u2014/);
  });

  it("requires hasCheckoutAccess() on /register/root, then embeds the accounts CheckoutOS product", async () => {
    env.entry = false;
    await expect(RegisterProductCheckout({ product: "root" })).rejects.toThrow(
      "NEXT_REDIRECT;/register?locked=code&product=root",
    );

    env.entry = true;
    const root = await RegisterProductCheckout({ product: "root" });
    const rootHtml = renderToStaticMarkup(root as ReactElement);
    expect(rootHtml).toContain('data-testid="register-checkout-root"');
    expect(rootHtml).toContain('product="accounts"');
    expect(rootHtml).not.toContain('product="root"');
    expect(rootHtml).not.toContain("products/root");
    expect(rootHtml).not.toContain("pinpin");
    expect(rootHtml).not.toContain("tebpin");
    expect(readFileSync(resolve("app/register/root/page.tsx"), "utf8")).toContain(
      '<RegisterProductCheckout product="root" />',
    );
    expect(readFileSync(resolve("app/register/root/page.tsx"), "utf8")).toContain(
      'pageMetadata("/register/root")',
    );
    const seo = readFileSync(resolve("lib/seo/pages.json"), "utf8");
    expect(seo).toContain('"/register/root"');
  });

  it("keeps extra Mapsite PINs on the pinpin checkout, without changing multi-PIN pricing copy", () => {
    const panel = readFileSync(resolve("components/talispros/mapsite/MapSitePinDashboard.tsx"), "utf8");
    expect(panel).toContain("REGISTER_PINPIN_PRODUCT");
    expect(panel).not.toContain("tebpin");
    expect(panel).not.toContain("listpin");
    expect(en.mapsite.pinDashboard.checkoutNote).toBe(
      "Each extra PIN is $7 CAD. This is the same checkout as the PIN option on Register.",
    );
  });
});
