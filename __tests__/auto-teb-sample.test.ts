import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { createSystemEbookPreview, AUTO_TEB_SAMPLE_SLUG } from "@/lib/talisbooks/system-ebook-previews";
import { LISTINGS_EBOOK_SLUG, isTebSampleBookSlug } from "@/lib/talispros/marketing-ebooks";
import { readFileSync } from "node:fs";

describe("Auto TEB sample (Ralf, Dec 13)", () => {
  const book = createSystemEbookPreview(AUTO_TEB_SAMPLE_SLUG);

  it("is the listings book on the marketing page and opens without a database row", () => {
    expect(LISTINGS_EBOOK_SLUG).toBe(AUTO_TEB_SAMPLE_SLUG);
    expect(book).not.toBeNull();
    expect(book!.slug).toBe(AUTO_TEB_SAMPLE_SLUG);
    expect(book!.title).toBe("Tidestone Residential");
  });

  it("hides the floating Claim Your Market button on both TEB sample books only", () => {
    expect(isTebSampleBookSlug("north-shore-nature-centre")).toBe(true);
    expect(isTebSampleBookSlug(AUTO_TEB_SAMPLE_SLUG)).toBe(true);
    expect(isTebSampleBookSlug("dw01-the-right-choice-realty-89dt")).toBe(false);
    expect(isTebSampleBookSlug("preview-dw01-system-ebook")).toBe(false);
    const page = readFileSync(resolve("app/talisbooks/viewer/[slug]/page.tsx"), "utf8");
    expect(page).toContain("hideClaim={isTebSampleBookSlug(book.slug)}");
  });

  it("keeps the standard format: 14 pages (8 spreads) with six listing pages", () => {
    expect(book!.pages.length).toBe(14);
    const listings = book!.pages.filter((page) => page.layout === "listing");
    expect(listings.length).toBe(6);
    for (const page of listings) {
      expect(page.pricingLine).toMatch(/^(NZD [\d,]+|Price by negotiation)$/);
      expect(page.signoff).toMatch(/bedrooms.*bathrooms.*sq m land/);
      expect(page.signoff!.match(/sq m land/g)?.length).toBe(1);
      expect(existsSync(resolve("public" + page.heroImageUrl))).toBe(true);
    }
  });

  it("names no agency, agent, phone, website, or street address", () => {
    const text = JSON.stringify(book!.pages);
    expect(text).not.toMatch(/ray white|rwremuera|dynamics\.net|\bwww\.|https?:|@/i);
    expect(text).not.toMatch(/\b0\d{1,2}[ -]?\d{3}[ -]?\d{3,4}\b/);
    expect(text).not.toMatch(/\b\d+[A-Za-z]?\s+(Road|Rd|Street|St|Avenue|Ave|Drive|Dr|Crescent|Lane|Place)\b/);
    expect(text).not.toMatch(/—|PLACEHOLDER|TODO|TBD|scrap|gesammelt/i);
    for (const page of book!.pages) {
      expect(page.agentPhone ?? "").toBe("");
      expect(page.slogan ?? "").toBe("");
    }
  });
});
