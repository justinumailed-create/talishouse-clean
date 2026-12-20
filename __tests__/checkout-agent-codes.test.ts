import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  CHECKOUT_AGENT_CODES,
  isCheckoutAgentCode,
  normalizeCheckoutAgentCode,
  publicAgentFollowUp,
  publicAgentGrantId,
} from "../lib/talisu/checkout-codes";

describe("checkout agent codes", () => {
  it("allows exactly the memorable names plus demo", () => {
    expect([...CHECKOUT_AGENT_CODES]).toEqual([
      "aritri",
      "enanko",
      "ralf",
      "arun",
      "demo",
      "websterr",
      "aishaa",
    ]);
  });

  it("matches case-insensitively and trims surrounding spaces", () => {
    for (const code of ["aritri", "  Aritri", "ENANKO", " ralf ", "Arun", "DeMo", "Websterr", "Aishaa"]) {
      expect(isCheckoutAgentCode(code)).toBe(true);
    }
    expect(publicAgentFollowUp("Websterr")).toBe("Ralf");
    expect(publicAgentFollowUp("Aishaa")).toBe("Jonathan");
    expect(publicAgentGrantId("  aIsHaA ")).toBe("c0de0000-0000-4000-8000-0000000000b2");
    expect(publicAgentGrantId(" websterr")).toBe("c0de0000-0000-4000-8000-0000000000b1");
    const gate = readFileSync(resolve("lib/talispros/mapsite-contract-service.ts"), "utf8");
    const page = readFileSync(resolve("app/talisu/contract/page.tsx"), "utf8");
    expect(gate.indexOf("publicAgentGrantId")).toBeLessThan(gate.indexOf('return { error: "notReady" }'));
    // The code gate and the signing view live in ContractSession; the unlock is
    // held in memory only, so no cookie opens the signing view (Dec 13).
    expect(page).toContain("<ContractSession");
    expect(page).not.toContain("readUnlockedContractAgent");
    const session = readFileSync(resolve("components/talisu/pmc/ContractSession.tsx"), "utf8");
    expect(session.indexOf("<ContractUnlockForm")).toBeLessThan(session.indexOf("<ContractSigner"));
    expect(publicAgentFollowUp("ralf")).toBe(null);
    expect(normalizeCheckoutAgentCode("  Ralf\n")).toBe("ralf");
  });

  it("rejects anything outside the list", () => {
    for (const code of ["", "   ", "jonathan", "webster", "aisha", "en anko", "demo1", "not-a-code", null, 3]) {
      expect(isCheckoutAgentCode(code)).toBe(false);
    }
  });

  it("checks the allowlist in the checkout action, and still redirects without a code", () => {
    const gate = readFileSync(resolve("lib/talispros/prospect-gate-server.ts"), "utf8");
    const start = gate.indexOf("export async function acceptAgentGateSecret");
    const body = gate.slice(start, gate.indexOf("export async function acceptGlobalAdminPassword"));
    expect(body).toContain("isCheckoutAgentCode(code)");
    expect(body).not.toContain("acceptSecret(");
    const page = readFileSync(resolve("components/talisu/RegisterProductCheckout.tsx"), "utf8");
    expect(page).toContain('redirect(`/register?locked=code&product=${product}`)');
    expect(page).toContain("hasCheckoutAccess()");
    expect(page).not.toContain("isPublicPinTebCheckout");
    expect(page.indexOf("hasCheckoutAccess()")).toBeLessThan(page.indexOf("<SamCartWebCheckout"));
  });
});
