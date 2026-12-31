import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  DASHBOARD_SECTIONS,
  isRetiredDashboardHash,
  isRetiredDashboardSection,
  parseDashboardSection,
} from "@/lib/admin-dashboard-sections";
import { NAV_ICON } from "@/components/admin/admin-nav-groups";
import { ADMIN_DASHBOARD_SHORTCUTS, getAdminNavItems } from "@/lib/admin-nav";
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
    const sidebar = getAdminNavItems(getAdminAccountByFastCode("ARUN"));
    expect(sidebar.map((i) => i.href)).toEqual([
      "/admin/crm",
      "/admin/email",
      "/admin/dashboard?section=shortcuts",
      "/admin/dashboard?section=talisbooks",
      "/admin/dashboard?section=talismaps",
      "/admin/contracts",
    ]);
    expect(sidebar.map((i) => i.label)).toEqual([
      "CRM",
      "Email",
      "Shortcuts",
      "Talisbooks™ Admin",
      "Talismaps™ Admin",
      "Contracts",
    ]);
    expect(sidebar.map((i) => i.label)).not.toContain("Dashboard");
    expect(sidebar.map((i) => i.label)).not.toContain("Meetings by Aisha");
    expect(sidebar.map((i) => i.label)).not.toContain("Follow Ups");
    expect(sidebar.map((i) => i.href)).not.toContain("/admin/meetings/aisha");
    expect(sidebar.map((i) => i.href)).not.toContain("/admin/todos");
    expect(read("components/admin/AdminLayoutClient.tsx")).not.toContain("groupAdminNav");
    expect(NAV_ICON["/admin/contracts"]).toBe(
      "M7 3h7l5 5v13H7V3Zm7 0v5h5M10 13h6M10 17h4",
    );
    const groupsFile = read("components/admin/admin-nav-groups.ts");
    expect(groupsFile).not.toContain('"Meetings"');
    expect(groupsFile).not.toContain('"Follow up"');
  });

  it("keeps Shortcuts cards independent of the sidebar and opens the original pages", () => {
    expect(ADMIN_DASHBOARD_SHORTCUTS.map((item) => item.href)).toEqual([
      "/admin/meetings/aisha",
      "/admin/meetings/webster",
      "/admin/follow-ups",
      "/admin/todos",
    ]);
    expect(ADMIN_DASHBOARD_SHORTCUTS.map((item) => item.label)).toEqual([
      "Meetings by Aisha",
      "Meetings by Webster",
      "Follow Ups",
      "To-dos",
    ]);
    expect(NAV_ICON["/admin/meetings/aisha"]).toBe(
      "M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3Zm-7 9a7 7 0 0 0 14 0M12 19v3",
    );
    expect(NAV_ICON["/admin/meetings/webster"]).toBe(NAV_ICON["/admin/meetings/aisha"]);
    expect(NAV_ICON["/admin/follow-ups"]).toContain("M5 4h4l2 5");
    expect(NAV_ICON["/admin/todos"]).toContain("M9 6h11");

    const dashboard = read("app/admin/dashboard/page.tsx");
    expect(dashboard).toContain("ADMIN_DASHBOARD_SHORTCUTS");
    expect(dashboard).not.toContain("getAdminNavItems");
    expect(dashboard).toContain("Calls with Aisha, the registrar and team leader.");
    expect(dashboard).toContain("Project calls with Webster, the Fulfilment Advisor.");
    expect(dashboard).toContain("Callers who left a real phone number or email.");
    expect(dashboard).toContain("Callbacks, negotiation requests and Agent Codes.");
    expect(dashboard).toContain("hasRetiredDashboardQuery");
    expect(dashboard).toContain('redirect("/admin/dashboard")');
    expect(dashboard).not.toContain("LeadsToApproveSection");
    expect(dashboard).not.toContain("MarketSourcePanel");
    expect(dashboard).not.toContain("FastCodesTracker");
    expect(dashboard).not.toContain("TalisbotMessagesSection");
    expect(dashboard).not.toContain("FlowSummary");
    expect(dashboard).not.toContain('section === "agents"');
    expect(dashboard).not.toContain("GetOwnMapsiteToggle");
    expect(dashboard).not.toContain("Open follow ups");
    expect(dashboard).not.toContain("Active agents");
    expect(dashboard).toContain('kicker="Overview"');
    expect(dashboard).toContain("Welcome back");
    expect(dashboard).toContain("Tsplits™ administration: Mapsites, Talisbooks™, Talismaps™ and agents.");

    expect(read("app/admin/meetings/page.tsx")).toContain('redirect("/admin/meetings/aisha")');
    expect(read("app/admin/meetings/aisha/page.tsx")).toContain("MeetingsPage");
    expect(read("app/admin/meetings/aisha/page.tsx")).not.toContain('redirect("/admin/dashboard")');
    expect(read("app/admin/meetings/webster/page.tsx")).toContain("MeetingsPage");
    expect(read("app/admin/meetings/webster/page.tsx")).not.toContain('redirect("/admin/dashboard")');
    expect(read("app/admin/follow-ups/page.tsx")).toContain("followUpsFrom");
    expect(read("app/admin/follow-ups/page.tsx")).not.toContain('redirect("/admin/dashboard")');
    expect(read("app/admin/todos/page.tsx")).toContain("todosFrom");
    expect(read("app/admin/todos/page.tsx")).not.toContain('redirect("/admin/dashboard")');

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
