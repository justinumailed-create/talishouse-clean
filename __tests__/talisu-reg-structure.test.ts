import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { isValidElement, type ReactElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const env = vi.hoisted(() => ({
  enforce: vi.fn(async () => undefined),
  locale: "en" as "en" | "de",
  cookie: undefined as string | undefined,
  entry: true,
}));

vi.mock("@/lib/talisu/register-entry", () => ({
  hasRegisterEntry: async () => env.entry,
  hasCheckoutAccess: async () => env.entry,
}));
vi.mock("@/app/talisu/reg/actions", () => ({ redeemRegisterEntryAction: vi.fn() }));
vi.mock("@/app/register/pin-form-actions", () => ({ checkRegisterPinAction: vi.fn() }));

vi.mock("@/lib/talisu/pmc-gate", () => ({
  enforcePmcRegistrationGate: env.enforce,
  firstParam: (v: unknown) => (Array.isArray(v) ? v[0] : v),
}));
vi.mock("@/lib/i18n/server", () => ({ getLocale: async () => env.locale }));
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => ({ push: () => undefined, refresh: () => undefined }),
  redirect: (url: string) => {
    throw new Error(`NEXT_REDIRECT;${url}`);
  },
}));
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      name === "talisu_reg_structure" && env.cookie ? { name, value: env.cookie } : undefined,
  }),
}));

import TalisURegisterPage from "../app/register/page";
import SamCartEmbed from "../components/talisu/SamCartEmbed";
import AdviserLayout from "../components/talisu/AdviserLayout";
import RegisterStructureTabs from "../components/talisu/RegisterStructureTabs";
import RegisterActions from "../components/talisu/RegisterActions";
import { talisURegisterCheckoutHref } from "../lib/talisu/ask-step";
import {
  REGISTER_STRUCTURE_IDS,
  clearRegisterStructureCookie,
  normalizeRegisterLockReason,
  normalizeRegisterStructure,
  parseSingleRegisterStructure,
  registerLockedHref,
  registerStructureCheckoutUrl,
  registerStructureCookie,
  selectRegisterStructure,
  talisURegisterStructureHref,
} from "../lib/talisu/register-structure";
import { en } from "../lib/i18n/dictionaries/en";
import { de } from "../lib/i18n/dictionaries/de";

type AnyElement = ReactElement<Record<string, unknown> & { children?: ReactNode }>;

function findAll(node: ReactNode, match: (el: AnyElement) => boolean, out: AnyElement[] = []): AnyElement[] {
  if (Array.isArray(node)) {
    for (const child of node) findAll(child as ReactNode, match, out);
    return out;
  }
  if (!isValidElement(node)) return out;
  const el = node as AnyElement;
  if (match(el)) out.push(el);
  for (const value of Object.values(el.props ?? {})) {
    if (isValidElement(value) || Array.isArray(value)) findAll(value as ReactNode, match, out);
  }
  return out;
}

async function renderReg(params: Record<string, string>) {
  return (await TalisURegisterPage({ searchParams: Promise.resolve(params) })) as ReactNode;
}

const hrefs = (html: string) =>
  [...html.matchAll(/href="([^"]*)"/g)].map((m) => m[1].replace(/&amp;/g, "&"));

const BASE = "https://talispros.mysamcart.com/checkout/register";

