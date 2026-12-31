import type { AdminAccount, AdminScope } from "./admin-constants";
import { accountHasAdminScope, sanitizeAgentScopes } from "./admin-constants";
import { AISHA_TRANSCRIPTS_SCOPE } from "./aisha-transcript-routing";

export type AdminNavItem = {
  href: string;
  label: string;
};

/**
 * FAST-code admin nav (Global Admin + granted admins). Each entry is shown only
 * when the account holds its scope; the Global Admin holds every scope.
 */
export const ADMIN_SCOPED_NAV: ReadonlyArray<AdminNavItem & { scope: AdminScope }> = [
  { href: "/admin/dashboard", label: "Dashboard", scope: "dashboard" },
  { href: "/admin/notifications", label: "Notifications", scope: "dashboard" },
  { href: "/admin/email", label: "Email", scope: "dashboard" },
  { href: "/admin/build-requests", label: "Build requests", scope: "build-requests" },
  { href: "/admin/registrations", label: "Registrations", scope: "registrations" },
  { href: "/admin/marketing", label: "Marketing", scope: "marketing" },
  { href: "/admin/leads", label: "Leads", scope: "leads" },
  { href: "/admin/agent/leads", label: "Leads (CRM)", scope: "leads-crm" },
  { href: "/admin/contact-from-leads", label: "Contact from leads", scope: "leads" },
  { href: "/admin/mapsites", label: "Mapsites", scope: "mapsites" },
  { href: "/admin/contracts", label: "Contracts", scope: "mapsites" },
  { href: "/admin/seo", label: "SEO", scope: "seo" },
  { href: "/admin/talisbooks/bookshelves", label: "Bookshelves", scope: "talisbooks" },
  { href: "/admin/pmc", label: "PMC pins", scope: "pmc-pins" },
  { href: "/admin/payments", label: "Payments", scope: "payments" },
  { href: "/admin/fast-codes", label: "FAST Codes", scope: "fast-codes" },
  { href: "/admin/associates", label: "Associates", scope: "agents" },
  { href: "/admin/access", label: "Admin access", scope: "admin-access" },
];

/** Associate Admin nav: own dashboard plus one entry per granted privilege. */
export function getAgentNavItems(scopes: readonly string[] | null | undefined): AdminNavItem[] {
  const granted = new Set<AdminScope>(sanitizeAgentScopes(scopes ?? []));
  const items: AdminNavItem[] = [
    { href: "/admin/agent", label: "My dashboard" },
    { href: "/admin/agent/notes", label: "Daily notes" },
    { href: "/chat", label: "Chat" },
  ];
  if (granted.has("mapsites")) {
    items.push({ href: "/admin/mapsites", label: "Mapsites" });
    items.push({ href: "/admin/seo", label: "SEO" });
  }
  if (granted.has("build-requests")) items.push({ href: "/admin/build-requests", label: "Build requests" });
  if (granted.has("talisbooks")) {
    items.push({ href: "/admin/talisbooks", label: "Talisbooks™" });
    items.push({ href: "/admin/talisbooks/bookshelves", label: "Bookshelves" });
  }
  if (granted.has("leads")) items.push({ href: "/admin/leads", label: "Leads" });
  if (granted.has(AISHA_TRANSCRIPTS_SCOPE)) items.push({ href: "/admin/agent/transcripts", label: "Aisha transcripts" });
  return items;
}

/**
 * Full scope-derived nav (every section the account may open). Currently hidden
 * from the sidebar by ADMIN_FLOW_NAV; kept so routes, permissions and tests stay intact.
 */
export function getFullAdminNavItems(account: AdminAccount | null | undefined): AdminNavItem[] {
  if (!account) return [];
  if (account.access === "agent") {
    const items = getAgentNavItems(account.scopes);
    if (account.reviewer) items.splice(1, 0, { href: "/admin/agent/review", label: "Review" });
    return items;
  }
  const items: AdminNavItem[] = ADMIN_SCOPED_NAV.filter((item) =>
    accountHasAdminScope(account, item.scope),
  ).map(({ href, label }) => ({ href, label }));
  // Chat stays available to every FAST-code admin (as before).
  items.push({ href: "/chat", label: "Chat" });
  return items;
}

/**
 * Visible FAST-code admin sidebar items. Everything else is hidden, not deleted:
 * routes still work by URL and keep their scope checks.
 * Contracts uses the mapsites scope, matching /admin/contracts.
 * Login still lands on /admin/dashboard; that overview stays reachable by URL.
 */
export const ADMIN_FLOW_NAV: ReadonlyArray<AdminNavItem & { scope: AdminScope }> = [
  { href: "/admin/crm", label: "CRM", scope: "dashboard" },
  { href: "/admin/email", label: "Email", scope: "dashboard" },
  { href: "/admin/dashboard?section=shortcuts", label: "Shortcuts", scope: "dashboard" },
  { href: "/admin/dashboard?section=talisbooks", label: "Talisbooks™ Admin", scope: "dashboard" },
  { href: "/admin/dashboard?section=talismaps", label: "Talismaps™ Admin", scope: "dashboard" },
  { href: "/admin/contracts", label: "Contracts", scope: "mapsites" },
];

