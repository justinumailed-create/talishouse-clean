import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { en } from "../lib/i18n/dictionaries/en";
import { de } from "../lib/i18n/dictionaries/de";
import {
  AUTO_TEB_EXAMPLE_HREF,
  AUTO_TEB_PROCESS_PATH,
  AUTO_TEB_PROCESS_STEPS,
  autoTebPlacedTarget,
} from "../lib/talispros/auto-teb-process";
import {
  autoTebRequestNotification,
  autoTebRequestStatus,
  normalizeAutoTebBrokerage,
  readAutoTebStoredRequest,
} from "../lib/talispros/auto-teb-request";
import {
  autoTebClaimTokenMatches,
  createAutoTebClaimToken,
  hashAutoTebClaimToken,
} from "../lib/talispros/auto-teb-claim";
import {
  applyAutoTebPlacements,
  autoTebBuildCollection,
  shuffleAutoTebListings,
} from "../lib/talispros/auto-teb-collection";
import {
  AUTO_TEB_MARKETS,
  autoTebMarketByCode,
  localizeAutoTebListings,
} from "../lib/talispros/auto-teb-markets";
import { LISTINGS_EBOOK_HREF } from "../lib/talispros/marketing-ebooks";

const createAdminNotification = vi.fn();
const getAdminNotification = vi.fn();
const updateAdminNotificationMetadata = vi.fn();
const requireAdminPage = vi.fn();
const getMapSiteOwnerSession = vi.fn();
const resolveAutoTebRequestFastCode = vi.fn();

vi.mock("@/lib/talispros/admin-notifications", () => ({
  createAdminNotification: (...args: unknown[]) => createAdminNotification(...args),
  getAdminNotification: (...args: unknown[]) => getAdminNotification(...args),
  updateAdminNotificationMetadata: (...args: unknown[]) => updateAdminNotificationMetadata(...args),
}));

vi.mock("@/lib/admin-auth", () => ({
  requireAdminPage: (...args: unknown[]) => requireAdminPage(...args),
}));

vi.mock("@/lib/mapsite-edit-auth", () => ({
  getMapSiteOwnerSession: (...args: unknown[]) => getMapSiteOwnerSession(...args),
}));

vi.mock("@/lib/talispros/auto-teb-fast-code-server", () => ({
  resolveAutoTebRequestFastCode: (...args: unknown[]) => resolveAutoTebRequestFastCode(...args),
}));

const read = (path: string) => readFileSync(resolve(path), "utf8");

