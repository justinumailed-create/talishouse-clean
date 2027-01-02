import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { shouldUseTsplitsPublicChrome } from "../lib/tsplits-public-chrome";

const read = (p: string) => readFileSync(resolve(p), "utf8");

describe("Tsplits public chrome on leftover storefront routes", () => {
  it("covers the public pages that used the Talishouse RootShell header/footer", () => {
    for (const path of [
      "/account/login",
      "/account/set-password",
      "/account/forgot",
      "/account/change-password",
      "/add-project",
      "/build-mapsite",
      "/business-office",
      "/business-office/apply",
      "/catalog",
      "/checkout",
      "/dealers",
      "/find-your-market",
      "/glasshouse",
      "/lease-to-own",
      "/match-results",
      "/partner-view",
      "/products/talisforms",
      "/project-received",
      "/propose-project",
      "/register-mapsite",
      "/registration-success",
      "/subscription",
      "/success",
      "/talishouse",
      "/talishouse-recreational",
      "/talishouse-residential",
      "/talistowns",
      "/ttvaccess/rm22",
    ]) {
      expect(shouldUseTsplitsPublicChrome(path), path).toBe(true);
    }
  });

  it("does not steal chrome from catalogue, register, contact, or admin", () => {
    for (const path of [
      "/catalogue",
      "/catalogue/bookshelf",
      "/register",
      "/contact",
      "/home-market",
      "/talisu/discuss",
      "/admin",
      "/crm/leads",
    ]) {
      expect(shouldUseTsplitsPublicChrome(path), path).toBe(false);
    }
  });

  it("RootShell wraps those routes in TalisUChrome instead of the storefront Header", () => {
    const shell = read("components/RootShell.tsx");
    expect(shell).toContain("shouldUseTsplitsPublicChrome");
    expect(shell).toContain("tsplitsPublicChrome");
    expect(shell).toContain("<TalisUChrome>{children}</TalisUChrome>");
  });
});

describe("Public Talispros pages use Tsplits chrome", () => {
  it("swaps the PMC header/footer for TalisUMktsHeader on public Talispros routes", () => {
    const layout = read("components/talispros/TalisprosLayoutClient.tsx");
    expect(layout).toContain("showTsplitsHeader");
    expect(layout).toContain("<TalisUMktsHeader />");
    expect(layout).toContain('path === "/talispros/client"');
    expect(layout).toContain("TalisprosHeader");
    expect(layout).toContain("t.talisu.footerPartOf");
  });
});
