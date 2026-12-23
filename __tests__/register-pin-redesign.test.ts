import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const env = vi.hoisted(() => ({
  locale: "en" as "en" | "de",
  entry: false,
  codes: [] as string[],
  rootRows: [] as Array<{ id: string }>,
  reservedFastCode: null as null | { code: string; type: string; mapsite_id: string | null },
  tables: [] as string[],
  writes: 0,
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/talisu/register-entry", () => ({
  hasRegisterEntry: async () => env.entry,
  hasCheckoutAccess: async () => env.entry,
}));
vi.mock("@/app/talisu/reg/actions", () => ({ redeemRegisterEntryAction: vi.fn() }));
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
}));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }));
vi.mock("@/lib/supabaseAdmin", () => {
  const write = () => {
    env.writes += 1;
    throw new Error("no writes expected");
  };
  return {
    isSupabaseAdminConfigured: () => true,
    getSupabaseAdmin: () => ({
      from: (table: string) => {
        env.tables.push(table);
        return {
          select: () => ({
            or: () => ({ limit: async () => ({ data: env.rootRows, error: null }) }),
            ilike: () => ({
              maybeSingle: async () => ({
                data: table === "fast_codes" ? env.reservedFastCode : null,
                error: null,
              }),
            }),
          }),
          insert: write,
          update: write,
          upsert: write,
          delete: write,
        };
      },
    }),
  };
});
vi.mock("@/repositories/fast-code.repository", () => ({
  findFastCodesByPrefix: async () => env.codes,
}));

import TalisURegisterPage from "../app/register/page";
import { checkExistingFastCodeAction, checkRegisterPinAction } from "../app/register/pin-form-actions";
import {
  normalizeRootAccountInput,
  parseRegisterPlan,
  registerLevelFor,
  registerPlanCookieString,
  registerPlanForCheckout,
  serializeRegisterPlan,
} from "../lib/talisu/register-plan";
import { en } from "../lib/i18n/dictionaries/en";
import { de } from "../lib/i18n/dictionaries/de";

async function landingHtml(params: Record<string, string> = {}) {
  const tree = await TalisURegisterPage({ searchParams: Promise.resolve(params) });
  return renderToStaticMarkup(tree as ReactElement);
}

function strings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(strings);
  if (value && typeof value === "object") return Object.values(value).flatMap(strings);
  return [];
}

beforeEach(() => {
  env.locale = "en";
  env.entry = false;
  env.codes = [];
  env.rootRows = [];
  env.reservedFastCode = null;
  env.tables = [];
  env.writes = 0;
});

