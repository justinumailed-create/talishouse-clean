import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import type { ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

// Oct 31 contract bug: the Service Agreement showed one signer's completed
// contract (banner with their name) to anyone whose browser resolved the same
// FAST Code, and sent visitors without a FAST Code away. Each visitor now gets
// their own blank contract; only the signer's own browser sees the banner.
const env = vi.hoisted(() => ({
  signedCookieId: null as string | null,
  visitorFastCode: null as string | null,
  claimed: new Set<string>(),
  agent: null as { id: string; name: string } | null,
  records: new Map<string, { id: string; fastCode: string; signerName: string; signedAt: string }>(),
  recorded: [] as unknown[],
  setCookie: vi.fn(),
}));

vi.mock("@/lib/i18n/server", () => ({ getLocale: async () => "en" }));
vi.mock("next/headers", () => ({
  headers: async () => ({ get: () => null }),
  cookies: async () => ({
    get: (name: string) => {
      if (name === "talis_contract_signed" && env.signedCookieId) return { name, value: `signed:${env.signedCookieId}` };
      if (name === "talis_contract_agent" && env.agent) return { name, value: `agent:${env.agent.id}` };
      return undefined;
    },
    set: env.setCookie,
    delete: vi.fn(),
  }),
}));
vi.mock("@/lib/talisu/pmc-gate", () => ({
  PMC_CLAIM_START: "/talispros/demo-mapsite",
  findClaimedMapSite: async (code: string | null | undefined) => {
    const c = code?.trim().toLowerCase();
    return c && env.claimed.has(c) ? { id: `m-${c}`, fastCode: c } : null;
  },
  resolveVisitorFastCode: async (explicit?: string | null) => explicit || env.visitorFastCode,
}));
vi.mock("@/lib/mapsite-edit-auth", () => ({
  getMapSiteOwnerSession: async () => env.visitorFastCode,
  getRegisteredMapSiteFastCode: async () => null,
}));
vi.mock("@/lib/talispros/mapsite-contract-service", () => ({
  CONTRACT_AGENT_COOKIE: "talis_contract_agent",
  CONTRACT_AGENT_COOKIE_MAX_AGE: 1,
  CONTRACT_SIGNED_COOKIE: "talis_contract_signed",
  CONTRACT_SIGNED_COOKIE_MAX_AGE: 1,
  verifyCookieValue: (scope: string, v?: string) => (v?.startsWith(`${scope}:`) ? v.slice(scope.length + 1) : null),
  signCookieValue: (scope: string, id: string) => `${scope}:${id}`,
  getContractAgentById: async () => env.agent,
  getSignedContractById: async (id: string) => env.records.get(id) ?? null,
  getSignedContractForFastCode: async (code: string) =>
    [...env.records.values()].find((r) => r.fastCode === code?.toLowerCase()) ?? null,
  getLatestSignedContractForAgentCode: async () => null,
  redeemAgentContractCode: vi.fn(),
  recordServiceAgreementSignature: async (input: unknown) => {
    env.recorded.push(input);
    return { id: "new-record" };
  },
}));
vi.mock("@/components/talisu/pmc/ContractClient", () => ({
  ContractUnlockForm: () => <div data-testid="stub-unlock" />,
}));
vi.mock("@/components/talisu/pmc/ContractSession", () => ({
  ContractSession: ({ fastCode }: { fastCode: string | null }) => <div data-testid="stub-session" data-fast-code={fastCode ?? ""} />,
}));
vi.mock("@/components/talisu/pmc/ContractSigner", () => ({
  ContractSigner: ({ fastCode }: { fastCode: string | null }) => (
    <div data-testid="stub-sign" data-fast-code={fastCode ?? ""} />
  ),
}));

import PmcContractPage from "../app/talisu/contract/page";
import { signPmcContractAction } from "../app/talisu/contract/actions";

const render = async (params: Record<string, string> = {}) =>
  renderToStaticMarkup((await PmcContractPage({ searchParams: Promise.resolve(params) })) as ReactElement);

const SIGNED = { id: "rec-1", fastCode: "zz9test", signerName: "Signer One", signedAt: "2026-10-20T10:00:00Z" };

describe("Service Agreement is per signer", () => {
  beforeEach(() => {
    env.signedCookieId = null;
    env.visitorFastCode = null;
    env.claimed = new Set(["zz9test", "yy8test"]);
    env.agent = null;
    env.records = new Map([[SIGNED.id, SIGNED]]);
    env.recorded = [];
    env.setCookie.mockClear();
  });

  it("a fresh logged-out visitor gets the blank agreement (no redirect, no banner)", async () => {
    const html = await render();
    expect(html).toContain('data-testid="stub-session"');
    expect(html).not.toContain("Signer One");
    expect(html).not.toContain("Tsplits Inc.: Global Digital Media Marketing Agreement");
    expect(html).not.toContain("Step 3 · Contract");
    expect(html).not.toContain("pmc-legal-footer");
    expect(html).not.toContain("You are here — Tsplits™ serves Canada (CAD).");
    expect(html).not.toContain("TalisALL PMC · promote – manage – cooperate");
    // An old unlock cookie no longer opens the agreement: every visit starts a
    // new signing session at the code gate (Arun, Dec 13).
    env.agent = { id: "a1", name: "Agent" };
    const gated = await render();
    expect(gated).toContain('data-testid="stub-session" data-fast-code=""');
    expect(gated).not.toContain('data-testid="stub-sign"');
  });

  it("signs inside the agreement: no left rail, no agent pill, no FAST Code or business fields", () => {
    const page = readFileSync(resolve("app/talisu/contract/page.tsx"), "utf8");
    const client = readFileSync(resolve("components/talisu/pmc/ContractClient.tsx"), "utf8");
    const signer = readFileSync(resolve("components/talisu/pmc/ContractSigner.tsx"), "utf8");
    expect(page).not.toContain("lg:grid-cols-[minmax(0,1fr)_minmax(0,4fr)]");
    expect(page).not.toContain("ContractSignFields");
    expect(page).not.toContain("ContractSignActions");
    expect(page).toContain("<ContractSession");
    for (const gone of ["authorisedBy", "changeAgent", "pmc-contract-fastcode", "t.business", "t.representative", "t.fastCode"]) {
      expect(client).not.toContain(gone);
      expect(signer).not.toContain(gone);
    }
    expect(signer).toContain("data-sign-tag");
    expect(signer).toContain("signPmcContractAction");
    expect(signer).toContain('testId="pmc-adopt-modal"');
    expect(signer).toContain('testId="pmc-finish-modal"');
    expect(signer).toContain('data-testid="pmc-contract-submit"');
    expect(signer).toContain("t.notABrokerage");
    expect(signer).toContain("t.consent");
  });

  it("someone else with the same FAST Code (owner cookie or link) does not see the signer's banner", async () => {
    env.visitorFastCode = "zz9test";
    env.agent = { id: "a1", name: "Agent" };
    for (const html of [await render(), await render({ fastCode: "zz9test" })]) {
      expect(html).not.toContain("Signer One");
      expect(html).toContain('data-testid="stub-session" data-fast-code="zz9test"');
    }
  });

  it("a browser holding the old 90-day signed cookie still gets the code gate, never the banner", async () => {
    env.signedCookieId = SIGNED.id;
    for (const html of [await render(), await render({ fastCode: "zz9test" }), await render({ new: "1" })]) {
      expect(html).not.toContain("Signer One");
      expect(html).not.toContain('data-testid="pmc-contract-signed-banner"');
      expect(html).toContain('data-testid="stub-session"');
    }
    const page = readFileSync(resolve("app/talisu/contract/page.tsx"), "utf8");
    expect(page).not.toContain("readSignedContractId");
    expect(page).not.toContain("resolveVisitorFastCode");
  });

  it("signing records a new contract for a new signer and never touches the existing one", async () => {
    env.agent = { id: "a1", name: "Agent" };
    const input = {
      signerName: "New Signer",
      signerBusiness: "",
      signerEmail: "",
      fastCode: "ZZ9TEST",
      signatureType: "typed" as const,
      signatureText: "New Signer",
      signatureImage: null,
      notABrokerage: true,
      consent: true,
    };
    expect(await signPmcContractAction({ ...input, notABrokerage: false, unlockToken: "sign-session:a1" })).toEqual({
      ok: false,
      error: "needBrokerageAck",
    });
    const res = await signPmcContractAction({ ...input, unlockToken: "sign-session:a1" });
    expect(res.ok).toBe(true);
    expect(env.recorded).toHaveLength(1);
    const stored = env.recorded[0] as { contractText?: string };
    expect(stored.contractText).toContain("I acknowledge that Tsplits™ is not a brokerage.");
    expect(stored.contractText).toContain("Agreement version:");
    expect(env.records.get(SIGNED.id)).toEqual(SIGNED);
    // No browser "signed" cookie is written any more (Arun, Dec 13).
    expect(env.setCookie).not.toHaveBeenCalledWith("talis_contract_signed", expect.anything(), expect.anything());
    expect(env.setCookie).toHaveBeenCalledWith("talisu_reg_entry", "reg-entry:a1", expect.anything());

    // Unclaimed FAST Codes are still refused server-side.
    env.signedCookieId = null;
    expect(await signPmcContractAction({ ...input, fastCode: "NOPE00" })).toEqual({ ok: false, error: "needFastCode" });
  });

  it("signing needs no FAST Code: records against the agent only and keeps the filled fields", async () => {
    env.agent = { id: "a1", name: "Agent" };
    const res = await signPmcContractAction({
      unlockToken: "sign-session:a1",
      signerName: "Jordan Meyer",
      signerBusiness: "Maple Grove Holdings",
      signerEmail: "",
      fastCode: null,
      signatureType: "typed",
      signatureText: "Jordan Meyer",
      signatureImage: null,
      notABrokerage: true,
      consent: true,
      fields: {
        effectiveDate: "December 12, 2026",
        clientName: "Maple Grove Holdings",
        clientAddress: "12 Harbour Street, Halifax",
        property: "Lot 4, Cabot Trail",
        initials: "JM",
      },
    });
    expect(res).toEqual({ ok: true, href: "/register" });
    const stored = env.recorded[0] as { fastCode: string | null; mapsiteId: string | null; contractText: string; signerBusiness: string };
    expect(stored.fastCode).toBeNull();
    expect(stored.mapsiteId).toBeNull();
    expect(stored.signerBusiness).toBe("Maple Grove Holdings");
    expect(stored.contractText).toContain("Completed by the Client:");
    expect(stored.contractText).toContain("Client / Property Owner address: 12 Harbour Street, Halifax");
    expect(stored.contractText).toContain("Client initials: JM");
    expect(env.setCookie).not.toHaveBeenCalledWith("talis_contract_signed", expect.anything(), expect.anything());
  });

  it("a locked browser (no agent code) cannot sign", async () => {
    env.agent = null;
    expect(
      await signPmcContractAction({
        signerName: "Jordan Meyer",
        signatureType: "typed",
        signatureText: "Jordan Meyer",
        notABrokerage: true,
        consent: true,
      }),
    ).toEqual({ ok: false, error: "locked" });
    expect(env.recorded).toHaveLength(0);
  });
});

describe("Signing session unlock token (Dec 13)", () => {
  const base = {
    signerName: "Jordan Meyer",
    signerBusiness: "",
    signerEmail: "",
    fastCode: null,
    signatureType: "typed" as const,
    signatureText: "Jordan Meyer",
    signatureImage: null,
    notABrokerage: true,
    consent: true,
  };
  beforeEach(() => {
    env.signedCookieId = null;
    env.visitorFastCode = null;
    env.agent = { id: "a1", name: "Agent" };
    env.recorded = [];
    env.setCookie.mockClear();
  });

  it("refuses to sign without this session's token, even with an old unlock cookie", async () => {
    expect(await signPmcContractAction(base)).toEqual({ ok: false, error: "locked" });
    expect(await signPmcContractAction({ ...base, unlockToken: "agent:a1" })).toEqual({ ok: false, error: "locked" });
    expect(env.recorded).toHaveLength(0);
  });

  it("signs with the session token and gives the signer the Register entry", async () => {
    const res = await signPmcContractAction({ ...base, unlockToken: "sign-session:a1" });
    expect(res).toEqual({ ok: true, href: "/register" });
    expect(env.setCookie).toHaveBeenCalledWith("talisu_reg_entry", "reg-entry:a1", expect.anything());
  });

  it("keeps the unlock in memory only: no storage, and a restored back/forward page ends it", () => {
    const session = readFileSync(resolve("components/talisu/pmc/ContractSession.tsx"), "utf8");
    expect(session).not.toMatch(/localStorage|sessionStorage|document\.cookie/);
    expect(session).toContain("persisted");
    const actions = readFileSync(resolve("app/talisu/contract/actions.ts"), "utf8");
    expect(actions).not.toContain("cookieOpts(CONTRACT_AGENT_COOKIE_MAX_AGE)");
  });
});

describe("Already signed comes from the server records after the code (Dec 13)", () => {
  it("the session shows the green banner only after a valid code, and the unlock returns the record", () => {
    const session = readFileSync(resolve("components/talisu/pmc/ContractSession.tsx"), "utf8");
    expect(session).toContain('data-testid="pmc-contract-signed-banner"');
    expect(session.indexOf("<ContractUnlockForm")).toBeLessThan(session.indexOf("pmc-contract-signed-banner"));
    expect(session).not.toMatch(/document\.cookie|localStorage|sessionStorage/);
    const actions = readFileSync(resolve("app/talisu/contract/actions.ts"), "utf8");
    expect(actions).toContain("getSignedContractForFastCode(fastCode)");
    expect(actions).toContain("getLatestSignedContractForAgentCode(agent.code)");
    expect(actions).not.toContain("CONTRACT_SIGNED_COOKIE");
  });
});