describe("Auto TEB process page", () => {
  beforeEach(() => {
    createAdminNotification.mockReset();
    getAdminNotification.mockReset();
    updateAdminNotificationMetadata.mockReset();
    requireAdminPage.mockReset();
    getMapSiteOwnerSession.mockReset();
    resolveAutoTebRequestFastCode.mockReset();
    requireAdminPage.mockResolvedValue(undefined);
    getMapSiteOwnerSession.mockResolvedValue("rm01");
    resolveAutoTebRequestFastCode.mockResolvedValue("rm01");
  });

  it("stays reachable from the FAST Code step without replacing the Auto TEB cover link", () => {
    const panel = read("components/talispros/demo-mapsite/DemoMapsitesPanel.tsx");
    expect(panel).toContain("MARKETING_LISTINGS.href");
    expect(panel).not.toContain('href="/mapsites/auto-teb"');
    expect(panel).not.toContain('data-testid="marketing-auto-teb-process"');
    expect(panel).toContain('href="/mapsites/auto-teb/fast-code"');
    expect(panel).toContain('data-testid="marketing-auto-teb-assign-fast-code"');
    expect(panel).toContain('testId="marketing-listings"');
    expect(panel).toContain("href={MARKETING_LISTINGS.href}");
    const assign = read("components/talispros/auto-teb/AutoTebAssignFastCode.tsx");
    expect(assign).toContain('href="/mapsites/auto-teb"');
    expect(assign).toContain('window.location.assign("/mapsites/auto-teb")');
    expect(AUTO_TEB_PROCESS_PATH).toBe("/mapsites/auto-teb");
    expect(AUTO_TEB_EXAMPLE_HREF).toBe(LISTINGS_EBOOK_HREF);
    expect(existsSync(resolve("app/mapsites/auto-teb/page.tsx"))).toBe(true);
  });

  it("uses real Sample Brokerage images already kept for the book", () => {
    expect(AUTO_TEB_PROCESS_STEPS).toHaveLength(5);
    for (const step of AUTO_TEB_PROCESS_STEPS) {
      expect(existsSync(resolve("public" + step.image))).toBe(true);
    }
    expect(existsSync(resolve("app/mapsites/auto-teb/page.tsx"))).toBe(true);
  });

  it("plays the five steps as a gamified sequence and shows the finished book at once", () => {
    const page = read("components/talispros/auto-teb/AutoTebProcess.tsx");
    expect(page).toContain("event.preventDefault()");
    expect(page).toContain("AUTO_TEB_REQUEST_PATH");
    expect(page).toContain("AUTO_TEB_REQUEST_PLACEMENTS_PATH");
    expect(page).toContain('data-testid="auto-teb-progress"');
    expect(page).toContain('data-testid="auto-teb-finish"');
    expect(page).toContain('data-testid="auto-teb-continue"');
    expect(page).toContain('data-testid="auto-teb-back"');
    expect(page).toContain("auto-teb-continue-cue");
    expect(page).toContain("auto-teb-step-nav");
    expect(page).toContain("awaitingContinue");
    expect(page).toContain("onContinue");
    expect(page).toContain("onBack");
    expect(page).toContain("onChangePlacement");
    expect(page).toContain("applyAutoTebPlacements");
    expect(page).toContain("prefers-reduced-motion");
    expect(page).toContain("AUTO_TEB_EXAMPLE_HREF");
    expect(page).toContain('data-testid="auto-teb-result"');
    expect(page).toContain('data-testid="auto-teb-live-copy-note"');
    expect(page).toContain('href="/contact"');
    expect(page).toContain("saveAutoTebPlacements");
    expect(page).not.toContain("auto-teb-freeze");
    expect(page).toContain('href="/mapsites"');
    expect(page).toContain("bg-[var(--talis-nav-blue)]");
    expect(page).toContain("bg-emerald-600");
    expect(page).toContain("bg-amber-400");
    expect(page).toContain("stepLocked");
    expect(page).toContain("AutoTebBuildBoard");
    expect(page).not.toContain('data-testid="auto-teb-steps"');
    expect(page).not.toContain("AUTO_TEB_STEP_MS");
    expect(autoTebPlacedTarget(0, 5, 46)).toBe(10);
    expect(autoTebPlacedTarget(4, 5, 46)).toBe(46);
    const board = read("components/talispros/auto-teb/AutoTebBuildBoard.tsx");
    expect(board).toContain('data-testid="auto-teb-listing-lines"');
    expect(board).toContain('data-testid="auto-teb-listing-placement"');
    expect(board).toContain('data-testid="auto-teb-placement-select"');
    expect(board).toContain("canEditPlacement");
    expect(board).toContain("embedded");
    expect(en.autoTebProcess.stepLocked).toBe("Locked");
    expect(de.autoTebProcess.stepLocked).toBe("Gesperrt");
    expect(page).toContain("AUTO_TEB_REQUEST_STORAGE_KEY");
    expect(page).not.toContain("bg-neutral-950");
    expect(page).not.toMatch(/sendEmail|supabase/i);
    expect(en.autoTebProcess.steps).toHaveLength(5);
    expect(de.autoTebProcess.steps).toHaveLength(5);
    expect(en.autoTebProcess.stepOf).toBe("Step {n} of {total}");
    expect(de.autoTebProcess.stepOf).toBe("Schritt {n} von {total}");
    expect(en.autoTebProcess.continueButton).toBe("Continue");
    expect(de.autoTebProcess.continueButton).toBe("Weiter");
    expect(en.autoTebProcess.backButton).toBe("Back");
    expect(de.autoTebProcess.backButton).toBe("Zurück");
    expect(en.autoTebProcess.backToSamples).toBe("Back to TEB Samples");
    expect(de.autoTebProcess.backToSamples).toBe("Zurück zu den TEB-Mustern");
    expect(en.demo.marketing.fastCodeButton).toBe("FAST Code");
    expect(de.demo.marketing.fastCodeButton).toBe("FAST Code");
    expect(en.autoTebProcess.assignFastCode).toBe("Assign your FAST Code");
    expect(page).toContain("AUTO_TEB_ASSIGN_FAST_CODE_PATH");
    expect(page).toContain('data-testid="auto-teb-assign-fast-code"');
    expect(page).toContain('data-testid="auto-teb-need-fast-code"');
    expect(page).toContain("needFastCode");
    expect(page).toContain("fastCode: assignedFastCode");
    const copy = [
      ...Object.values(en.autoTebProcess).flatMap((value) => (Array.isArray(value) ? value.flatMap((step) => [step.title, step.body]) : [value])),
      ...Object.values(de.autoTebProcess).flatMap((value) => (Array.isArray(value) ? value.flatMap((step) => [step.title, step.body]) : [value])),
      en.demo.marketing.autoTebNote,
      de.demo.marketing.autoTebNote,
    ].join(" ");
    expect(copy).toContain("Tsplits™");
    expect(copy).toContain("Listings eBook");
    expect(copy).not.toMatch(/—|PLACEHOLDER|TODO|TBD|Kyptronix/i);
    expect(copy).not.toMatch(/\bscrap/i);
    expect(en.autoTebProcess.readyTitle).toBe("Your Listings eBook is ready");
    expect(en.autoTebProcess.readyBody).toBe(
      "Open the Listings eBook to view it. Download stays closed until you register.",
    );
    expect(de.autoTebProcess.readyBody).toBe(
      "Öffnen Sie das Listings eBook, um es anzusehen. Der Download bleibt geschlossen, bis Sie sich registrieren.",
    );
    expect(`${en.autoTebProcess.liveCopyContact}${en.autoTebProcess.liveCopyRest}`).toBe(
      "Contact our team for your first live copy today.",
    );
    expect(`${de.autoTebProcess.liveCopyContact}${de.autoTebProcess.liveCopyRest}`).toBe(
      "Kontaktieren Sie unser Team für Ihr erstes Live-Exemplar heute.",
    );
    expect(en.autoTebProcess.readyBody).not.toContain("approved");
    expect(page).toContain("AUTO_TEB_ASSIGN_FAST_CODE_PATH");
  });

  it("records the brokerage and request time for the Global Admin notification", async () => {
    expect(normalizeAutoTebBrokerage("  Harbour Realty  ")).toBe("Harbour Realty");
    const claimToken = createAutoTebClaimToken();
    const claimHash = hashAutoTebClaimToken(claimToken);
    const note = autoTebRequestNotification({
      brokerage: "Harbour Realty",
      requestedAt: "2026-12-23T12:00:00.000Z",
      marketCode: "M29",
      marketName: "Angelenos & Central Coast",
      claimHash,
      fastCode: "rm01",
    });
    expect(note.type).toBe("auto_teb_request");
    expect(note.body).toContain("Harbour Realty");
    expect(note.body).toContain("M29");
    expect(note.body).toContain("2026-12-23T12:00:00.000Z");
    expect(note.metadata.coolingOffHours).toBe(24);
    expect(note.metadata.status).toBe("pending");
    expect(note.metadata.claimHash).toBe(claimHash);
    expect(note.metadata.fastCode).toBe("rm01");
    expect(note.body).toContain("RM01");
    expect(note.body).not.toMatch(/—|Kyptronix|scrap/i);
    expect(autoTebClaimTokenMatches(claimToken, claimHash)).toBe(true);
    expect(autoTebClaimTokenMatches("other-token", claimHash)).toBe(false);
    expect(autoTebRequestStatus(note.metadata)).toBe("pending");
    expect(autoTebRequestStatus({ status: "approved" })).toBe("approved");

    createAdminNotification.mockResolvedValue({ success: true, id: "note-1" });
    const { POST } = await import("../app/api/auto-teb-request/route");
    const response = await POST(
      new Request("http://localhost/api/auto-teb-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brokerage: "Harbour Realty", marketCode: "M29", fastCode: "rm01" }),
      }),
    );
    expect(response.status).toBe(200);
    const payload = (await response.json()) as {
      ok: boolean;
      requestId: string;
      claimToken: string;
    };
    expect(payload.ok).toBe(true);
    expect(payload.requestId).toBe("note-1");
    expect(payload.claimToken).toMatch(/^[a-f0-9]{64}$/);
    expect(createAdminNotification).toHaveBeenCalledTimes(1);
    const saved = createAdminNotification.mock.calls[0]?.[0] as {
      type: string;
      metadata: { brokerage: string; requestedAt: string; marketCode: string; status: string; claimHash: string; fastCode: string };
    };
    expect(saved.type).toBe("auto_teb_request");
    expect(saved.metadata.brokerage).toBe("Harbour Realty");
    expect(saved.metadata.marketCode).toBe("M29");
    expect(saved.metadata.status).toBe("pending");
    expect(saved.metadata.claimHash).toBe(hashAutoTebClaimToken(payload.claimToken));
    expect(saved.metadata.fastCode).toBe("rm01");
    expect(saved.metadata.requestedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);

    const missingCode = await POST(
      new Request("http://localhost/api/auto-teb-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brokerage: "Harbour Realty", marketCode: "M29" }),
      }),
    );
    expect(missingCode.status).toBe(400);
    expect(await missingCode.json()).toEqual({
      ok: false,
      error: "Assign your FAST Code before requesting an Auto TEB.",
    });

    getMapSiteOwnerSession.mockResolvedValue(null);
    const noSession = await POST(
      new Request("http://localhost/api/auto-teb-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brokerage: "Harbour Realty", marketCode: "M29", fastCode: "rm01" }),
      }),
    );
    expect(noSession.status).toBe(403);

    const route = read("app/api/auto-teb-request/route.ts");
    expect(route).toContain("createAdminNotification");
    expect(route).not.toMatch(/from\("leads"\)|sendOwnership|resend/i);
    const panel = read("components/admin/AdminNotificationsPanel.tsx");
    expect(panel).toContain("Auto TEB requests");
    expect(panel).toContain("Approve");
    expect(panel).toContain("Pending");
    expect(panel).toContain("Approved");
    expect(panel).toContain("Listing placements");
    expect(panel).toContain("readAutoTebSavedPlacements");
    expect(panel).toContain("FAST Code:");
    expect(panel).not.toContain("claimHash");
    expect(panel).toContain("maskKyptronixForAdmin");
    expect(panel).not.toMatch(/Kyptronix Realty|@kyptronix/i);
    const notificationsPage = read("app/admin/notifications/page.tsx");
    expect(notificationsPage).toContain("listAdminNotifications");
    expect(notificationsPage).toContain("AdminNotificationsPanel");
    const autoTebAdmin = read("app/admin/auto-teb-requests/page.tsx");
    expect(autoTebAdmin).toContain('redirect("/admin/notifications")');
    expect(autoTebAdmin).toContain('requireAdminScopePage("dashboard")');
    expect(autoTebAdmin).not.toMatch(/Kyptronix/);
    const nav = read("lib/admin-nav.ts");
    expect(nav).not.toContain("/admin/auto-teb-requests");
    expect(nav).not.toContain("Auto TEB requests");
    expect(nav).toContain("/admin/notifications");
  });

  it("returns only the visitor's own request status and the finished book link", async () => {
    const claimToken = createAutoTebClaimToken();
    const claimHash = hashAutoTebClaimToken(claimToken);
    getAdminNotification.mockResolvedValue({
      ok: true,
      notification: {
        id: "note-1",
        type: "auto_teb_request",
        title: "Auto TEB request",
        body: "Harbour Realty",
        metadata: {
          brokerage: "Harbour Realty",
          marketCode: "M02",
          status: "pending",
          claimHash,
        },
        readAt: null,
        createdAt: "2026-12-23T12:00:00.000Z",
      },
    });

    const { POST } = await import("../app/api/auto-teb-request/status/route");
    const pending = await POST(
      new Request("http://localhost/api/auto-teb-request/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId: "note-1", claimToken }),
      }),
    );
    expect(pending.status).toBe(200);
    expect(await pending.json()).toEqual({
      ok: true,
      status: "pending",
      ebookHref: LISTINGS_EBOOK_HREF,
      bookshelfHref: null,
      fastCode: null,
    });

    const wrong = await POST(
      new Request("http://localhost/api/auto-teb-request/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId: "note-1", claimToken: "nope" }),
      }),
    );
    expect(wrong.status).toBe(404);
    expect(await wrong.json()).toEqual({ ok: false, error: "Request not found." });

    getAdminNotification.mockResolvedValue({
      ok: true,
      notification: {
        id: "note-1",
        type: "auto_teb_request",
        title: "Auto TEB request",
        body: "Harbour Realty",
        metadata: { status: "approved", claimHash },
        readAt: null,
        createdAt: "2026-12-23T12:00:00.000Z",
      },
    });
    const approved = await POST(
      new Request("http://localhost/api/auto-teb-request/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId: "note-1", claimToken }),
      }),
    );
    const approvedBody = (await approved.json()) as { status: string; ebookHref: string };
    expect(approvedBody.status).toBe("approved");
    expect(approvedBody.ebookHref).toBe(LISTINGS_EBOOK_HREF);

    updateAdminNotificationMetadata.mockResolvedValue({ success: true });
    getAdminNotification.mockResolvedValue({
      ok: true,
      notification: {
        id: "note-1",
        type: "auto_teb_request",
        title: "Auto TEB request",
        body: "Harbour Realty",
        metadata: { status: "pending", claimHash, brokerage: "Harbour Realty" },
        readAt: null,
        createdAt: "2026-12-23T12:00:00.000Z",
      },
    });
    const { approveAutoTebRequestAction } = await import("../app/admin/notifications/actions");
    const result = await approveAutoTebRequestAction("note-1");
    expect(requireAdminPage).toHaveBeenCalled();
    expect(result.success).toBe(true);
    expect(updateAdminNotificationMetadata).toHaveBeenCalledTimes(1);
    const updated = updateAdminNotificationMetadata.mock.calls[0]?.[1] as { status: string; claimHash: string };
    expect(updated.status).toBe("approved");
    expect(updated.claimHash).toBe(claimHash);

    expect(
      readAutoTebStoredRequest(
        JSON.stringify({
          requestId: "note-1",
          claimToken,
          brokerage: "Harbour Realty",
          marketCode: "M02",
          requestedAt: "2026-12-23T12:00:00.000Z",
        }),
      )?.marketCode,
    ).toBe("M02");

    const statusRoute = read("app/api/auto-teb-request/status/route.ts");
    expect(statusRoute).toContain("autoTebClaimTokenMatches");
    expect(statusRoute).not.toContain("listAdminNotifications");
    const actions = read("app/admin/notifications/actions.ts");
    expect(actions).toContain("requireAdminPage");
    expect(actions).toContain("approveAutoTebRequestAction");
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
    expect(AUTO_TEB_MARKETS.filter((market) => market.country === "US")).toHaveLength(45);
    expect(AUTO_TEB_MARKETS.some((market) => market.code === "M37" && market.name === "Montana & Wyoming")).toBe(true);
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

    const montana = autoTebMarketByCode("M37")!;
    expect(montana.places).toEqual(["Montana & Wyoming"]);
    const montanaListings = localizeAutoTebListings(collection, montana);
    expect(montanaListings.every((listing) => listing.place === "Montana & Wyoming")).toBe(true);
    expect(montanaListings.every((listing) => listing.place.length > 0)).toBe(true);

    const canada = AUTO_TEB_MARKETS.find((market) => market.country === "CA")!;
    const cad = localizeAutoTebListings(collection, canada);
    expect(cad.some((listing) => listing.price.includes("CAD"))).toBe(true);
    expect(cad.some((listing) => listing.price.includes("USD"))).toBe(false);

    const shuffled = shuffleAutoTebListings(collection, () => 0);
    expect(shuffled.map((listing) => listing.id)).not.toEqual(collection.map((listing) => listing.id));

    const page = read("components/talispros/auto-teb/AutoTebProcess.tsx");
    expect(page).toContain("auto-teb-market");
    expect(page).toContain("localizeAutoTebListings");
    expect(page).toContain("selectedMarket && placedListings.length > 0");
  });

  it("keeps walkthrough placement choices on the client listings", () => {
    const collection = autoTebBuildCollection();
    const first = collection[0]!;
    const classified = collection.find((listing) => listing.layout === "classified")!;
    const moved = applyAutoTebPlacements(collection, {
      [first.id]: "classified",
      [classified.id]: "full",
    });
    expect(moved.find((listing) => listing.id === first.id)?.layout).toBe("classified");
    expect(moved.find((listing) => listing.id === classified.id)?.layout).toBe("full");
    expect(collection.find((listing) => listing.id === first.id)?.layout).toBe("full");
    expect(moved).toHaveLength(collection.length);
  });

  it("saves finished placements on the existing Auto TEB request", async () => {
    const { buildAutoTebSavedPlacements, readAutoTebSavedPlacements } = await import(
      "../lib/talispros/auto-teb-placements"
    );
    const collection = autoTebBuildCollection();
    const first = collection[0]!;
    const saved = buildAutoTebSavedPlacements({
      placements: { [first.id]: "classified" },
      listings: collection.map((listing) => ({
        id: listing.id,
        name: listing.name,
        place: listing.place,
        layout: listing.id === first.id ? "classified" : listing.layout,
      })),
    });
    expect(saved).toHaveLength(collection.length);
    expect(saved?.find((item) => item.id === first.id)?.layout).toBe("classified");
    expect(buildAutoTebSavedPlacements({ placements: { "missing-id": "full" } })).toBeNull();
    expect(readAutoTebSavedPlacements({ placements: saved })).toHaveLength(collection.length);

    const claimToken = createAutoTebClaimToken();
    const claimHash = hashAutoTebClaimToken(claimToken);
    getAdminNotification.mockResolvedValue({
      ok: true,
      notification: {
        id: "note-1",
        type: "auto_teb_request",
        title: "Auto TEB request",
        body: "Harbour Realty",
        metadata: {
          brokerage: "Harbour Realty",
          marketCode: "M02",
          status: "pending",
          claimHash,
        },
        readAt: null,
        createdAt: "2026-12-23T12:00:00.000Z",
      },
    });
    updateAdminNotificationMetadata.mockResolvedValue({ success: true });

    const { POST } = await import("../app/api/auto-teb-request/placements/route");
    const response = await POST(
      new Request("http://localhost/api/auto-teb-request/placements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestId: "note-1",
          claimToken,
          placements: { [first.id]: "quarter" },
        }),
      }),
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true, count: collection.length });
    expect(updateAdminNotificationMetadata).toHaveBeenCalledTimes(1);
    const updated = updateAdminNotificationMetadata.mock.calls[0]?.[1] as {
      status: string;
      claimHash: string;
      placements: Array<{ id: string; layout: string }>;
    };
    expect(updated.status).toBe("pending");
    expect(updated.claimHash).toBe(claimHash);
    expect(updated.placements.find((item) => item.id === first.id)?.layout).toBe("quarter");

    const wrong = await POST(
      new Request("http://localhost/api/auto-teb-request/placements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestId: "note-1",
          claimToken: "nope",
          placements: { [first.id]: "full" },
        }),
      }),
    );
    expect(wrong.status).toBe(404);

    const route = read("app/api/auto-teb-request/placements/route.ts");
    expect(route).toContain("autoTebClaimTokenMatches");
    expect(route).toContain("updateAdminNotificationMetadata");
    expect(route).not.toContain("listAdminNotifications");
  });
});