describe("Register PIN form plan (Ralf, Dec 8)", () => {
  it("blank Root Account: own Root, FSBO or Adpro; entered: Derivative", () => {
    expect(registerLevelFor("", null)).toBeNull();
    expect(registerLevelFor("", "broker")).toBe("broker");
    expect(registerLevelFor("", "fsbo")).toBe("fsbo");
    expect(registerLevelFor("", "agent")).toBeNull();
    expect(registerLevelFor("ns01", "broker")).toBe("agent");
    expect(registerLevelFor("ns01", null)).toBe("agent");
  });

  it("normalizes a Root Account FAST Code or Mapsite address", () => {
    expect(normalizeRootAccountInput(" NS01 ")).toBe("ns01");
    expect(normalizeRootAccountInput("https://tsplits.com/NS01/")).toBe("ns01");
    expect(normalizeRootAccountInput("www.tsplits.com/ab12")).toBe("ab12");
    expect(normalizeRootAccountInput(42)).toBe("");
  });

  it("round-trips the cookie and rejects inconsistent or unsafe values", () => {
    const own = { level: "broker", fastCode: "ns02", rootAccount: null } as const;
    const derivative = { level: "agent", fastCode: "jd01", rootAccount: "ns01" } as const;
    expect(parseRegisterPlan(serializeRegisterPlan(own))).toEqual(own);
    expect(parseRegisterPlan(encodeURIComponent(serializeRegisterPlan(derivative)))).toEqual(derivative);
    for (const bad of [
      "agent.jd01.",
      "broker.ns02.ns01",
      "root.ns02.",
      "broker.n1.",
      "broker.ns02.<script>",
      "broker.ns02",
      "",
      undefined,
    ]) {
      expect(parseRegisterPlan(bad)).toBeNull();
    }
    const cookie = registerPlanCookieString(derivative, true);
    expect(cookie).toContain("tsplits_register_plan=agent.jd01.ns01");
    expect(cookie).toContain("SameSite=Lax");
    expect(cookie).toContain("Secure");
    expect(cookie).not.toContain("HttpOnly");
  });

  it("checkout pages show the plan on their own level and on the PIN step", () => {
    const plan = { level: "fsbo", fastCode: "ns01", rootAccount: null } as const;
    expect(registerPlanForCheckout(plan, "fsbo")).toEqual(plan);
    expect(registerPlanForCheckout(plan, "pin")).toEqual(plan);
    expect(registerPlanForCheckout(plan, "broker")).toBeNull();
    expect(registerPlanForCheckout(plan, "teb")).toBeNull();
    expect(registerPlanForCheckout(null, "pin")).toBeNull();
  });

  it("an existing FAST Code goes straight to the PIN step and names no Root Account", () => {
    const existing = { level: "existing", fastCode: "ns01", rootAccount: null } as const;
    expect(parseRegisterPlan(serializeRegisterPlan(existing))).toEqual(existing);
    expect(parseRegisterPlan("existing.ns01.ns02")).toBeNull();
    expect(parseRegisterPlan("existing.n1.")).toBeNull();
    expect(registerPlanForCheckout(existing, "pin")).toEqual(existing);
    expect(registerPlanForCheckout(existing, "broker")).toBeNull();
  });
});

