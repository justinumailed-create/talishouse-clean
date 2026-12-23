import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { en } from "../lib/i18n/dictionaries/en";
import { de } from "../lib/i18n/dictionaries/de";
import {
  AUTO_TEB_EXAMPLE_HREF,
  AUTO_TEB_PROCESS_PATH,
  AUTO_TEB_PROCESS_STEPS,
} from "../lib/talispros/auto-teb-process";
import { LISTINGS_EBOOK_HREF } from "../lib/talispros/marketing-ebooks";

const read = (path: string) => readFileSync(resolve(path), "utf8");

describe("Auto TEB process page", () => {
  it("is linked from TEB Options without replacing the Auto TEB cover link", () => {
    const panel = read("components/talispros/demo-mapsite/DemoMapsitesPanel.tsx");
    expect(panel).toContain("MARKETING_LISTINGS.href");
    expect(panel).toContain('href="/mapsites/auto-teb"');
    expect(panel).toContain('data-testid="marketing-auto-teb-process"');
    expect(panel).toContain('testId="marketing-listings"');
    expect(panel).toContain("href={MARKETING_LISTINGS.href}");
    expect(AUTO_TEB_PROCESS_PATH).toBe("/mapsites/auto-teb");
    expect(AUTO_TEB_EXAMPLE_HREF).toBe(LISTINGS_EBOOK_HREF);
  });

  it("uses real Sample Brokerage images already kept for the book", () => {
    expect(AUTO_TEB_PROCESS_STEPS).toHaveLength(5);
    for (const step of AUTO_TEB_PROCESS_STEPS) {
      expect(existsSync(resolve("public" + step.image))).toBe(true);
    }
    expect(existsSync(resolve("app/mapsites/auto-teb/page.tsx"))).toBe(true);
  });

  it("keeps the request as a local demonstration with EN and DE copy", () => {
    const page = read("components/talispros/auto-teb/AutoTebProcess.tsx");
    expect(page).toContain("event.preventDefault()");
    expect(page).not.toMatch(/fetch\(|\/api\/|sendEmail|supabase/i);
    expect(page).toContain("AUTO_TEB_EXAMPLE_HREF");
    expect(en.autoTebProcess.steps).toHaveLength(5);
    expect(de.autoTebProcess.steps).toHaveLength(5);
    expect(en.demo.marketing.seeProcess).toBe("See how an Auto TEB is made");
    expect(de.demo.marketing.seeProcess).toBe("So entsteht ein Auto TEB");
    const copy = [
      ...Object.values(en.autoTebProcess).flatMap((value) => (Array.isArray(value) ? value.flatMap((step) => [step.title, step.body]) : [value])),
      ...Object.values(de.autoTebProcess).flatMap((value) => (Array.isArray(value) ? value.flatMap((step) => [step.title, step.body]) : [value])),
      en.demo.marketing.seeProcess,
      de.demo.marketing.seeProcess,
    ].join(" ");
    expect(copy).toContain("Tsplits™");
    expect(copy).toContain("Listings eBook");
    expect(copy).not.toMatch(/—|PLACEHOLDER|TODO|TBD|Kyptronix/i);
    expect(copy).not.toMatch(/\bscrap/i);
    expect(en.autoTebProcess.resultBody).toContain("does not build a new book");
    expect(de.autoTebProcess.resultBody).toContain("kein neues Buch");
  });
});
