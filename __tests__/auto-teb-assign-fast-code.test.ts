import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { en } from "../lib/i18n/dictionaries/en";
import { de } from "../lib/i18n/dictionaries/de";
import {
  AUTO_TEB_ASSIGN_FAST_CODE_PATH,
  AUTO_TEB_FAST_CODE_TYPE,
  autoTebSampleLibraryBook,
  isAutoTebReservedFastCodeType,
  readAutoTebStoredFastCode,
} from "../lib/talispros/auto-teb-fast-code";
import { LISTINGS_EBOOK_SLUG } from "../lib/talispros/marketing-ebooks";

vi.mock("server-only", () => ({}));

const env = vi.hoisted(() => ({
  codes: [] as string[],
  reserved: null as null | { code: string; type: string; mapsite_id: string | null },
  mapsite: null as null | { fastCode: string },
  writes: 0,
  inserts: [] as Array<Record<string, unknown>>,
}));

vi.mock("@/repositories/fast-code.repository", () => ({
  findFastCodesByPrefix: async () => env.codes,
}));

vi.mock("@/lib/supabaseAdmin", () => ({
  isSupabaseAdminConfigured: () => true,
  getSupabaseAdmin: () => ({
    from: (table: string) => ({
      select: () => ({
        or: () => ({ limit: async () => ({ data: [], error: null }) }),
        ilike: () => ({
          maybeSingle: async () => ({
            data:
              table === "fast_codes" && env.reserved
                ? env.reserved
                : null,
            error: null,
          }),
        }),
      }),
      insert: async (row: Record<string, unknown>) => {
        env.writes += 1;
        env.inserts.push(row);
        env.reserved = {
          code: String(row.code),
          type: String(row.type),
          mapsite_id: null,
        };
        return { error: null };
      },
    }),
  }),
}));

vi.mock("@/lib/mapsite-edit-auth", () => ({
  setMapSiteOwnerSession: vi.fn(async () => undefined),
}));

vi.mock("@/lib/mapsite-service", () => ({
  getMapSiteByFastCode: async () => env.mapsite,
}));

vi.mock("@/lib/talispros/admin-notifications", () => ({
  getAdminNotification: vi.fn(),
  updateAdminNotificationMetadata: vi.fn(),
}));

const read = (path: string) => readFileSync(resolve(path), "utf8");

