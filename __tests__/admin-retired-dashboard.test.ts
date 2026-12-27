import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  DASHBOARD_SECTIONS,
  isRetiredDashboardHash,
  isRetiredDashboardSection,
  parseDashboardSection,
} from "@/lib/admin-dashboard-sections";
import { groupAdminNav } from "@/components/admin/admin-nav-groups";
import { getAdminNavItems } from "@/lib/admin-nav";
import { getAdminAccountByFastCode } from "@/lib/admin-constants";

const read = (p: string) => readFileSync(resolve(p), "utf8");

describe("retired Tsplits™ admin screens", () => {
  it("keeps the remaining dashboard sections and drops the retired ones", () => {
    expect(DASHBOARD_SECTIONS.map((s) => s.id)).toEqual(["shortcuts", "talisbooks", "talismaps"]);
    expect(DASHBOARD_SECTIONS.map((s) => s.label)).toEqual([
      "Shortcuts",
      "Talisbooks™ Admin",
      "Talismaps™ Admin",
    ]);
    for (const id of ["leads", "markets", "talisbot", "fast-codes", "agents", "get-own-mapsite"]) {
      expect(isRetiredDashboardSection(id)).toBe(true);
      expect(parseDashboardSection(id)).toBeNull();
    }
    for (const hash of ["leads-to-approve", "talisbot-messages", "fast-codes-tracker"]) {
      expect(isRetiredDashboardHash(hash)).toBe(true);
    }
  });

  it("does not show Meetings or Follow up headings in the admin menu", () => {
    const groups = groupAdminNav(getAdminNavItems(getAdminAccountByFastCode("ARUN")));
    expect(groups.map((g) => g.title)).toEqual(["Overview"]);
    expect(groups.flatMap((g) => g.items.map((i) => i.label))).toEqual(["Dashboard"]);
    const nav = read("lib/admin-nav.ts");
    expect(nav).not.toContain("/admin/meetings/aisha");
    expect(nav).not.toContain("/admin/meetings/webster");
    expect(nav).not.toContain("/admin/follow-ups");
    expect(nav).not.toContain("/admin/todos");
    expect(nav).not.toContain("Meetings by Aisha");
    expect(nav).not.toContain("Follow Ups");
    const groupsFile = read("components/admin/admin-nav-groups.ts");
    expect(groupsFile).not.toContain('"Meetings"');
    expect(groupsFile).not.toContain('"Follow up"');
  });

  it("redirects retired admin pages and dashboard bookmarks to the dashboard", () => {
    for (const file of [
      "app/admin/meetings/page.tsx",
      "app/admin/meetings/aisha/page.tsx",
      "app/admin/meetings/webster/page.tsx",
      "app/admin/follow-ups/page.tsx",
      "app/admin/todos/page.tsx",
    ]) {
      const page = read(file);
      expect(page).toContain('redirect("/admin/dashboard")');
      expect(page).toContain('requireAdminScopePage("dashboard")');
    }
    const dashboard = read("app/admin/dashboard/page.tsx");
    expect(dashboard).toContain("hasRetiredDashboardQuery");
    expect(dashboard).toContain('redirect("/admin/dashboard")');
    expect(dashboard).not.toContain("LeadsToApproveSection");
    expect(dashboard).not.toContain("MarketSourcePanel");
    expect(dashboard).not.toContain("FastCodesTracker");
    expect(dashboard).not.toContain("TalisbotMessagesSection");
    expect(dashboard).not.toContain("FlowSummary");
    expect(dashboard).not.toContain('section === "agents"');
    expect(dashboard).not.toContain("GetOwnMapsiteToggle");
    expect(dashboard).not.toContain("Calls with Aisha");
    expect(dashboard).not.toContain("Open follow ups");
    expect(dashboard).not.toContain("Active agents");
    expect(dashboard).toContain('kicker="Overview"');
    expect(dashboard).toContain("Welcome back");
    expect(dashboard).toContain("Tsplits™ administration: Mapsites, Talisbooks™, Talismaps™ and agents.");
    const hash = read("components/admin/DashboardHashRedirect.tsx");
    expect(hash).toContain("isRetiredDashboardHash");
    expect(hash).toContain('router.replace("/admin/dashboard")');
  });

  it("keeps meeting, lead, FAST Code and TalisBOT libraries in place", () => {
    expect(read("lib/tsplits-meetings.ts")).toContain("fetchBotMeetings");
    expect(read("lib/talispros/prospect-approval-server.ts")).toContain("loadLeadsToApprove");
    expect(read("lib/talispros/fast-code-daily-job.ts")).toContain("runFastCodeDailyJob");
    expect(read("app/api/cron/fast-codes-daily/route.ts")).toContain("runFastCodeDailyJob");
    expect(read("app/api/webhooks/aisha-post-call/route.ts")).toContain("ingestQualifyingAishaMeeting");
    expect(read("components/TalisBotChat.tsx")).toContain("TalisBOT");
    expect(read("lib/talispros/admin-talisbot-messages.ts")).toContain("listAdminTalisbotMessages");
  });
});
