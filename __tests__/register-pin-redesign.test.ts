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
  tables: [] as string[],
  writes: 0,
}));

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
import { checkRegisterPinAction } from "../app/register/pin-form-actions";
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

describe("Register landing (Ralf, Dec 8)", () => {
  it("starts with Place a PIN and shows the PIN form, not the account buttons or the FAST Code entry", async () => {
    for (const entry of [false, true]) {
      env.entry = entry;
      const html = await landingHtml();
      expect(html).toContain("Place a PIN. Aisha and her team will promote it globally and the platform can be used to make your advertising revenue producing.");
      expect(html).not.toContain("Register your Mapsite with Tsplits");
      expect(html).toContain('data-testid="register-pin-form"');
      expect(html).toContain("Assign to which Root Account");
      const root = html.indexOf('data-testid="register-pin-root"');
      const level = html.indexOf('data-testid="register-pin-level"');
      const submit = html.indexOf('data-testid="register-pin-submit"');
      expect(root).toBeGreaterThan(-1);
      expect(level).toBeGreaterThan(root);
      expect(submit).toBeGreaterThan(level);
      expect(html).toContain(">Register the Account");
      expect(html).toContain('data-testid="register-pin-check"');
      expect(html).toContain('data-testid="register-levels-open"');
      expect(html).toContain('data-testid="register-levels-drawer"');
      expect(html).toContain('data-open="0"');
      expect(html).not.toContain("register-fast-code-entry");
      expect(html).not.toContain("/register/fast-code");
      for (const id of ["broker", "agent", "fsbo", "adpro"]) {
        expect(html).not.toContain(`data-testid="register-action-${id}"`);
        expect(html).toContain(`data-testid="register-level-${id}"`);
      }
      // Blank Root Account: Derivative is off until a Root Account is entered.
      expect(html).toMatch(/disabled=""[^>]*data-testid="register-level-agent"/);
      expect(html).toContain("Leave blank to register your own Root, FSBO or Adpro account with one PIN.");
      expect(html).toContain('data-testid="register-upgrades"');
    }
  });

  it("German copy", async () => {
    env.locale = "de";
    const html = await landingHtml();
    expect(html).toContain("Setzen Sie einen PIN.");
    expect(html).toContain("Welchem Root Account zuordnen");
    expect(html).toContain(">Konto registrieren");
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