describe("Aisha's register structure ids", () => {
  it("accepts the four structures (and old SPLITS links as Lease-to-Own)", () => {
    expect(REGISTER_STRUCTURE_IDS).toEqual([
      "conventional",
      "lease-to-own",
      "fractionalization",
      "tokenization",
    ]);
    for (const id of REGISTER_STRUCTURE_IDS) {
      expect(normalizeRegisterStructure(` ${id.toUpperCase()} `)).toBe(id);
    }
    expect(normalizeRegisterStructure("splits")).toBe("lease-to-own");
    expect(normalizeRegisterStructure(["tokenization", "conventional"])).toBe("tokenization");
    for (const bad of ["", "lease", "<script>", "https://evil.example", "conventional&step=x", null, undefined, 3]) {
      expect(normalizeRegisterStructure(bad)).toBeNull();
    }
  });

  it("parses exactly one structure; comma lists, repeats and unknown values are rejected", () => {
    expect(parseSingleRegisterStructure("Tokenization")).toBe("tokenization");
    expect(parseSingleRegisterStructure("splits")).toBe("lease-to-own");
    expect(parseSingleRegisterStructure(["conventional"])).toBe("conventional");
    for (const bad of [
      "lease-to-own,tokenization",
      "conventional%2Cfractionalization",
      "tokenization,",
      ["tokenization", "conventional"],
      ["tokenization", "tokenization"],
      "evil",
      "",
      "%E0%A4%A",
      undefined,
      null,
    ]) {
      expect(parseSingleRegisterStructure(bad)).toBeNull();
    }
  });

  it("is single-select: switching tabs replaces the selection, re-clicking keeps it", () => {
    let sel = selectRegisterStructure(null, "lease-to-own");
    expect(sel).toBe("lease-to-own");
    sel = selectRegisterStructure(sel, "tokenization");
    expect(sel).toBe("tokenization");
    // Clicking the selected tab again keeps it (radio behaviour, no clearing).
    expect(selectRegisterStructure(sel, "tokenization")).toBe("tokenization");
    expect(selectRegisterStructure(sel, "evil")).toBe("tokenization");
  });

  it("builds the tab, checkout, bounce and SamCart links with exactly one ?structure=", () => {
    expect(talisURegisterStructureHref("lease-to-own")).toBe("/register?structure=lease-to-own");
    expect(talisURegisterStructureHref("lease-to-own,tokenization")).toBe("/register");
    expect(talisURegisterStructureHref("nope")).toBe("/register");
    expect(talisURegisterCheckoutHref()).toBe("/register?step=register");
    expect(talisURegisterCheckoutHref("Tokenization")).toBe("/register?step=register&structure=tokenization");
    expect(talisURegisterCheckoutHref(["lease-to-own", "tokenization"])).toBe("/register?step=register");
    expect(talisURegisterCheckoutHref("lease-to-own,tokenization")).toBe("/register?step=register");
    expect(talisURegisterCheckoutHref("evil")).toBe("/register?step=register");
    expect(registerLockedHref()).toBe("/register?locked=structure");
    expect(normalizeRegisterLockReason("Structure")).toBe("structure");
    expect(normalizeRegisterLockReason("design")).toBeNull();
    expect(registerStructureCheckoutUrl(BASE, null)).toBe(BASE);
    expect(registerStructureCheckoutUrl(BASE, "evil")).toBe(BASE);
    expect(registerStructureCheckoutUrl(BASE, "lease-to-own,tokenization")).toBe(BASE);
    expect(registerStructureCheckoutUrl(BASE, "fractionalization")).toBe(
      `${BASE}?structure=fractionalization&utm_term=fractionalization`,
    );
    expect(registerStructureCookie("conventional")).toMatch(/^talisu_reg_structure=conventional; path=\//);
    expect(clearRegisterStructureCookie()).toContain("max-age=0");
  });

  it("has the four tabs in EN and DE (Lease-to-Own = Mietkauf)", () => {
    expect(en.talisu.register.structures.map((s) => s.id)).toEqual([...REGISTER_STRUCTURE_IDS]);
    expect(de.talisu.register.structures.map((s) => s.id)).toEqual([...REGISTER_STRUCTURE_IDS]);
    expect(en.talisu.register.structures.map((s) => s.label)).toEqual([
      "Conventional",
      "Lease-to-Own",
      "Fractionalization",
      "Tokenization",
    ]);
    expect(de.talisu.register.structures.map((s) => s.label)).toEqual([
      "Konventionell",
      "Mietkauf",
      "Fraktionalisierung",
      "Tokenisierung",
    ]);
    const copy = JSON.stringify([en.talisu.register, de.talisu.register].map((r) => [r.adviserKicker, r.adviserTitle, r.structures]));
    expect(copy).not.toMatch(/TODO|TBD|placeholder|USD|Mapsite™|Ralf/i);
  });
});

describe("Aisha's /register landing", () => {
  beforeEach(() => {
    env.enforce.mockClear();
    env.locale = "en";
    env.cookie = undefined;
    env.entry = true;
  });

  it("uses the adviser layout with Aisha and loads with no structure selected", async () => {
    const tree = await renderReg({ step: "choose" });
    const layout = findAll(tree, (el) => el.type === AdviserLayout)[0];
    expect(layout.props.imageSrc).toBe("/images/mapsites/aisha-c.webp");
    expect(layout.props.title).toBe(en.talisu.register.adviserTitle);
    expect(layout.props.titleAsList).toBe(true);
    const tabs = findAll(tree, (el) => el.type === RegisterStructureTabs)[0];
    expect(tabs.props.initialId).toBeNull();
    expect(env.enforce).not.toHaveBeenCalled();
  });

  it("ignores an older remembered structure on load", async () => {
    env.cookie = "conventional";
    const tree = await renderReg({ step: "choose" });
    expect(findAll(tree, (el) => el.type === RegisterStructureTabs)[0].props.initialId).toBeNull();
    const html = renderToStaticMarkup(tree as ReactElement);
    expect(html).toContain('data-selected-structure=""');
    expect(html).not.toContain('data-selected="true"');
  });

  it("locked with none: a radiogroup of four unchecked radios, a disabled Register button and the reason", async () => {
    const html = renderToStaticMarkup((await renderReg({ step: "choose" })) as ReactElement);
    expect(html).toMatch(/role="radiogroup" aria-label="Choose your structure"/);
    for (const id of REGISTER_STRUCTURE_IDS) {
      expect(html).toMatch(
        new RegExp(`<button type="button" data-testid="register-structures-${id}"[^>]*data-selected="false" role="radio" aria-checked="false"`),
      );
    }
    expect(html).not.toContain("aria-pressed");
    // Roving focus: only the first radio is tabbable when none is chosen.
    expect(html.match(/tabindex="0"/g)).toHaveLength(1);
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*data-testid="partner-cta" data-locked="structure"/);
    expect(html).toContain("Choose a structure");
    expect(html).toContain('data-testid="register-lock-reason-structure"');
    expect(html).not.toContain('data-testid="register-structures-panel"');
    expect(hrefs(html).some((h) => h.includes("step=register"))).toBe(false);
  });

  it("unlocked with one: ?structure= pre-selects it and the Register link carries it", async () => {
    for (const id of REGISTER_STRUCTURE_IDS) {
      const html = renderToStaticMarkup((await renderReg({ structure: id })) as ReactElement);
      expect(html).toMatch(new RegExp(`data-testid="register-structures-${id}"[^>]*data-selected="true" role="radio" aria-checked="true"`));
      expect(html.match(/aria-checked="true"/g)).toHaveLength(1);
      expect(html.match(/-check"/g)).toHaveLength(1);
      expect(html).toContain(`data-testid="register-structures-${id}-check"`);
      expect(html).toContain(`data-testid="register-structures-panel" data-structure-id="${id}"`);
      expect(hrefs(html)).toContain(`/register?step=register&structure=${id}`);
      expect(html).not.toContain('data-locked="structure"');
      expect(html).not.toContain("Choose a structure");
      expect(html).toContain("Selected structure:");
    }
  });

  it("never multi-selects: a comma list in ?structure= pre-selects nothing and stays locked", async () => {
    const html = renderToStaticMarkup(
      (await renderReg({ structure: "lease-to-own,tokenization" })) as ReactElement,
    );
    expect(html).toContain('data-selected-structure=""');
    expect(html).not.toContain('aria-checked="true"');
    expect(html).toContain('data-locked="structure"');
    expect(html).not.toContain("Selected structures");
  });

  it("shows the bounce reason as an alert after a checkout URL without a structure", async () => {
    const html = renderToStaticMarkup((await renderReg({ locked: "structure" })) as ReactElement);
    expect(html).toMatch(/role="alert"[^>]*data-testid="register-lock-status"/);
    expect(html).toContain("Choose a structure");
  });

  it("shows the German tab names and reason", async () => {
    env.locale = "de";
    let html = renderToStaticMarkup((await renderReg({ step: "choose" })) as ReactElement);
    expect(html).toContain("Wählen Sie eine Struktur");
    html = renderToStaticMarkup((await renderReg({ structure: "lease-to-own" })) as ReactElement);
    expect(html).toContain("Mietkauf");
    expect(html).toContain("Gewählte Struktur:");
    expect(html).not.toContain("Strukturen:");
    expect(html).toContain("Wählen Sie Ihre Struktur");
  });
});

describe("Aisha's register checkout keeps the structure", () => {
  beforeEach(() => {
    env.enforce.mockClear();
    env.locale = "en";
    env.cookie = undefined;
    env.entry = true;
  });

  it("keeps the PMC gate", async () => {
    await renderReg({ step: "register", structure: "tokenization" });
    expect(env.enforce).toHaveBeenCalledTimes(1);
  });

  it("passes ?structure= to SamCart and shows it on the checkout", async () => {
    const tree = await renderReg({ step: "register", structure: "lease-to-own" });
    const embed = findAll(tree, (el) => el.type === SamCartEmbed)[0];
    const url = new URL(String(embed.props.src));
    expect(`${url.origin}${url.pathname}`).toBe(BASE);
    expect(url.searchParams.get("structure")).toBe("lease-to-own");
    expect(url.searchParams.get("utm_term")).toBe("lease-to-own");
    const html = renderToStaticMarkup(tree as ReactElement);
    expect(html).toMatch(/data-testid="register-structure" data-structure-id="lease-to-own"/);
    expect(html).toContain("Selected structure:");
    expect(html).toContain("Lease-to-Own");
    expect(hrefs(html)).toContain("/register?structure=lease-to-own");
  });

  it("server redirect: a checkout URL with no valid structure goes back to the page with the reason", async () => {
    const bypasses: Record<string, string>[] = [
      { step: "register" },
      { step: "register", structure: "evil" },
      { step: "register", structure: "" },
      { step: "register", structure: "lease-to-own,tokenization" },
      { step: "register", structure: "conventional%2Ctokenization" },
    ];
    for (const params of bypasses) {
      await expect(renderReg(params)).rejects.toThrow("NEXT_REDIRECT;/register?locked=structure");
    }
    await expect(renderReg({ step: "register", fastCode: "ABC123" })).rejects.toThrow(
      "NEXT_REDIRECT;/register?locked=structure&fastCode=ABC123",
    );
    // Redirected before the PMC gate runs.
    expect(env.enforce).not.toHaveBeenCalled();
  });

  it("a comma list redirects even when a valid structure is remembered", async () => {
    env.cookie = "conventional";
    for (const structure of ["lease-to-own,tokenization", "tokenization,", "evil"]) {
      await expect(renderReg({ step: "register", structure })).rejects.toThrow(
        "NEXT_REDIRECT;/register?locked=structure",
      );
    }
    expect(env.enforce).not.toHaveBeenCalled();
  });

  it("an old multi-value cookie does not unlock the checkout", async () => {
    env.cookie = "lease-to-own%2Ctokenization";
    await expect(renderReg({ step: "register" })).rejects.toThrow("NEXT_REDIRECT;/register?locked=structure");
  });

  it("falls back to the remembered structure after the PMC sequence", async () => {
    env.cookie = "fractionalization";
    const tree = await renderReg({ step: "register" });
    const src = String(findAll(tree, (el) => el.type === SamCartEmbed)[0].props.src);
    expect(new URL(src).searchParams.get("structure")).toBe("fractionalization");
  });

  it("prefers the URL over the cookie and ignores unknown values", async () => {
    env.cookie = "conventional";
    const tree = await renderReg({ step: "register", structure: "tokenization" });
    expect(String(findAll(tree, (el) => el.type === SamCartEmbed)[0].props.src)).toContain("structure=tokenization");
    env.cookie = "bogus";
    await expect(renderReg({ step: "register", structure: "https://evil.example" })).rejects.toThrow(
      "NEXT_REDIRECT;/register?locked=structure",
    );
  });

  it("shows the structure in German on the checkout", async () => {
    env.locale = "de";
    const html = renderToStaticMarkup((await renderReg({ step: "register", structure: "lease-to-own" })) as ReactElement);
    expect(html).toContain("Gewählte Struktur:");
    expect(html).toContain("Mietkauf");
  });

  it("keeps every tab label on one line, never truncated, and the check badge off the label", async () => {
    const tabs = readFileSync(resolve("components/talisu/RegisterStructureTabs.tsx"), "utf8");
    expect(tabs).toMatch(/const TAB_LABEL =\s*"[^"]*whitespace-nowrap/);
    expect(tabs).not.toMatch(/truncate|text-ellipsis|line-clamp/);
    // Four-across only when it fits, columns never narrower than their label.
    expect(tabs).toContain("@container");
    expect(tabs).toContain("@min-[34rem]:grid-cols-[repeat(4,minmax(max-content,1fr))]");
    expect(tabs).toContain("@min-[19rem]:grid-cols-[repeat(2,minmax(max-content,1fr))]");
    // The shared metal style is reused unchanged.
    const metal = readFileSync(resolve("components/talisu/metal-tab.ts"), "utf8");
    expect(metal).toContain("overflow-hidden rounded-xl border px-2 py-2");
    for (const locale of ["en", "de"] as const) {
      env.locale = locale;
      for (const id of REGISTER_STRUCTURE_IDS) {
        const html = renderToStaticMarkup((await renderReg({ structure: id })) as ReactElement);
        // The badge is a sibling after the button (on the corner), not inside it.
        expect(html).toMatch(
          new RegExp(`data-testid="register-structures-${id}-label"[^>]*>[^<]+</span></button><span aria-hidden="true" data-testid="register-structures-${id}-check"[^>]*-right-2 -top-2`),
        );
      }
    }
  });

  it("keeps the client tabs writing the cookie and URL", () => {
    const tabs = readFileSync(resolve("components/talisu/RegisterStructureTabs.tsx"), "utf8");
    expect(tabs).toContain("rememberRegisterStructure(next)");
    expect(tabs).toContain("selectRegisterStructure(selected, id)");
    expect(tabs).toContain("talisURegisterCheckoutHref(selected)");
    expect(tabs).toContain('role="radiogroup"');
    expect(tabs).toContain("aria-checked={isSelected}");
    expect(tabs).not.toContain("aria-pressed");
    const lib = readFileSync(resolve("lib/talisu/register-structure.ts"), "utf8");
    expect(lib).toContain("registerStructureCookie(structure)");
    expect(lib).toContain("clearRegisterStructureCookie()");
    expect(lib).toContain("window.history.replaceState");
  });
});

describe("Aisha's /register four buttons + agent entry code (Oct 31)", () => {
  beforeEach(() => {
    env.enforce.mockClear();
    env.locale = "en";
    env.cookie = undefined;
    env.entry = false;
  });

  it("bare landing (Ralf, Dec 11): four plain choices, PIN, TEB, TVA and TTV; the PIN form is only a pop-up", async () => {
    for (const entry of [false, true]) {
      env.entry = entry;
      const tree = await renderReg({});
      expect(findAll(tree, (el) => el.type === RegisterStructureTabs)).toHaveLength(0);
      const actions = findAll(tree, (el) => el.type === RegisterActions)[0];
      expect(actions.props.entryGranted).toBe(entry);
      const html = renderToStaticMarkup(tree as ReactElement);
      const order = [...html.matchAll(/data-testid="register-action-(\w+)"/g)].map((m) => m[1]);
      expect(order).toEqual(["pin", "teb", "tva", "ttv"]);
      // The PIN form is not in the page; it opens as a pop-up.
      expect(html).not.toContain('data-testid="register-pin-form"');
      expect(html).not.toContain('data-testid="register-level-');
      expect(html).not.toContain('data-testid="register-modal"');
      expect(html).toContain("Register Account");
      expect(html).toContain('data-testid="register-root-account"');
      expect(html).not.toContain("TEB, TVA and TTV are PIN upgrades.");
      // PIN, TEB, TVA and TTV show only the level names; pricing is on SamCart.
      expect(html).toContain(">PIN<");
      expect(html).toContain(">TEB<");
      expect(html).toContain(">TVA<");
      expect(html).toContain(">TTV<");
      expect(html).not.toContain("$7/week");
      expect(html).not.toContain("$200 TVA promotion + $50/month");
      expect(html).not.toContain("$500 TTV promotion + $100/month");
      expect(html).not.toContain("$99.95");
      expect(html).not.toContain("$499.95");
      expect(html).not.toContain("first 20");
      expect(html).not.toContain("mysamcart");
      if (entry) {
        // The level is chosen in the form; no direct account checkout links.
        for (const id of ["broker", "agent", "fsbo", "adpro"]) {
          expect(html).not.toContain(`href="/register/${id}"`);
        }
        // PIN opens the pop-up; the upgrades link to their checkout.
        expect(html).not.toContain('href="/register/pin"');
        expect(html).toContain('data-testid="register-action-teb"');
        // TEB / TVA / TTV each have their own checkout page.
        expect(html.match(/data-testid="register-action-teb"[^>]*href="([^"]+)"/)?.[1]).toBe("/register/teb");
        expect(html.match(/data-testid="register-action-tva"[^>]*href="([^"]+)"/)?.[1]).toBe("/register/tva");
        expect(html.match(/data-testid="register-action-ttv"[^>]*href="([^"]+)"/)?.[1]).toBe("/register/ttv");
        expect(html.match(/data-testid="register-root-account"[^>]*href="([^"]+)"/)?.[1]).toBe("/register/root");
      } else {
        expect(html).not.toContain("/register/");
        expect(html).not.toContain('href="/register/tva"');
        expect(html).not.toContain('href="/register/ttv"');
        expect(html).not.toContain('href="/register/root"');
        expect(html).toMatch(/<button[^>]*data-testid="register-root-account"/);
      }
      expect(html).not.toContain(">Root<");
      expect(html).not.toContain(">Derivative<");
      expect(html).not.toContain("Assign to which");
      expect(html).toContain(">PIN<");
      expect(html).toContain('data-testid="register-consent"');
      expect(html).toContain('href="/terms"');
      expect(html).toContain('href="/privacy"');
      expect(html).toContain("Aisha C., GEB*");
      expect(html).not.toContain("* Global Exposure Bot");
      expect(html).not.toContain("Team Leader: Aisha C., AMBA");
      expect(html).not.toContain("register-structures-");
    }
  });

  it("German labels", async () => {
    env.locale = "de";
    const html = renderToStaticMarkup((await renderReg({})) as ReactElement);
    expect(html).toContain(">PIN<");
    expect(html).toContain("Konto registrieren");
    expect(html).not.toContain("TEB, TVA und TTV sind PIN-Upgrades.");
    expect(html).toContain(">TEB<");
    expect(html).toContain(">TVA<");
    expect(html).toContain(">TTV<");
    expect(html).not.toContain("7 $ pro Woche");
    expect(html).not.toContain("200 $ TVA-Aktion + 50 $ pro Monat");
    expect(html).not.toContain("500 $ TTV-Aktion + 100 $ pro Monat");
    expect(html).not.toContain("mysamcart");
    expect(html).toContain("Was möchten Sie registrieren?");
    expect(html).toContain("Aisha C., GEB*");
    expect(html).not.toContain("* Bot für globale Sichtbarkeit");
    expect(html).not.toContain("Teamleiterin: Aisha C., AMBA");
    expect(html).not.toContain("Makler oder Teamleiter");
    expect(html).toContain("Nutzungsbedingungen");
    expect(html).toContain("Datenschutzerklärung");
  });

  it("without an entry code the structure step stays closed and the code prompt opens", async () => {
    const cases: Record<string, string>[] = [{ step: "choose" }, { structure: "tokenization" }, { locked: "structure" }, { locked: "code" }];
    for (const params of cases) {
      const tree = await renderReg(params);
      expect(findAll(tree, (el) => el.type === RegisterStructureTabs)).toHaveLength(0);
      expect(findAll(tree, (el) => el.type === RegisterActions)[0].props.initialOpen).toBe(true);
      const html = renderToStaticMarkup(tree as ReactElement);
      expect(html).toContain('data-testid="register-entry"');
      expect(html).toContain('data-testid="register-entry-code"');
    }
  });

  it("server side: the register checkout redirects to the code prompt before any other gate", async () => {
    await expect(renderReg({ step: "register", structure: "tokenization" })).rejects.toThrow(
      "NEXT_REDIRECT;/register?locked=code",
    );
    await expect(renderReg({ step: "register", structure: "conventional", fastCode: "ABC123" })).rejects.toThrow(
      "NEXT_REDIRECT;/register?locked=code&fastCode=ABC123",
    );
    env.cookie = "fractionalization";
    await expect(renderReg({ step: "register" })).rejects.toThrow("NEXT_REDIRECT;/register?locked=code");
    expect(env.enforce).not.toHaveBeenCalled();
  });

  it("validates codes with the Demo Mapsite agent check, server-side, and hides SamCart URLs", () => {
    const action = readFileSync(resolve("app/talisu/reg/actions.ts"), "utf8");
    expect(action).toContain('"use server"');
    expect(action).toContain("acceptAgentGateSecret(");
    expect(action).not.toContain("mysamcart");
    const gate = readFileSync(resolve("lib/talispros/prospect-gate-server.ts"), "utf8");
    expect(gate).toContain("matchesGlobalAdminPassword");
    expect(gate).toContain("getActiveAdminGrant");
    expect(gate).toContain("normalizeAgentCode");
    expect(gate).toContain("password_hash");
    const urls = readFileSync(resolve("lib/talisu/register-checkout.server.ts"), "utf8");
    expect(urls).toContain('import "server-only"');
    expect(urls).toContain("REGISTER_PINPIN_PRODUCT");
    expect(urls).toContain("REGISTER_TEBPIN_PRODUCT");
    expect(urls).toContain("pin: REGISTER_PINPIN_PRODUCT");
    expect(urls).toContain("teb: REGISTER_TEBPIN_PRODUCT");
    expect(urls).toContain("REGISTER_TVAPIN_PRODUCT");
    expect(urls).toContain("REGISTER_TTVPIN_PRODUCT");
    expect(urls).not.toContain('pin: "listpin"');
    expect(urls).not.toContain('"listpin"');
    expect(urls).toContain("mysamcart.com/checkout");
    const checkout = readFileSync(resolve("components/talisu/RegisterProductCheckout.tsx"), "utf8");
    expect(checkout).toContain("hasCheckoutAccess()");
    expect(checkout).not.toContain("isPublicPinTebCheckout");
    expect(checkout.indexOf("hasCheckoutAccess()")).toBeLessThan(checkout.indexOf("<SamCartWebCheckout"));
    expect(checkout).not.toContain("<iframe");
    expect(checkout).not.toContain("SamCartEmbed");
    expect(checkout).toContain('"sidebar" in checkout');
    const embed = readFileSync(resolve("components/talisu/SamCartWebCheckout.tsx"), "utf8");
    expect(embed).toContain('from "next/script"');
    expect(embed).toContain("https://static.samcart.com/checkouts/sc-checkout.js");
    expect(embed).toContain("<sc-checkout");
    expect(embed).toContain('strategy="afterInteractive"');
    expect(embed).not.toContain("listpin");
    const ui = readFileSync(resolve("components/talisu/RegisterActions.tsx"), "utf8");
    expect(ui).not.toMatch(/placeholder=/);
    expect(ui).not.toContain("mysamcart");
    expect(ui).toContain("redeemRegisterEntryAction(");
    const entry = readFileSync(resolve("lib/talisu/register-entry.ts"), "utf8");
    expect(entry).toContain("hasCheckoutAccess");
  });

  it("uses Ralf's Nov 16 sidebar copy word for word, with a German translation", () => {
    const enCopy = en.talisu.register.actions.checkouts;
    const deCopy = de.talisu.register.actions.checkouts;
    const flat = (
      blocks: ReadonlyArray<{ kind: string; text?: string; items?: readonly string[] }>,
    ) =>
      blocks
        .flatMap((block) => (block.kind === "list" ? (block.items ?? []) : [block.text ?? ""]))
        .join("\n");
    const broker = flat(enCopy.find((item) => item.id === "broker")?.sidebar ?? []);
    expect(broker).toContain("TOS Summary");
    expect(broker).toContain("ACCOUNT POLICIES");
    expect(broker).toContain("Registration required:");
    expect(broker).toContain("We charge no real estate or referral fees.");
    expect(broker).toContain("DELIVERABLES");
    expect(broker).toContain('Bonus: supply side access to "Space Capsules” for DIY placement and finishing (where available).');
    expect(broker).not.toMatch(/\$\d/);
    for (const id of ["agent", "fsbo", "adpro", "pin", "teb", "tva", "ttv", "root"]) {
      expect(flat(enCopy.find((item) => item.id === id)?.sidebar ?? [])).toBe(broker);
      expect(flat(deCopy.find((item) => item.id === id)?.sidebar ?? [])).toBe(
        flat(deCopy.find((item) => item.id === "broker")?.sidebar ?? []),
      );
    }
    const pin = flat(enCopy.find((item) => item.id === "pin")?.sidebar ?? []);
    expect(pin).toBe(broker);
    expect(pin).not.toMatch(/\$\d/);
    const teb = flat(enCopy.find((item) => item.id === "teb")?.sidebar ?? []);
    expect(teb).toBe(broker);
    expect(teb).not.toMatch(/\$\d/);
    expect(enCopy.find((item) => item.id === "pin")?.directoryLabel).toBe("Syndication Directory");
    expect(enCopy.filter((item) => item.id !== "pin").every((item) => item.directoryLabel === "")).toBe(true);
    for (const item of [...enCopy, ...deCopy]) {
      const text = flat(item.sidebar);
      expect(text).not.toMatch(/TODO|TBD|character count|Account Types|Effective Date/i);
      expect(text).not.toMatch(/\u2014/);
    }
    for (const id of ["broker", "agent", "fsbo", "adpro", "pin", "teb", "tva", "ttv", "root"]) {
      const german = flat(deCopy.find((item) => item.id === id)?.sidebar ?? []);
      const english = flat(enCopy.find((item) => item.id === id)?.sidebar ?? []);
      expect(german.length).toBeGreaterThan(40);
      expect(german).not.toBe(english);
      expect(deCopy.find((item) => item.id === id)?.sidebar.some((block) => block.kind === "list")).toBe(
        enCopy.find((item) => item.id === id)?.sidebar.some((block) => block.kind === "list"),
      );
    }
    expect(deCopy.find((item) => item.id === "pin")?.directoryLabel).toBe("Syndizierungsverzeichnis");
    expect(en.talisu.register.adviserTitle).toBe(
      "Register account, or place a PIN.\nAisha and her team will promote them globally.\nThe platform can make your in-house advertising revenue producing by setting up TVA and TTV options.",
    );
    expect(en.talisu.register.adviserKicker).toBe("Registration options");
    expect(en.talisu.register.actions.label).toBe("What would you like to register?");
    expect(en.talisu.register.leaderLine).toBe("Aisha C., GEB*");
    expect(en.talisu.register.leaderFootnote).toBe("* Global Exposure Bot");
    expect(en.homeMarket).not.toHaveProperty("aishaFootnote");
    expect(en.talisu.register.actions.consentBefore).toBe("Registration means you agree to the");
    expect(de.talisu.register.adviserTitle).toMatch(/^Konto registrieren oder einen PIN setzen\./);
    expect(de.talisu.register.adviserTitle).not.toBe(en.talisu.register.adviserTitle);
    expect(de.talisu.register.leaderLine).toBe("Aisha C., GEB*");
    expect(de.talisu.register.leaderFootnote).toBe("* Bot für globale Sichtbarkeit");
    expect(de.homeMarket).not.toHaveProperty("aishaFootnote");
    expect(de.talisu.register.actions.checkouts.find((item) => item.id === "broker")?.listLabel).toBe("Root");
    expect(en.talisu.register.actions.checkouts.find((item) => item.id === "broker")?.label).toBe(
      "Root",
    );
    expect(en.talisu.register.actions.checkouts.find((item) => item.id === "agent")?.listLabel).toBe(
      "Derivative",
    );
    expect(en.talisu.register.actions).not.toHaveProperty("pinNote");
    expect(de.talisu.register.actions).not.toHaveProperty("pinNote");
    expect(en.talisu.register.partnerName).toBe("Aisha C., AMBA");
    expect(de.talisu.register.partnerName).toBe("Aisha C., AMBA");
    const registerPage = readFileSync(resolve("app/register/page.tsx"), "utf8");
    const checkout = readFileSync(resolve("components/talisu/RegisterProductCheckout.tsx"), "utf8");
    expect(registerPage).not.toContain("partnerHeading");
    expect(checkout).not.toContain("partnerHeading");
    expect(en.talisu.register).not.toHaveProperty("partnerHeading");
    expect(de.talisu.register).not.toHaveProperty("partnerHeading");
    expect(checkout).not.toContain("ROUTES.TERMS");
    expect(checkout).not.toContain("ROUTES.PRIVACY");
    expect(checkout).toContain("copy.leaderLine");
    expect(checkout).not.toContain("copy.leaderFootnote");
    expect(readFileSync(resolve("components/talisu/TalisUChrome.tsx"), "utf8")).toContain(
      "t.talisu.register.leaderFootnote",
    );
    expect(checkout).not.toContain("register-checkout-terms");
    expect(checkout).not.toContain("register-checkout-privacy");
    expect(checkout).toContain("register-checkout-sidebar-");
    expect(checkout).toContain("register-checkout-directory");
    expect(checkout).toContain("PMC_PATHS.mediaDirectory");
    for (const id of ["broker", "agent", "fsbo", "adpro", "pin"]) {
      const page = readFileSync(resolve(`app/register/${id}/page.tsx`), "utf8");
      expect(page).toContain("RegisterProductCheckout");
      expect(page).not.toContain("register-checkout-terms");
      expect(page).not.toContain("ROUTES.TERMS");
    }
    expect(checkout).toContain("min-h-[calc(100dvh-7.5rem)]");
    const actions = readFileSync(resolve("components/talisu/RegisterActions.tsx"), "utf8");
    expect(actions).not.toContain("pinNote");
    expect(actions).not.toContain("additional-pins");
  });
});

describe("TEB, TVA and TTV checkout pages (Dec 8)", () => {
  it("each upgrade has its own page, copy and SamCart product, in English and German", () => {
    for (const id of ["teb", "tva", "ttv"] as const) {
      const page = readFileSync(resolve(`app/register/${id}/page.tsx`), "utf8");
      expect(page).toContain(`<RegisterProductCheckout product="${id}" />`);
      expect(page).toContain(`pageMetadata("/register/${id}")`);
      for (const dict of [en, de]) {
        const item = dict.talisu.register.actions.checkouts.find((c) => c.id === id);
        expect(item?.label).toBe(id.toUpperCase());
        expect(item && "sidebar" in item ? item.sidebar.length : 0).toBeGreaterThan(0);
      }
      const seo = readFileSync(resolve("lib/seo/pages.json"), "utf8");
      expect(seo).toContain(`"/register/${id}"`);
    }
    const rootPage = readFileSync(resolve("app/register/root/page.tsx"), "utf8");
    expect(rootPage).toContain('<RegisterProductCheckout product="root" />');
    expect(rootPage).toContain('pageMetadata("/register/root")');
    for (const dict of [en, de]) {
      const item = dict.talisu.register.actions.checkouts.find((c) => c.id === "root");
      expect(item?.label).toBe("Root");
      expect(item && "sidebar" in item ? item.sidebar.length : 0).toBeGreaterThan(0);
    }
    expect(readFileSync(resolve("lib/seo/pages.json"), "utf8")).toContain('"/register/root"');
  });

  it("shows no account-level buttons on the page itself", async () => {
    env.entry = true;
    const html = renderToStaticMarkup((await renderReg({})) as ReactElement);
    for (const id of ["broker", "agent", "fsbo", "adpro"]) {
      expect(html).not.toContain(`data-testid="register-action-${id}"`);
    }
  });
});