describe("Auto TEB Assign your FAST Code", () => {
  beforeEach(() => {
    env.codes = [];
    env.reserved = null;
    env.mapsite = null;
    env.writes = 0;
    env.inserts = [];
  });

  it("opens the FAST Code step from TEB Samples", () => {
    expect(AUTO_TEB_ASSIGN_FAST_CODE_PATH).toBe("/mapsites/auto-teb/fast-code");
    expect(existsSync(resolve("app/mapsites/auto-teb/fast-code/page.tsx"))).toBe(true);
    const panel = read("components/talispros/demo-mapsite/DemoMapsitesPanel.tsx");
    expect(panel).toContain("marketing-auto-teb-assign-fast-code");
    expect(panel).toContain('href="/mapsites/auto-teb/fast-code"');
    expect(panel).not.toContain("marketing-auto-teb-process");
    const page = read("components/talispros/auto-teb/AutoTebAssignFastCode.tsx");
    expect(page).toContain("checkAutoTebFastCodeAction");
    expect(page).toContain("assignAutoTebFastCodeAction");
    expect(page).toContain("openAutoTebFastCodeAction");
    expect(page).toContain("rounded-md");
    expect(page).not.toContain("rounded-full");
    expect(page).not.toMatch(/Mapsite setup|PayPal|checkout/i);
    const copy = [
      en.autoTebProcess.assignTitle,
      en.autoTebProcess.assignBody,
      en.autoTebProcess.assignReadyBody,
      de.autoTebProcess.assignTitle,
      de.autoTebProcess.assignBody,
      de.autoTebProcess.assignReadyBody,
    ].join(" ");
    expect(copy).toContain("FAST Code");
    expect(copy).toContain("Listings eBook");
    expect(copy).not.toMatch(/—|PLACEHOLDER|TODO|TBD|Kyptronix/i);
    expect(copy).not.toMatch(/\bscrap/i);
    expect(en.autoTebProcess.assignBody).toContain("does not set up a Mapsite");
    expect(en.autoTebProcess.assignBody).toContain("does not require payment");
    expect(en.autoTebProcess.assignBody).toContain("before you request an Auto TEB");
    expect(page).toContain('data-testid="auto-teb-continue-request"');
    expect(page).toContain('window.location.assign("/mapsites/auto-teb")');
    expect(page).toContain("backToSamples");
    expect(page).not.toContain("assignBackToProcess");
    expect(page).not.toContain("Back to how an Auto TEB is made");
    expect(read("components/RootShell.tsx")).toContain('pathname === "/mapsites/auto-teb/fast-code"');
  });

  it("checks the next free FAST Code with the existing Register logic and writes nothing", async () => {
    const { checkAutoTebFastCodeAction } = await import(
      "../app/mapsites/auto-teb/fast-code/actions"
    );
    const available = await checkAutoTebFastCodeAction({
      firstName: "Ralf",
      lastName: "Meyer",
    });
    expect(available).toEqual({
      ok: true,
      requested: "rm01",
      fastCode: "rm01",
      available: true,
    });
    env.codes = ["rm01"];
    const next = await checkAutoTebFastCodeAction({ firstName: "Ralf", lastName: "Meyer" });
    expect(next).toMatchObject({ ok: true, requested: "rm01", fastCode: "rm02", available: false });
    expect(env.writes).toBe(0);
  });

  it("reserves a FAST Code without a Mapsite and without payment", async () => {
    const { assignAutoTebFastCodeAction } = await import(
      "../app/mapsites/auto-teb/fast-code/actions"
    );
    const result = await assignAutoTebFastCodeAction({
      firstName: "Ralf",
      lastName: "Meyer",
    });
    expect(result).toEqual({
      ok: true,
      fastCode: "rm01",
      href: "/talisbooks/fast/rm01",
    });
    expect(env.inserts).toEqual([
      {
        code: "rm01",
        type: AUTO_TEB_FAST_CODE_TYPE,
        mapsite_id: null,
        request_id: null,
        account_type: null,
      },
    ]);
    const source = read("app/mapsites/auto-teb/fast-code/actions.ts");
    expect(source).toContain("generateFastCode");
    expect(source).toContain("checkRegisterPinAction");
    expect(source).not.toMatch(/mapsites\"\)\.insert|paypal|stripe/i);
  });

  it("opens a reserved FAST Code bookshelf from another browser", async () => {
    env.reserved = { code: "rm01", type: "auto_teb", mapsite_id: null };
    const { openAutoTebFastCodeAction } = await import(
      "../app/mapsites/auto-teb/fast-code/actions"
    );
    expect(await openAutoTebFastCodeAction({ fastCode: "RM01" })).toEqual({
      ok: true,
      fastCode: "rm01",
      href: "/talisbooks/fast/rm01",
    });
    expect(await openAutoTebFastCodeAction({ fastCode: "zz99" })).toEqual({
      ok: false,
      error: "fastCodeNotFound",
    });
  });

  it("places the finished Auto TEB on the reserved FAST Code shelf for viewing only", () => {
    expect(isAutoTebReservedFastCodeType("auto_teb")).toBe(true);
    expect(readAutoTebStoredFastCode("RM01")).toBe("rm01");
    const book = autoTebSampleLibraryBook("rm01");
    expect(book.slug).toBe(LISTINGS_EBOOK_SLUG);
    expect(book.fastCode).toBe("rm01");
    expect(book.title).toBe("Sample Brokerage");
    const shelf = read("lib/talisbooks/library/bookshelf-service.ts");
    expect(shelf).toContain("withAutoTebSampleIfNeeded");
    expect(shelf).toContain("autoTebSampleLibraryBook");
    const fastPage = read("app/talisbooks/fast/[fastCode]/page.tsx");
    expect(fastPage).toContain("<BookshelfUnregisteredNotice />");
    expect(fastPage).toContain("showTebDownloads");
    const viewer = read("components/talisbooks/viewer/TalisBooksViewerShell.tsx");
    expect(viewer).toContain("platformLinksUnlocked ?");
    const downloads = read("components/talisbooks/library/BookshelfTebDownloads.tsx");
    expect(downloads).toContain("Registered owners only");
  });
});