describe("Register PIN form initials check (read-only)", () => {
  it("assigns the next free FAST Code (NS01, or NS02 if taken)", async () => {
    let res = await checkRegisterPinAction({ firstName: "Nicole", lastName: "Schindler" });
    expect(res).toMatchObject({ ok: true, requested: "ns01", fastCode: "ns01", available: true, rootAccount: null });
    env.codes = ["ns01"];
    res = await checkRegisterPinAction({ firstName: "Nicole", lastName: "Schindler" });
    expect(res).toMatchObject({ ok: true, requested: "ns01", fastCode: "ns02", available: false });
    expect(env.writes).toBe(0);
  });

  it("checks an entered Root Account and never writes", async () => {
    env.codes = [];
    let res = await checkRegisterPinAction({ firstName: "Jo", lastName: "Doe", rootAccount: "NS01" });
    expect(res).toEqual({ ok: false, error: "rootNotFound" });
    env.rootRows = [{ id: "m1" }];
    res = await checkRegisterPinAction({ firstName: "Jo", lastName: "Doe", rootAccount: "tsplits.com/NS01" });
    expect(res).toMatchObject({ ok: true, fastCode: "jd01", rootAccount: "ns01" });
    expect(await checkRegisterPinAction({ firstName: "Jo", lastName: "Doe", rootAccount: "a,b" })).toEqual({
      ok: false,
      error: "rootAccount",
    });
    expect(await checkRegisterPinAction({ firstName: "", lastName: "Doe" })).toEqual({ ok: false, error: "name" });
    expect(env.tables.every((t) => t === "mapsites")).toBe(true);
    expect(env.writes).toBe(0);
    const source = readFileSync(resolve("app/register/pin-form-actions.ts"), "utf8");
    expect(source).not.toMatch(/\.(insert|update|upsert|delete)\(/);
  });
});

describe("Register existing FAST Code (read-only lookup)", () => {
  it("only looks the code up: nothing is generated or written", async () => {
    expect(await checkExistingFastCodeAction({ fastCode: "" })).toEqual({ ok: false, error: "fastCode" });
    expect(await checkExistingFastCodeAction({ fastCode: "a,b" })).toEqual({ ok: false, error: "fastCode" });
    expect(await checkExistingFastCodeAction({ fastCode: "ns1" })).toEqual({ ok: false, error: "fastCode" });
    expect(await checkExistingFastCodeAction({ fastCode: "NS01" })).toEqual({ ok: false, error: "fastCodeNotFound" });
    env.rootRows = [{ id: "m1" }];
    expect(await checkExistingFastCodeAction({ fastCode: " NS01 " })).toEqual({ ok: true, fastCode: "ns01" });
    expect(await checkExistingFastCodeAction({ fastCode: "tsplits.com/ns01" })).toEqual({ ok: true, fastCode: "ns01" });
    env.rootRows = [];
    env.reservedFastCode = { code: "ns01", type: "auto_teb", mapsite_id: null };
    expect(await checkExistingFastCodeAction({ fastCode: "NS01" })).toEqual({ ok: true, fastCode: "ns01" });
    expect(env.tables.every((t) => t === "mapsites" || t === "fast_codes")).toBe(true);
    expect(env.writes).toBe(0);
  });
});

describe("Register landing (Ralf, Dec 11)", () => {
  it("is a clean page: Register account or place a PIN, four plain choices, no form in the page", async () => {
    for (const entry of [false, true]) {
      env.entry = entry;
      const html = await landingHtml();
      // "promote them globally" is a link to the Media Directory (new tab), so compare the text without tags.
      expect(html.replace(/<[^>]+>/g, "")).toContain("Register account, or place a PIN.");
      expect(html.replace(/<[^>]+>/g, "")).toContain("Aisha and her team will promote them globally.");
      expect(html.replace(/<[^>]+>/g, "")).toContain("The platform can make your in-house advertising revenue producing by setting up TVA and TTV options.");
      expect(html).toMatch(/<a href="\/talisu\/media-directory" target="_blank" rel="noopener noreferrer"[^>]*>promote them globally<\/a>/);
      const title = html.match(/data-testid="talisu-register-landing-title"[\s\S]*?<\/h1>/)?.[0] ?? "";
      expect(title).toContain("<ul");
      expect(title.match(/<li[\s>]/g)).toHaveLength(3);
      expect(title).toContain(">Register account, or place a PIN.</li>");
      expect(title).toContain(">promote them globally</a>.</li>");
      expect(title).toContain(
        ">The platform can make your in-house advertising revenue producing by setting up TVA and TTV options.</li>",
      );
      expect(html).toContain("What would you like to register?");
      expect(html).toContain("Aisha C., GEB*");
      expect(html).not.toContain("* Global Exposure Bot");
      expect(html).not.toContain('data-testid="talisu-register-aisha-footnote"');
      const order = [...html.matchAll(/data-testid="register-action-(\w+)"/g)].map((m) => m[1]);
      expect(order).toEqual(["pin", "teb", "tva", "ttv"]);
      expect(html).toContain("Register Account");
      expect(html).toContain('data-testid="register-root-account"');
      expect(html).not.toContain("TEB, TVA and TTV are PIN upgrades.");
      // The PIN form, its level buttons and the account question open only as a pop-up.
      for (const gone of [
        'data-testid="register-pin-form"',
        'data-testid="register-pin-root"',
        'data-testid="register-pin-check"',
        'data-testid="register-pin-submit"',
        'data-testid="register-level-',
        'data-testid="register-modal"',
        "Assign to which",
        "Register the Account",
        "register-fast-code-entry",
        "/register/fast-code",
      ]) {
        expect(html).not.toContain(gone);
      }
      expect(html).not.toContain("Register your Mapsite with Tsplits");
      // The slide-out panel is no longer linked from the page.
      expect(html).not.toContain('data-testid="register-levels-drawer"');
      expect(html).not.toContain("About these account levels");
      expect(html).not.toContain("$7/week");
      expect(html).not.toContain("$200 TVA promotion + $50/month");
      expect(html).not.toContain("$500 TTV promotion + $100/month");
      expect(html).not.toContain("Fees:");
    }
  });

  it("the pop-up holds the PIN form with the existing and new FAST Code paths", () => {
    const ui = readFileSync(resolve("components/talisu/RegisterActions.tsx"), "utf8");
    expect(ui).toContain('role="dialog"');
    expect(ui).toContain('aria-modal="true"');
    expect(ui).toContain('data-testid="register-modal"');
    expect(ui).toContain("form.pathLabel");
    expect(ui).toContain("form.haveCode");
    expect(ui).toContain("form.isNew");
    expect(ui).toContain("checkExistingFastCodeAction(");
    expect(ui).toContain("checkRegisterPinAction(");
    // The initials check and the new-code form belong to the new-person path only.
    const newPath = ui.indexOf('path === "new"');
    expect(ui.indexOf('data-testid="register-pin-check"')).toBeGreaterThan(newPath);
    expect(ui.indexOf('data-testid="register-pin-root"')).toBeGreaterThan(newPath);
    expect(ui.indexOf('data-testid="register-pin-existing-code"')).toBeLessThan(newPath);
    expect(ui).toContain('setModal("pin")');
    expect(ui).not.toContain("isPublicPinTebCheckout");
    expect(ui).not.toContain("mysamcart");
  });

  it("I'm new: 'What best describes you?' level choices come first; only a Derivative names a Root Account (Ralf, Dec 13)", () => {
    const ui = readFileSync(resolve("components/talisu/RegisterActions.tsx"), "utf8");
    expect(ui).toContain('data-testid={`register-level-${id}`}');
    expect(ui).toContain('data-testid="register-pin-level"');
    expect(ui).toContain("form.levelLabel");
    expect(ui).toContain("REGISTER_ACCOUNT_LEVELS.map");
    expect(ui.indexOf('data-testid="register-pin-level"')).toBeGreaterThan(ui.indexOf('path === "new"'));
    expect(ui.indexOf('data-testid="register-pin-level"')).toBeLessThan(ui.indexOf('data-testid="register-pin-root-field"'));
    expect(ui).toContain("{isDerivative ? (");
    // The slide-out panel stays out of the pop-up.
    for (const gone of ['data-testid="register-levels-open"', "form.levelsAbout", "RegisterAccountLevelsDrawer"]) {
      expect(ui).not.toContain(gone);
    }
    expect(en.talisu.register.pinForm.levelLabel).toBe("What best describes you?");
    expect(de.talisu.register.pinForm.levelLabel).toBe("Was beschreibt Sie am besten?");
    expect(en.talisu.register.pinForm.pathLabel).toBe("Do you already have a FAST Code?");
    expect(registerLevelFor("", "broker")).toBe("broker");
    expect(registerLevelFor("ns01", "broker")).toBe("agent");
    // The panel component itself is kept in the code.
    expect(readFileSync(resolve("components/talisu/RegisterAccountLevelsDrawer.tsx"), "utf8")).toContain(
      "register-levels-drawer",
    );
  });

  it("English and German copy for the pop-up", async () => {
    expect(en.talisu.register.pinForm.rootLabel).toBe("Assign to a Root account");
    expect(de.talisu.register.pinForm.rootLabel).toBe("Einem Root-Konto zuordnen");
    expect(en.talisu.register.pinForm.haveCode).toBe("I have a FAST Code");
    expect(de.talisu.register.pinForm.haveCode).not.toBe(en.talisu.register.pinForm.haveCode);
    env.locale = "de";
    const html = await landingHtml();
    expect(html).toContain("Konto registrieren oder einen PIN setzen.");
    const title = html.match(/data-testid="talisu-register-landing-title"[\s\S]*?<\/h1>/)?.[0] ?? "";
    expect(title).toContain("<ul");
    expect(title.match(/<li[\s>]/g)).toHaveLength(3);
    expect(title).toContain(">Konto registrieren oder einen PIN setzen.</li>");
    expect(title).toContain(">bewerben sie weltweit</a>.</li>");
    expect(title).toContain(
      ">Die Plattform kann Ihre interne Werbung umsatzwirksam machen, indem TVA- und TTV-Optionen eingerichtet werden.</li>",
    );
    expect(html).toContain("Was möchten Sie registrieren?");
    expect(html).toContain("Konto registrieren");
    expect(html).not.toContain("* Bot für globale Sichtbarkeit");
    expect(html).toContain("Aisha C., GEB*");
    expect(html).not.toContain("TEB, TVA und TTV sind PIN-Upgrades.");
    expect(html).not.toContain("Welchem Root Account zuordnen");
  });

  it("side panel explains the levels with Terms of Service summaries", () => {
    const legal = readFileSync(resolve("lib/talisu/pmc-legal.ts"), "utf8").toLowerCase();
    const panel = en.talisu.register.pinForm.levelsPanel;
    expect(panel.levels.map((l) => l.id)).toEqual(["broker", "agent", "fsbo", "adpro"]);
    for (const level of panel.levels) {
      expect(legal).toContain(level.title.toLowerCase());
      for (const item of level.items) {
        const core = item.replace(/^(Fees|Reward): /, "").replace(/\.$/, "").toLowerCase();
        expect(legal).toContain(core);
      }
    }
    expect(legal).toContain(panel.note.replace(/\.$/, "").toLowerCase());
    expect(de.talisu.register.pinForm.levelsPanel.levels.map((l) => l.title)).toEqual(panel.levels.map((l) => l.title));
  });

  it("copy rules: EN and DE, no em-dashes, no dev notes, trademarks right", () => {
    const all = [
      ...strings(en.talisu.register.pinForm),
      ...strings(de.talisu.register.pinForm),
      en.talisu.register.adviserTitle,
      de.talisu.register.adviserTitle,
      en.talisu.register.actions.label,
      de.talisu.register.actions.label,
      ...strings(en.talisu.register.actions.upgrades),
      ...strings(de.talisu.register.actions.upgrades),
      en.talisu.register.actions.upgradesLabel,
      de.talisu.register.actions.upgradesLabel,
    ];
    expect(all.length).toBeGreaterThan(100);
    for (const text of all) {
      expect(text).not.toMatch(/\u2014/);
      expect(text).not.toMatch(/PLACEHOLDER|TODO|TBD/);
      expect(text).not.toMatch(/FAST Code™|Mapsite™|PIN™/);
      expect(text).not.toMatch(/Tsplits(?!™)/);
    }
    expect(strings(de.talisu.register.pinForm).join("|")).not.toBe(strings(en.talisu.register.pinForm).join("|"));
  });

  it("the checkout carries the plan to the PIN step and keeps the agent-code gate", () => {
    const checkout = readFileSync(resolve("components/talisu/RegisterProductCheckout.tsx"), "utf8");
    expect(checkout).toContain("REGISTER_PLAN_COOKIE");
    expect(checkout).toContain('data-testid="register-checkout-plan"');
    expect(checkout).toContain("REGISTER_PIN_PATH");
    expect(checkout.indexOf("hasCheckoutAccess()")).toBeLessThan(checkout.indexOf("REGISTER_PLAN_COOKIE)"));
    const ui = readFileSync(resolve("components/talisu/RegisterActions.tsx"), "utf8");
    expect(ui).toContain("writeRegisterPlanCookie(");
    expect(ui).toContain("registerAccountCheckoutPath(level)");
    expect(ui).toContain("redeemRegisterEntryAction(");
  });
});
