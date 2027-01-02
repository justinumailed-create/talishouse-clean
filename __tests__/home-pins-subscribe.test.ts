import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { en } from "../lib/i18n/dictionaries/en";
import { de } from "../lib/i18n/dictionaries/de";

const root = process.cwd();
const read = (path: string) => readFileSync(join(root, path), "utf8");

describe("homepage PINs and Subscribe buttons", () => {
  it("replaces the four transaction-structure tiles with PINs and Subscribe", () => {
    const showcase = read("components/talispros/TalisprosHomeShowcase.tsx");
    expect(showcase).toContain('data-testid="home-pins-cta"');
    expect(showcase).toContain('data-testid="home-subscribe-cta"');
    expect(showcase).toContain("href={HOME_PINS_HREF}");
    expect(showcase).toContain("href={HOME_SUBSCRIBE_HREF}");
    expect(showcase).toContain('const HOME_PINS_HREF = "/register?product=pin"');
    expect(showcase).toContain('const HOME_SUBSCRIBE_HREF = "/register"');
    expect(showcase).toContain("rounded-md");
    expect(showcase).toContain("tsplits-btn-blue");
    expect(showcase).toContain("#046bd9");
    expect(showcase).toContain("grid-cols-2");
    expect(showcase).toContain("libreBaskerville.className");
    expect(showcase).toContain("font-bold");
    expect(showcase).toContain("whitespace-nowrap");
    expect(showcase).not.toContain("font-sans");
    expect(showcase).not.toContain("next/font");
    const gate = read("components/talispros/TalisprosGatePage.tsx");
    const wordmark = read("components/talispros/TalisprosHomeGate.tsx");
    expect(gate).toContain("libreBaskerville.className");
    expect(wordmark).toContain("Tsplits™");
    expect(showcase).not.toContain("ownershipSections");
    expect(showcase).not.toContain("structuresTagline");
    expect(showcase).not.toContain("Conventional");
    expect(showcase).not.toContain("/register/pin");
    expect(showcase).not.toContain("/register/adpro");
    expect(showcase).not.toContain("/register/fsbo");
  });

  it("keeps short EN and DE labels without placeholder copy", () => {
    expect(en.home.pinsCta).toBe("PINs");
    expect(en.home.subscribeCta).toBe("Subscribe");
    expect(de.home.pinsCta).toBe("PINs");
    expect(de.home.subscribeCta).toBe("Abonnieren");
    expect(en.home.ctaAria).toBe("PINs and Subscribe");
    expect(de.home.ctaAria).toBe("PINs und Abonnieren");
    for (const value of [
      en.home.pinsCta,
      en.home.subscribeCta,
      en.home.ctaAria,
      de.home.pinsCta,
      de.home.subscribeCta,
      de.home.ctaAria,
    ]) {
      expect(value).not.toMatch(/TODO|placeholder|Kyptronix|—/i);
    }
  });

  it("sends PINs to Register with the existing product=pin param, and Subscribe to plain Register", () => {
    const register = read("app/register/page.tsx");
    const actions = read("components/talisu/RegisterActions.tsx");
    expect(register).toContain("<RegisterActions");
    expect(register).toContain("nextProduct={nextProduct}");
    expect(register).toContain('firstParam(params.product)');
    expect(actions).toContain('data-testid={`register-action-${id}`}');
    expect(actions).toContain('if (id === "pin")');
    expect(actions).toContain('setModal("pin")');
    expect(actions).toContain('nextProduct !== "pin"');
    expect(actions).toContain("scrollIntoView");
    expect(actions).toContain('data-selected={selected ? "1" : "0"}');
    expect(read("app/register/pin/page.tsx")).toContain(
      '<RegisterProductCheckout product="pin" />',
    );
  });
});
