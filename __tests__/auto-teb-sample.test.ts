import { describe, expect, it } from "vitest";
import { existsSync, readdirSync } from "node:fs";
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
    expect(book!.title).toBe("Sample Brokerage");
  });

  it("hides the floating Claim Your Market button on both TEB sample books only", () => {
    expect(isTebSampleBookSlug("north-shore-nature-centre")).toBe(true);
    expect(isTebSampleBookSlug(AUTO_TEB_SAMPLE_SLUG)).toBe(true);
    expect(isTebSampleBookSlug("dw01-the-right-choice-realty-89dt")).toBe(false);
    expect(isTebSampleBookSlug("preview-dw01-system-ebook")).toBe(false);
    const page = readFileSync(resolve("app/talisbooks/viewer/[slug]/page.tsx"), "utf8");
    expect(page).toContain("hideClaim={isTebSampleBookSlug(book.slug)}");
  });

  it("is 22 pages: 20 inner pages plus the two covers, 12 spreads, with the map and about spread after the cover (Ralf, Dec 13)", () => {
    expect(book!.pages.length).toBe(22);
    expect(book!.pages.map((page) => page.pageNumber)).toEqual(Array.from({ length: 22 }, (_, index) => index + 1));
    expect(book!.pages.some((page) => page.id === "system-market-left" || page.id === "system-market-right")).toBe(false);
    expect(book!.pages[0]!.pageRole).toBe("cover");
    expect(book!.pages[1]!.id).toBe("system-market");
    expect(book!.pages[2]!.id).toBe("system-about");
    expect(book!.pages[21]!.pageRole).toBe("cover");
    // Front cover alone, ten inner spreads, back cover alone.
    const inner = book!.pages.slice(1, -1);
    expect(inner.length).toBe(20);
    expect(1 + inner.length / 2 + 1).toBe(12);
    for (const page of book!.pages) expect((page.title || page.heroImageUrl || "").trim()).not.toBe("");
  });

  it("leaves the standard generator unchanged for the other books", () => {
    expect(createSystemEbookPreview("preview-dw01-system-ebook")!.pages.some((page) => page.id === "system-market-left")).toBe(true);
  });

  it("fills the three sizes: 6 Full Pages, 4 Quarter Pages of 4 homes, 2 Classifieds pages of 12 (Ralf, Dec 13)", () => {
    const full = book!.pages.filter((page) => page.layout === "listing");
    expect(full.length).toBe(6);
    for (const page of full) {
      expect(page.pricingLine).toMatch(/^(USD [\d,]+|Price by negotiation)$/);
      expect(page.signoff).toMatch(/bedrooms.*bathrooms.*sq m land/);
      expect(page.signoff!.match(/sq m land/g)?.length).toBe(1);
      expect(existsSync(resolve("public" + page.heroImageUrl))).toBe(true);
    }
    const quarter = book!.pages.filter((page) => page.layout === "listing_quarter");
    expect(quarter.length).toBe(4);
    for (const page of quarter) expect(page.tiles!.length).toBe(4);
    const classifieds = book!.pages.filter((page) => page.layout === "listing_classifieds");
    expect(classifieds.length).toBe(2);
    for (const page of classifieds) expect(page.tiles!.length).toBe(12);
    const tiles = [...quarter, ...classifieds].flatMap((page) => page.tiles!);
    expect(tiles.length).toBe(40);
    // No home appears twice, in any size.
    const names = [...full.map((page) => page.title), ...tiles.map((tile) => tile.title)];
    expect(new Set(names).size).toBe(names.length);
    const photos = tiles.map((tile) => tile.photoUrl!);
    expect(new Set(photos).size).toBe(photos.length);
    for (const tile of tiles) {
      expect(tile.price).toMatch(/^(Asking (price )?USD [\d,]+|(Enquiries over|Over) USD [\d,]+|Price by negotiation|Auction|Deadline sale)$/);
      expect(tile.place).toBeTruthy();
      expect(tile.line!.length).toBeGreaterThan(10);
      expect(tile.line!.length).toBeLessThanOrEqual(60);
      expect(existsSync(resolve("public" + tile.photoUrl))).toBe(true);
    }
    for (const page of quarter) for (const tile of page.tiles!) expect(tile.facts).toMatch(/^\d+ bedrooms? {2}· {2}\d+ bathrooms?$/);
  });

  it("keeps photo-only pages to four, three or four photos each, all of them files that exist", () => {
    const galleries = book!.pages.filter((page) => page.layout === "photo_gallery");
    expect(galleries.length).toBe(4);
    const seen = new Set<string>();
    for (const page of galleries) {
      expect(page.galleryImages!.length).toBe(4);
      for (const url of page.galleryImages!) {
        expect(existsSync(resolve("public" + url))).toBe(true);
        expect(seen.has(url)).toBe(false);
        seen.add(url);
      }
    }
  });

  it("uses only plain, anonymous photo file names", () => {
    const names = readdirSync(resolve("public/system-ebook-preview/auto-teb"));
    for (const name of names) {
      expect(name).toMatch(/^(listing-[a-z-]+|gallery-[a-z-]+-\d|[qc]\d\d|auckland-area|market|logo-mark)\.(jpg|png|svg)$/);
    }
  });

  it("does not refer to an office, since the sample agency has no address (Arun, Dec 13)", () => {
    const text = book!.pages.map((page) => page.body || "").join(" ");
    expect(text).not.toMatch(/office/i);
    expect(book!.pages.find((page) => page.id === "system-about")!.body).toBe(
      "Sample Brokerage is based in Los Angeles, California. Its Los Angeles market also takes in Pasadena, Santa Monica, Glendale, Venice, Los Feliz, Culver City, Malibu, and Manhattan Beach.",
    );
    expect(book!.pages.find((page) => page.id === "system-area")!.body).toBe(
      "Los Angeles is home ground for Sample Brokerage. Pasadena, Santa Monica, Glendale, Venice, Los Feliz, Culver City, Malibu, and Manhattan Beach are part of the same market, within about 80 km of central Los Angeles. The homes in this book are listed across these suburbs.",
    );
    expect(book!.pages.find((page) => page.id === "system-market")!.title).toBe("Los Angeles");
    expect(book!.pages.find((page) => page.id === "system-market")!.body).toBe(
      "Los Angeles is the home market for Sample Brokerage. The map takes in about 80 km around Los Angeles.",
    );
    expect(book!.pages.find((page) => page.id === "system-classifieds-1")!.subtitle).toBe(
      "Los Angeles homes at a glance",
    );
    const visible = JSON.stringify(book!.pages);
    expect(visible).not.toMatch(/Auckland|New Zealand|NZD|Remuera|Orakei|Meadowbank|Mission Bay|Parnell|Ellerslie|St Heliers|Devonport|Epsom|Greenlane|Kohimarama|Mount Eden|Mt Eden|Hobson Bay|Eastern Bays/);
    expect(book!.pages.find((page) => page.layout === "listing")!.subtitle).toBe("Pasadena");
    expect(book!.pages.find((page) => page.layout === "listing")!.pricingLine).toBe("USD 5,400,000");
    expect(text).not.toMatch(/—|PLACEHOLDER|TODO|TBD|scrap/i);
  });

  it("names no agency, agent, phone, website, or street address", () => {
    const text = JSON.stringify(book!.pages);
    expect(text).not.toMatch(/ray white|raywhite|megan|jaffe|bayleys|barfoot|trade ?me|rwremuera|dynamics\.net|\bwww\.|https?:|@/i);
    expect(text).not.toMatch(/\b0\d{1,2}[ -]?\d{3}[ -]?\d{3,4}\b/);
    expect(text).not.toMatch(/\b\d+[A-Za-z]?\s+(Road|Rd|Street|St|Avenue|Ave|Drive|Dr|Crescent|Lane|Place)\b/);
    expect(text).not.toMatch(/—|PLACEHOLDER|TODO|TBD|scrap|gesammelt/i);
    for (const page of book!.pages) {
      expect(page.agentPhone ?? "").toBe("");
      expect(page.slogan ?? "").toBe("");
    }
  });
});
