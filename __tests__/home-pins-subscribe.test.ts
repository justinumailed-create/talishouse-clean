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
    expect(showcase).toContain('href={HOME_REGISTER_HREF}');
    expect(showcase).toContain('const HOME_REGISTER_HREF = "/register"');
    expect(showcase).toContain("rounded-md");
    expect(showcase).toContain("tsplits-btn-blue");
    expect(showcase).toContain("#046bd9");
    expect(showcase).toContain("grid-cols-2");
    expect(showcase).toContain("font-sans");
    expect(showcase).toContain("whitespace-nowrap");
    expect(showcase).not.toContain("next/font");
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

  it("sends both buttons to the existing Register page that starts PIN registration", () => {
    const register = read("app/register/page.tsx");
    const actions = read("components/talisu/RegisterActions.tsx");
    expect(register).toContain("<RegisterActions");
    expect(actions).toContain('data-testid={`register-action-${id}`}');
    expect(actions).toContain('if (id === "pin")');
    expect(actions).toContain('setModal("pin")');
    expect(read("app/register/pin/page.tsx")).toContain(
      '<RegisterProductCheckout product="pin" />',
    );
  });
});
