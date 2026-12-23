import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { en } from "../lib/i18n/dictionaries/en";
import { de } from "../lib/i18n/dictionaries/de";
import {
  AUTO_TEB_EXAMPLE_HREF,
  AUTO_TEB_PROCESS_PATH,
  AUTO_TEB_PROCESS_STEPS,
} from "../lib/talispros/auto-teb-process";
import {
  autoTebRequestNotification,
  normalizeAutoTebBrokerage,
} from "../lib/talispros/auto-teb-request";
import { autoTebBuildCollection, shuffleAutoTebListings } from "../lib/talispros/auto-teb-collection";
import {
  AUTO_TEB_MARKETS,
  autoTebMarketByCode,
  localizeAutoTebListings,
} from "../lib/talispros/auto-teb-markets";
import { LISTINGS_EBOOK_HREF } from "../lib/talispros/marketing-ebooks";

const createAdminNotification = vi.fn();

vi.mock("@/lib/talispros/admin-notifications", () => ({
  createAdminNotification: (...args: unknown[]) => createAdminNotification(...args),
}));

const read = (path: string) => readFileSync(resolve(path), "utf8");

describe("Auto TEB process page", () => {
  beforeEach(() => {
    createAdminNotification.mockReset();
  });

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

  it("plays the five steps as a gamified sequence and ends on the cooling-off message", () => {
    const page = read("components/talispros/auto-teb/AutoTebProcess.tsx");
    expect(page).toContain("event.preventDefault()");
    expect(page).toContain("AUTO_TEB_REQUEST_PATH");
    expect(page).toContain('data-testid="auto-teb-progress"');
    expect(page).toContain('data-testid="auto-teb-finish"');
    expect(page).toContain("prefers-reduced-motion");
    expect(page).toContain("AUTO_TEB_EXAMPLE_HREF");
    expect(page).not.toMatch(/sendEmail|supabase/i);
    expect(en.autoTebProcess.steps).toHaveLength(5);
    expect(de.autoTebProcess.steps).toHaveLength(5);
    expect(en.autoTebProcess.stepOf).toBe("Step {n} of {total}");
    expect(de.autoTebProcess.stepOf).toBe("Schritt {n} von {total}");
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
    expect(en.autoTebProcess.resultBody).toContain("24-hour cooling-off period");
    expect(en.autoTebProcess.resultBody).toContain("check back after 24 hours");
    expect(de.autoTebProcess.resultBody).toContain("24 Stunden");
    expect(en.autoTebProcess.resultBody).not.toContain("does not build a new book");
  });

  it("records the brokerage and request time for the Global Admin notification", async () => {
    expect(normalizeAutoTebBrokerage("  Harbour Realty  ")).toBe("Harbour Realty");
    const note = autoTebRequestNotification({
      brokerage: "Harbour Realty",
      requestedAt: "2026-12-23T12:00:00.000Z",
      marketCode: "M29",
      marketName: "Angelenos & Central Coast",
    });
    expect(note.type).toBe("auto_teb_request");
    expect(note.body).toContain("Harbour Realty");
    expect(note.body).toContain("M29");
    expect(note.body).toContain("2026-12-23T12:00:00.000Z");
    expect(note.metadata.coolingOffHours).toBe(24);
    expect(note.body).not.toMatch(/—|Kyptronix|scrap/i);

    createAdminNotification.mockResolvedValue({ success: true, id: "note-1" });
    const { POST } = await import("../app/api/auto-teb-request/route");
    const response = await POST(
      new Request("http://localhost/api/auto-teb-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brokerage: "Harbour Realty", marketCode: "M29" }),
      }),
    );
    expect(response.status).toBe(200);
    expect(createAdminNotification).toHaveBeenCalledTimes(1);
    const saved = createAdminNotification.mock.calls[0]?.[0] as {
      type: string;
      metadata: { brokerage: string; requestedAt: string; marketCode: string };
    };
    expect(saved.type).toBe("auto_teb_request");
    expect(saved.metadata.brokerage).toBe("Harbour Realty");
    expect(saved.metadata.marketCode).toBe("M29");
    expect(saved.metadata.requestedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);

    const route = read("app/api/auto-teb-request/route.ts");
    expect(route).toContain("createAdminNotification");
    expect(route).not.toMatch(/from\("leads"\)|sendOwnership|resend/i);
    const panel = read("components/admin/AdminNotificationsPanel.tsx");
    expect(panel).toContain("Auto TEB requests");
  });

  it("builds from the real Sample Brokerage listings and localizes them to the chosen market", () => {
    const collection = autoTebBuildCollection();
    expect(collection).toHaveLength(46);
    expect(new Set(collection.map((listing) => listing.id)).size).toBe(46);
    for (const listing of collection) {
      expect(existsSync(resolve("public" + listing.photo))).toBe(true);
      expect(listing.price).toBeTruthy();
    }
    expect(AUTO_TEB_MARKETS.some((market) => market.code === "M29" && market.name === "Angelenos & Central Coast")).toBe(true);
    expect(AUTO_TEB_MARKETS.some((market) => market.country === "CA" && market.currency === "CAD")).toBe(true);

    const m29 = autoTebMarketByCode("M29")!;
    const kept = localizeAutoTebListings(collection, m29);
    expect(kept.map((listing) => listing.place)).toEqual(collection.map((listing) => listing.place));
    expect(kept.some((listing) => listing.price.includes("USD"))).toBe(true);

    const boston = autoTebMarketByCode("M02")!;
    const moved = localizeAutoTebListings(collection, boston);
    expect(moved.every((listing) => boston.places.includes(listing.place))).toBe(true);
    expect(moved.some((listing) => listing.place === "Pasadena")).toBe(false);
    expect(moved.map((listing) => listing.photo)).toEqual(collection.map((listing) => listing.photo));

    const canada = AUTO_TEB_MARKETS.find((market) => market.country === "CA")!;
    const cad = localizeAutoTebListings(collection, canada);
    expect(cad.some((listing) => listing.price.includes("CAD"))).toBe(true);
    expect(cad.some((listing) => listing.price.includes("USD"))).toBe(false);

    const shuffled = shuffleAutoTebListings(collection, () => 0);
    expect(shuffled.map((listing) => listing.id)).not.toEqual(collection.map((listing) => listing.id));

    const page = read("components/talispros/auto-teb/AutoTebProcess.tsx");
    expect(page).toContain("auto-teb-market");
    expect(page).toContain("localizeAutoTebListings");
  });
});
