import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { buildPageMetadata } from "../lib/seo/page-seo";
import { indexablePageRoutes } from "../lib/seo/indexable-routes";
import { en } from "../lib/i18n/dictionaries/en";
import { RALF_TERMS } from "../content/legal/ralf-terms";
import { RALF_PRIVACY } from "../content/legal/ralf-privacy";

const read = (path: string) => readFileSync(resolve(path), "utf8");

function walkFiles(dir: string, acc: string[] = []): string[] {
  if (!existsSync(dir)) return acc;
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walkFiles(path, acc);
    else acc.push(path);
  }
  return acc;
}

describe("Ralf legal pages stay out of search results", () => {
  it("marks /terms and /privacy noindex in metadata and the response header", () => {
    for (const route of ["/terms", "/privacy"] as const) {
      const robots = buildPageMetadata(route, "en").robots as { index: boolean; follow: boolean };
      expect(robots.index).toBe(false);
      expect(robots.follow).toBe(false);
      const de = buildPageMetadata(route, "de").robots as { index: boolean };
      expect(de.index).toBe(false);
    }
    const config = read("next.config.ts");
    expect(config).toContain('source: "/terms"');
    expect(config).toContain('source: "/privacy"');
    expect(config).toContain('key: "X-Robots-Tag", value: "noindex, nofollow"');
  });

  it("leaves both pages out of the indexable sitemap routes", () => {
    const routes = indexablePageRoutes();
    expect(routes).not.toContain("/terms");
    expect(routes).not.toContain("/privacy");
  });

  it("prints from a Print Me button and keeps the source wording", () => {
    expect(en.legal.printMe).toBe("Print Me");
    expect(read("components/legal/PrintMeButton.tsx")).toContain("window.print()");
    expect(read("app/globals.css")).toContain(".legal-print-hide");
    const terms = JSON.stringify(RALF_TERMS);
    const privacy = JSON.stringify(RALF_PRIVACY);
    expect(terms).toContain("TERMS OF SERVICE");
    expect(terms).toContain("1. ACCEPTANCE AND APPLICATION");
    expect(terms).toContain("These Terms of Service (“Terms”)");
    expect(terms).toContain("the flagged contents are removed.");
    expect(terms).toContain("the laws of the Province of Nova Scotia, Canada.");
    expect(privacy).toContain("PRIVACY POLICY");
    expect(privacy).toContain('Tsplits Inc. (\\"Tsplits\\", \\"we\\", \\"us\\" or \\"our\\")');
    expect(privacy).toContain("payment confirmations and transaction history.");
    expect(privacy).toContain("Electronic Documents Act (PIPEDA)");
    expect(privacy).toContain("Telephone: +1-902-317-2223");
    expect(terms).not.toContain("November16th, 2026");
    expect(privacy).not.toContain("November16th, 2026");
    expect(terms).not.toMatch(/talispros|taliswebs/i);
    expect(privacy).not.toMatch(/talispros|taliswebs/i);
    expect(read("components/legal/RalfLegalPage.tsx")).toContain("max-w-[1280px]");
    expect(read("components/legal/RalfLegalPage.tsx")).not.toContain("ralf-legal-cover");
  });

  it("does not serve a PDF copy of the Terms of Service or Privacy Policy", () => {
    const publicFiles = walkFiles(resolve("public"));
    const pdfs = publicFiles.filter((path) => path.toLowerCase().endsWith(".pdf"));
    for (const pdf of pdfs) {
      expect(pdf.toLowerCase()).not.toMatch(/terms|privacy|legal/);
    }
    const termsPage = read("app/terms/page.tsx");
    const privacyPage = read("app/privacy/page.tsx");
    expect(termsPage).not.toMatch(/\.pdf/i);
    expect(privacyPage).not.toMatch(/\.pdf/i);
    expect(read("content/legal/ralf-terms.ts")).not.toMatch(/\.pdf/i);
    expect(read("content/legal/ralf-privacy.ts")).not.toMatch(/\.pdf/i);
  });
});
