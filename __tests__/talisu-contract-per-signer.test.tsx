import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import type { ReactElement, ReactNode } from "react";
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
vi.mock("@/lib/talispros/mapsite-contract-service", () => ({
  CONTRACT_AGENT_COOKIE: "talis_contract_agent",
  CONTRACT_AGENT_COOKIE_MAX_AGE: 1,
  CONTRACT_SIGNED_COOKIE: "talis_contract_signed",
  CONTRACT_SIGNED_COOKIE_MAX_AGE: 1,
  verifyCookieValue: (scope: string, v?: string) => (v?.startsWith(`${scope}:`) ? v.slice(scope.length + 1) : null),
  signCookieValue: (scope: string, id: string) => `${scope}:${id}`,
  getContractAgentById: async () => env.agent,
  getSignedContractById: async (id: string) => env.records.get(id) ?? null,
  redeemAgentContractCode: vi.fn(),
  recordServiceAgreementSignature: async (input: unknown) => {
    env.recorded.push(input);
    return { id: "new-record" };
  },
}));
vi.mock("@/components/talisu/pmc/ContractClient", () => ({
  ContractUnlockForm: () => <div data-testid="stub-unlock" />,
  ContractSignForm: ({
    fastCode,
    children,
  }: {
    fastCode: string | null;
    children?: ReactNode;
  }) => (
    <div data-testid="stub-sign" data-fast-code={fastCode ?? ""}>
      {children}
    </div>
  ),
  ContractSignFields: () => <div data-testid="stub-sign-fields" />,
  ContractSignActions: () => <div data-testid="stub-sign-actions" />,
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
    expect(html).toContain('data-testid="stub-unlock"');
    expect(html).not.toContain("Signer One");
    expect(html).not.toContain("Tsplits Inc.: Global Digital Media Marketing Agreement");
    expect(html).not.toContain("Step 3 · Contract");
    expect(html).not.toContain("pmc-legal-footer");
    expect(html).not.toContain("You are here — Tsplits™ serves Canada (CAD).");
    expect(html).not.toContain("TalisALL PMC · promote – manage – cooperate");
    env.agent = { id: "a1", name: "Agent" };
    const signable = await render();
    expect(signable).toContain('data-testid="stub-sign" data-fast-code=""');
    expect(signable).toContain('data-testid="pmc-contract-document"');
    expect(signable.indexOf('data-testid="pmc-contract-document"')).toBeLessThan(
      signable.indexOf('data-testid="stub-sign-actions"'),
    );
  });

  it("puts the fill-in rail on the left and the acknowledgements under the agreement", () => {
    const page = readFileSync(resolve("app/talisu/contract/page.tsx"), "utf8");
    const client = readFileSync(resolve("components/talisu/pmc/ContractClient.tsx"), "utf8");
    expect(page).toContain("lg:grid-cols-[minmax(0,1fr)_minmax(0,4fr)]");
    expect(page.indexOf("<ContractSignFields")).toBeGreaterThan(page.indexOf("pmc-contract-document"));
    expect(page.indexOf("<ContractSignActions")).toBeGreaterThan(page.indexOf("pmc-contract-scroll"));
    expect(page.indexOf("<ContractSignActions")).toBeLessThan(page.indexOf("<ContractSignFields"));
    const fields = client.slice(
      client.indexOf("export function ContractSignFields"),
      client.indexOf("export function ContractSignActions"),
    );
    const actions = client.slice(client.indexOf("export function ContractSignActions"));
    expect(fields).toContain('data-testid="pmc-contract-sign"');
    expect(fields).not.toContain("pmc-contract-brokerage-ack");
    expect(fields).not.toContain("t.submit");
    expect(fields).toContain("pmc-contract-fastcode");
    expect(actions).toContain('data-testid="pmc-contract-brokerage-ack"');
    expect(actions).toContain("t.notABrokerage");
    expect(actions).toContain("t.consent");
    expect(actions).toContain("t.submit");
    expect(actions).not.toContain('data-testid="pmc-contract-sign"');
  });

  it("someone else with the same FAST Code (owner cookie or link) does not see the signer's banner", async () => {
    env.visitorFastCode = "zz9test";
    env.agent = { id: "a1", name: "Agent" };
    for (const html of [await render(), await render({ fastCode: "zz9test" })]) {
      expect(html).not.toContain("Signer One");
      expect(html).toContain('data-testid="stub-sign" data-fast-code="zz9test"');
    }
  });

  it("only the signer's own browser sees the completed contract, and can start a new one", async () => {
    env.signedCookieId = SIGNED.id;
    const html = await render();
    expect(html).toContain("Signer One");
    expect(html).toContain('data-testid="pmc-contract-new"');
    expect(await render({ fastCode: "yy8test" })).not.toContain("Signer One");
    expect(await render({ new: "1" })).not.toContain("Signer One");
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
    expect(await signPmcContractAction({ ...input, notABrokerage: false })).toEqual({
      ok: false,
      error: "needBrokerageAck",
    });
    const res = await signPmcContractAction(input);
    expect(res.ok).toBe(true);
    expect(env.recorded).toHaveLength(1);
    const stored = env.recorded[0] as { contractText?: string };
    expect(stored.contractText).toContain("I acknowledge that Tsplits™ is not a brokerage.");
    expect(stored.contractText).toContain("Agreement version:");
    expect(env.records.get(SIGNED.id)).toEqual(SIGNED);
    expect(env.setCookie).toHaveBeenCalledWith("talis_contract_signed", "signed:new-record", expect.anything());

    // The signer's own browser re-submitting just continues (no duplicate).
    env.recorded = [];
    env.signedCookieId = SIGNED.id;
    expect((await signPmcContractAction(input)).ok).toBe(true);
    expect(env.recorded).toHaveLength(0);

    // Unclaimed FAST Codes are refused server-side.
    env.signedCookieId = null;
    expect(await signPmcContractAction({ ...input, fastCode: "NOPE00" })).toEqual({ ok: false, error: "needFastCode" });
  });
});
