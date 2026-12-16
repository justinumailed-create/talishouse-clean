/**
 * Sections of /admin/dashboard that sit below the Overview. Each one is its own
 * button in the admin left navbar and opens on its own via ?section=<id>, so the
 * dashboard no longer stacks every section on one long page (Arun, Dec 16 2026).
 */
export const DASHBOARD_SECTION_PARAM = "section";

export type DashboardSectionId =
  | "get-own-mapsite"
  | "leads"
  | "markets"
  | "talisbot"
  | "fast-codes"
  | "agents"
  | "shortcuts"
  | "talisbooks"
  | "talismaps";

export type DashboardSection = {
  id: DashboardSectionId;
  label: string;
  /** Only shown to accounts with the agents scope (same rule as the section itself). */
  agentsOnly: boolean;
};

export const DASHBOARD_SECTIONS: readonly DashboardSection[] = [
  { id: "get-own-mapsite", label: "Get your own Mapsite button", agentsOnly: false },
  { id: "leads", label: "Leads to approve", agentsOnly: true },
  { id: "markets", label: "Markets to source", agentsOnly: true },
  { id: "talisbot", label: "TalisBOT™ messages", agentsOnly: true },
  { id: "fast-codes", label: "FAST Codes tracker", agentsOnly: true },
  { id: "agents", label: "Agent summary", agentsOnly: true },
  { id: "shortcuts", label: "Shortcuts", agentsOnly: false },
  { id: "talisbooks", label: "Talisbooks™ Admin", agentsOnly: false },
  { id: "talismaps", label: "Talismaps™ Admin", agentsOnly: false },
];

/** Old in-page anchors used by links inside the dashboard sections. */
export const DASHBOARD_HASH_SECTIONS: Record<string, DashboardSectionId> = {
  "leads-to-approve": "leads",
  "talisbot-messages": "talisbot",
  "fast-codes-tracker": "fast-codes",
};

export function dashboardSectionHref(id: DashboardSectionId): string {
  return `/admin/dashboard?${DASHBOARD_SECTION_PARAM}=${id}`;
}

export function parseDashboardSection(raw: string | string[] | undefined | null): DashboardSectionId | null {
  const value = Array.isArray(raw) ? raw[0] : raw;
  return DASHBOARD_SECTIONS.some((s) => s.id === value) ? (value as DashboardSectionId) : null;
}

export function dashboardSectionsFor(canAgents: boolean): DashboardSection[] {
  return DASHBOARD_SECTIONS.filter((s) => canAgents || !s.agentsOnly);
}
