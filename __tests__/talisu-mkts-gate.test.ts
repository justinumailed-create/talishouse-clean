import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const read = (p: string) => readFileSync(resolve(p), "utf8");

describe("Do More page is open; the Service Agreement keeps its own gate", () => {
  it("shows the map to everyone and does not ask for the Global Admin password", () => {
    const page = read("app/markets/page.tsx");
    const gate = read("components/talisu/MarketsMapOrGate.tsx");
    const sidebar = read("components/talisu/TalisUMarketsSidebar.tsx");
    expect(page).toContain("<MarketsMapOrGate");
    expect(gate).toContain("<TalisUMarketsMapApp");
    expect(gate).not.toContain("getAdminSessionAccount");
    expect(gate).not.toContain("<MarketsAdminGate");
    expect(page).not.toContain("index: false");
    expect(page).toContain('pageMetadata("/markets")');
    // Service Agreement is out of the general flow (Ralf, Dec 13): Terms and Privacy instead.
    expect(sidebar).not.toContain("mkts-link-service-agreement");
    expect(sidebar).toContain('data-testid="mkts-link-terms"');
    expect(sidebar).toContain('data-testid="mkts-link-privacy"');
    expect(read("app/talisu/contract/page.tsx")).toContain("ContractSession");
  });

  it("resolves Agent Admin sessions (agent_session cookie, site-wide path) as well as admin sessions", () => {
    const auth = read("lib/admin-auth.ts");
    expect(auth).toContain("cookieStore.get(AGENT_SESSION_COOKIE)");
    expect(auth).toContain("getAgentBySessionToken(token)");
    expect(auth).toMatch(/path: "\/"/);
  });

  it("only tells the header a boolean, uncached", () => {
    const route = read("app/api/talisu/admin-status/route.ts");
    expect(route).toContain("Boolean(await getAdminSessionAccount())");
    expect(route).toContain("private, no-store");
  });
});
