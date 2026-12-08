import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  canOfferDerivativeUpgrade,
  DERIVATIVE_UPGRADE_COPY,
  derivativeUpgradeCompletionSteps,
  derivativeUpgradePath,
  fastCodesAfterUpgrade,
  fill,
  upgradeCheckoutHref,
  validateDerivativeUpgradeInput,
} from "@/lib/talispros/derivative-upgrade";
import { resolveMapSiteDashboardSection } from "@/lib/talispros/mapsite-dashboard-tabs";
import { formatFastCode, getNextFastCodeSequence } from "@/services/fast-code.service";

function strings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (value && typeof value === "object") return Object.values(value).flatMap(strings);
  return [];
}

function shape(value: unknown): unknown {
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, shape(v)]));
  }
  return typeof value;
}

describe("Derivative to Root upgrade (Ralf, Dec 8)", () => {
  it("is offered only to Derivatives", () => {
    expect(canOfferDerivativeUpgrade({ role: "other", rootFastCode: "dc06" })).toBe(true);
    expect(canOfferDerivativeUpgrade({ role: "derivative", rootFastCode: null })).toBe(true);
    expect(canOfferDerivativeUpgrade({ role: "root", rootFastCode: null })).toBe(false);
    expect(canOfferDerivativeUpgrade({ role: "other", rootFastCode: "" })).toBe(false);
  });

  it("keeps two FAST Codes when the Derivative status is kept", () => {
    expect(fastCodesAfterUpgrade({ mode: "keep", derivativeFastCode: "DC05", newFastCode: "dc07" })).toEqual({
      active: ["dc05", "dc07"],
      retired: [],
    });
    expect(derivativeUpgradeCompletionSteps({ mode: "keep", derivativeFastCode: "dc05", rootFastCode: "dc06" })).toEqual([
      { kind: "mark-completed" },
    ]);
  });

  it("keeps only the new FAST Code when the Derivative status is given up", () => {
    expect(fastCodesAfterUpgrade({ mode: "give-up", derivativeFastCode: "dc05", newFastCode: "DC07" })).toEqual({
      active: ["dc07"],
      retired: ["dc05"],
    });
    expect(derivativeUpgradeCompletionSteps({ mode: "give-up", derivativeFastCode: "DC05", rootFastCode: "DC06" })).toEqual([
      { kind: "release-from-root", derivativeFastCode: "dc05", rootFastCode: "dc06" },
      { kind: "retire-fast-code", fastCode: "dc05" },
      { kind: "mark-completed" },
    ]);
  });

  it("validates the choice, market and give-up confirmation", () => {
    const base = { mode: "keep", accountType: "adpro", market: " Punta  Cana ", country: "Dominican Republic" };
    expect(validateDerivativeUpgradeInput(base)).toEqual({
      ok: true,
      value: { mode: "keep", accountType: "adpro", market: "Punta Cana", country: "Dominican Republic" },
    });
    expect(validateDerivativeUpgradeInput({ ...base, mode: "x" })).toEqual({ ok: false, error: "mode" });
    expect(validateDerivativeUpgradeInput({ ...base, accountType: "derivative" })).toEqual({ ok: false, error: "accountType" });
    expect(validateDerivativeUpgradeInput({ ...base, market: " " })).toEqual({ ok: false, error: "market" });
    expect(validateDerivativeUpgradeInput({ ...base, country: "" })).toEqual({ ok: false, error: "country" });
    expect(validateDerivativeUpgradeInput({ ...base, mode: "give-up" })).toEqual({ ok: false, error: "confirm" });
    expect(validateDerivativeUpgradeInput({ ...base, mode: "give-up", confirmGiveUp: true }).ok).toBe(true);
  });

  it("routes each account level to the existing Register checkout", () => {
    expect(upgradeCheckoutHref("root")).toBe("/register/broker");
    expect(upgradeCheckoutHref("adpro")).toBe("/register/adpro");
    expect(upgradeCheckoutHref("fsbo")).toBe("/register/fsbo");
    expect(derivativeUpgradePath(" DC05 ")).toBe("/talispros/mapsites/dc05/upgrade");
  });

  it("assigns the second FAST Code from the owner's initials, next free number", () => {
    const existing = ["dc01", "dc02", "dc03", "dc04", "dc05", "dc06"];
    expect(formatFastCode("dc", getNextFastCodeSequence("dc", existing))).toBe("dc07");
  });

  it("opens the Upgrade tab only for Derivatives", () => {
    expect(resolveMapSiteDashboardSection("upgrade", false, { allowUpgrade: true })).toBe("upgrade");
    expect(resolveMapSiteDashboardSection("upgrade", false)).toBe("pins");
    expect(resolveMapSiteDashboardSection("links", false, { allowUpgrade: true })).toBe("links");
  });

  it("has matching EN and DE copy with no em-dashes or dev notes", () => {
    expect(shape(DERIVATIVE_UPGRADE_COPY.de)).toEqual(shape(DERIVATIVE_UPGRADE_COPY.en));
    for (const text of [...strings(DERIVATIVE_UPGRADE_COPY.en), ...strings(DERIVATIVE_UPGRADE_COPY.de)]) {
      expect(text).not.toMatch(/\u2014/);
      expect(text).not.toMatch(/TODO|PLACEHOLDER|TBD|lorem/i);
      expect(text).not.toMatch(/Tsplits(?!™)/);
    }
    expect(fill(DERIVATIVE_UPGRADE_COPY.en.giveUpBody, { root: "DC06", code: "DC05" })).toContain("DC05");
  });

  it("keeps the upgrade UI free of em-dashes", () => {
    for (const file of [
      "components/talispros/mapsite/DerivativeUpgradeForm.tsx",
      "components/talispros/mapsite/MapSiteUpgradeToRootPanel.tsx",
      "app/talispros/mapsites/[fastCode]/upgrade/page.tsx",
    ]) {
      expect(readFileSync(join(process.cwd(), file), "utf8")).not.toMatch(/\u2014/);
    }
  });
});
