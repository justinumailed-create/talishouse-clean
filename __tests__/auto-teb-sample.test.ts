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

  it("drops the two repeated opening map leaves: 12 pages, map and about after the cover (Arun, Dec 13)", () => {
    expect(book!.pages.length).toBe(12);
    expect(book!.pages.map((page) => page.pageNumber)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(book!.pages.some((page) => page.id === "system-market-left" || page.id === "system-market-right")).toBe(false);
    expect(book!.pages[0]!.pageRole).toBe("cover");
    expect(book!.pages[1]!.id).toBe("system-market");
    expect(book!.pages[2]!.id).toBe("system-about");
    // No blank leaves, and an even count so the spreads pair up without an orphan.
    expect(book!.pages.length % 2).toBe(0);
    for (const page of book!.pages) expect((page.title || page.heroImageUrl || "").trim()).not.toBe("");
  });

  it("leaves the standard generator unchanged for the other books", () => {
    expect(createSystemEbookPreview("preview-dw01-system-ebook")!.pages.some((page) => page.id === "system-market-left")).toBe(true);
  });

  it("keeps the standard format with six listing pages", () => {
    const listings = book!.pages.filter((page) => page.layout === "listing");
    expect(listings.length).toBe(6);
    for (const page of listings) {
      expect(page.pricingLine).toMatch(/^(NZD [\d,]+|Price by negotiation)$/);
      expect(page.signoff).toMatch(/bedrooms.*bathrooms.*sq m land/);
      expect(page.signoff!.match(/sq m land/g)?.length).toBe(1);
      expect(existsSync(resolve("public" + page.heroImageUrl))).toBe(true);
    }
  });

  it("does not refer to an office, since the sample agency has no address (Arun, Dec 13)", () => {
    const text = book!.pages.map((page) => page.body || "").join(" ");
    expect(text).not.toMatch(/office/i);
    expect(book!.pages.find((page) => page.id === "system-about")!.body).toBe(
      "Tidestone Residential is based in Auckland, New Zealand. Its Auckland market also takes in Remuera, Orakei, St Heliers, and Devonport.",
    );
    expect(book!.pages.find((page) => page.id === "system-area")!.body).toBe(
      "Auckland is home ground for Tidestone Residential. Remuera, Orakei, St Heliers, and Devonport are part of the same market, within about 80 km of central Auckland. The homes in this book are listed across these suburbs.",
    );
    expect(text).not.toMatch(/—|PLACEHOLDER|TODO|TBD|scrap/i);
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
