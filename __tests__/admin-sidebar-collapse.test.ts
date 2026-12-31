import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { getAdminNavItems, isAdminNavItemActive } from "@/lib/admin-nav";
import { getAdminAccountByFastCode } from "@/lib/admin-constants";
import { adminHomePath } from "@/lib/admin-constants";
import { adminNavIconPath, NAV_ICON } from "@/components/admin/admin-nav-groups";
import { ADMIN_SIDEBAR_BOOT_SCRIPT, ADMIN_SIDEBAR_COLLAPSED_KEY } from "@/lib/admin-sidebar";
import { en } from "@/lib/i18n/dictionaries/en";
import { de } from "@/lib/i18n/dictionaries/de";

const read = (p: string) => readFileSync(resolve(p), "utf8");

describe("admin sidebar collapse and flat nav", () => {
  it("keeps login landing on the dashboard overview", () => {
    expect(adminHomePath(getAdminAccountByFastCode("ARUN"))).toBe("/admin/dashboard");
    expect(read("components/admin/AdminLoginForm.tsx")).toContain('|| "/admin/dashboard"');
    expect(read("app/admin/dashboard/page.tsx")).toContain("Welcome back");
  });

  it("lists the six top-level items with icons and no Dashboard label", () => {
    const items = getAdminNavItems(getAdminAccountByFastCode("ARUN"));
    expect(items.map((i) => i.label)).toEqual([
      "CRM",
      "Email",
      "Shortcuts",
      "Talisbooks™ Admin",
      "Talismaps™ Admin",
      "Contracts",
    ]);
    for (const item of items) {
      expect(adminNavIconPath(item.href)).not.toBe("M12 12h.01");
    }
    expect(NAV_ICON["/admin/dashboard?section=shortcuts"]).toBeTruthy();
    expect(NAV_ICON["/admin/dashboard?section=talisbooks"]).toBeTruthy();
    expect(NAV_ICON["/admin/dashboard?section=talismaps"]).toBeTruthy();
  });

  it("marks dashboard section links active from the query string", () => {
    expect(isAdminNavItemActive("/admin/dashboard?section=shortcuts", "/admin/dashboard", "section=shortcuts")).toBe(true);
    expect(isAdminNavItemActive("/admin/dashboard?section=shortcuts", "/admin/dashboard", "")).toBe(false);
    expect(isAdminNavItemActive("/admin/dashboard?section=talisbooks", "/admin/talisbooks")).toBe(true);
    expect(isAdminNavItemActive("/admin/dashboard?section=talismaps", "/admin/talismaps")).toBe(true);
    expect(isAdminNavItemActive("/admin/crm", "/admin/crm")).toBe(true);
  });

  it("exposes collapse labels in EN and DE and remembers the choice", () => {
    expect(en.adminSidebar.collapseMenu).toBe("Collapse menu");
    expect(en.adminSidebar.expandMenu).toBe("Expand menu");
    expect(de.adminSidebar.collapseMenu).toBe("Menü einklappen");
    expect(de.adminSidebar.expandMenu).toBe("Menü ausklappen");
    expect(ADMIN_SIDEBAR_COLLAPSED_KEY).toBe("tsplits-admin-sidebar-collapsed");
    expect(ADMIN_SIDEBAR_BOOT_SCRIPT).toContain(ADMIN_SIDEBAR_COLLAPSED_KEY);
    const layout = read("components/admin/AdminLayoutClient.tsx");
    expect(layout).toContain("admin-sidebar-collapse");
    expect(layout).toContain("t.adminSidebar.collapseMenu");
    expect(layout).toContain("writeAdminSidebarCollapsed");
    expect(layout).not.toContain("groupAdminNav");
    expect(layout).not.toContain("Overview");
    expect(layout).not.toContain("Operations");
    expect(read("app/admin/layout.tsx")).toContain("ADMIN_SIDEBAR_BOOT_SCRIPT");
    expect(JSON.stringify({ en: en.adminSidebar, de: de.adminSidebar })).not.toMatch(/—|Kyptronix|TODO|placeholder/i);
  });
});