/**
 * Cards on /admin/dashboard?section=shortcuts. These stay available from
 * Shortcuts even though they are hidden from the sidebar.
 */
export const ADMIN_DASHBOARD_SHORTCUTS: readonly AdminNavItem[] = [
  { href: "/admin/meetings/aisha", label: "Meetings by Aisha" },
  { href: "/admin/meetings/webster", label: "Meetings by Webster" },
  { href: "/admin/follow-ups", label: "Follow Ups" },
  { href: "/admin/todos", label: "To-dos" },
];

/** Associate Admins: their own dashboard and their daily task notes (as To-dos). Calls stay admin-only. */
export const AGENT_FLOW_NAV: readonly AdminNavItem[] = [
  { href: "/admin/agent", label: "Dashboard" },
  { href: "/admin/agent/notes", label: "To-dos" },
];

/** Sidebar items for any admin account, from its scopes (never from a role name). */
export function getAdminNavItems(account: AdminAccount | null | undefined): AdminNavItem[] {
  if (!account) return [];
  if (account.access === "agent") {
    const items = AGENT_FLOW_NAV.map((item) => ({ ...item }));
    if (accountHasAdminScope(account, AISHA_TRANSCRIPTS_SCOPE)) {
      items.push({ href: "/admin/agent/transcripts", label: "Aisha transcripts" });
    }
    return items;
  }
  return ADMIN_FLOW_NAV.filter((item) => accountHasAdminScope(account, item.scope)).map(({ href, label }) => ({ href, label }));
}

function splitAdminNavHref(href: string): { path: string; section: string | null } {
  const q = href.indexOf("?");
  if (q === -1) return { path: href, section: null };
  const params = new URLSearchParams(href.slice(q + 1));
  return { path: href.slice(0, q), section: params.get("section") };
}

export function isAdminNavItemActive(
  href: string,
  pathname: string,
  search?: string | URLSearchParams | null,
): boolean {
  const { path, section } = splitAdminNavHref(href);
  const params =
    search instanceof URLSearchParams
      ? search
      : new URLSearchParams(typeof search === "string" ? search.replace(/^\?/, "") : "");

  if (path === "/admin/dashboard" && section) {
    if (pathname === "/admin/dashboard" && params.get("section") === section) return true;
    if (section === "talisbooks") {
      return (
        pathname.startsWith("/admin/talisbooks") &&
        !pathname.startsWith("/admin/talisbooks/bookshelves")
      );
    }
    if (section === "talismaps") {
      return pathname.startsWith("/admin/talismaps");
    }
    return false;
  }

  if (pathname === path) return true;

  if (
    path === "/admin/associates" &&
    (pathname.startsWith("/admin/associates/") || pathname.startsWith("/admin/agents/"))
  ) {
    return true;
  }

  if (path === "/admin/dashboard") {
    if (pathname.startsWith("/admin/talismaps")) return true;
    if (
      pathname.startsWith("/admin/talisbooks") &&
      !pathname.startsWith("/admin/talisbooks/bookshelves")
    ) {
      return true;
    }
  }

  if (path === "/admin/notifications" && pathname.startsWith("/admin/notifications")) {
    return true;
  }

  if (path === "/admin/email" && pathname.startsWith("/admin/email")) {
    return true;
  }

  if (path === "/admin/crm" && pathname.startsWith("/admin/crm")) {
    return true;
  }

  if (path === "/admin/mapsites" && pathname.startsWith("/admin/mapsites/")) {
    return true;
  }

  if (path === "/admin/contracts" && pathname.startsWith("/admin/contracts/")) {
    return true;
  }

  if (path === "/admin/seo" && pathname.startsWith("/admin/seo")) {
    return true;
  }

  if (path === "/admin/build-requests" && pathname.startsWith("/admin/marketing")) {
    return true;
  }

  if (path === "/admin/platform-content") {
    return (
      pathname.startsWith("/admin/platform-content") ||
      pathname.startsWith("/talispros/marketing")
    );
  }

  if (path === "/admin/access" && pathname.startsWith("/admin/access")) {
    return true;
  }

  if (path === "/admin/agent/leads" && pathname.startsWith("/admin/agent/leads")) {
    return true;
  }

  if (path === "/admin/fast-codes" && pathname.startsWith("/admin/fast-codes")) {
    return true;
  }

  if (path === "/admin/talisbooks/bookshelves") {
    return pathname.startsWith("/admin/talisbooks/bookshelves");
  }

  if (
    path === "/admin/talisbooks" &&
    pathname.startsWith("/admin/talisbooks/") &&
    !pathname.startsWith("/admin/talisbooks/bookshelves")
  ) {
    return true;
  }

  return false;
}
