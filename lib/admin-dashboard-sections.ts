/**
 * Sections of /admin/dashboard that sit below the Overview. Each one is its own
 * button in the admin left navbar and opens on its own via ?section=<id>, so the
 * dashboard no longer stacks every section on one long page (Arun, Dec 16 2026).
 */
export const DASHBOARD_SECTION_PARAM = "section";

export type DashboardSectionId = "shortcuts" | "talisbooks" | "talismaps";

export type DashboardSection = {
  id: DashboardSectionId;
  label: string;
  /** Only shown to accounts with the agents scope (same rule as the section itself). */
  agentsOnly: boolean;
};

export const DASHBOARD_SECTIONS: readonly DashboardSection[] = [
  { id: "shortcuts", label: "Shortcuts", agentsOnly: false },
  { id: "talisbooks", label: "Talisbooks™ Admin", agentsOnly: false },
  { id: "talismaps", label: "Talismaps™ Admin", agentsOnly: false },
];

/** Retired dashboard sections. Old bookmarks land on the Overview. */
export const RETIRED_DASHBOARD_SECTIONS = [
  "get-own-mapsite",
  "leads",
  "markets",
  "talisbot",
  "fast-codes",
  "agents",
] as const;

/** Old in-page anchors used by links inside the dashboard sections. */
export const DASHBOARD_HASH_SECTIONS: Record<string, DashboardSectionId> = {};

/** Retired in-page anchors. Old bookmarks land on the Overview. */
export const RETIRED_DASHBOARD_HASHES = [
  "leads-to-approve",
  "talisbot-messages",
  "fast-codes-tracker",
] as const;

export function dashboardSectionHref(id: DashboardSectionId): string {
  return `/admin/dashboard?${DASHBOARD_SECTION_PARAM}=${id}`;
}

export function parseDashboardSection(raw: string | string[] | undefined | null): DashboardSectionId | null {
  const value = Array.isArray(raw) ? raw[0] : raw;
  return DASHBOARD_SECTIONS.some((s) => s.id === value) ? (value as DashboardSectionId) : null;
}

/** Query keys that only belonged to retired dashboard sections. */
export const RETIRED_DASHBOARD_QUERY_KEYS = [
  "leadCountry",
  "leadStatus",
  "leadFrom",
  "leadTo",
  "leadComplete",
  "leadPage",
  "leadRun",
  "leadAdded",
  "talisbotDay",
  "talisbotPreview",
] as const;

export function isRetiredDashboardSection(raw: string | string[] | undefined | null): boolean {
  const value = Array.isArray(raw) ? raw[0] : raw;
  return RETIRED_DASHBOARD_SECTIONS.some((id) => id === value);
}

export function hasRetiredDashboardQuery(
  query: Record<string, string | string[] | undefined>,
): boolean {
  if (isRetiredDashboardSection(query[DASHBOARD_SECTION_PARAM])) return true;
  return RETIRED_DASHBOARD_QUERY_KEYS.some((key) => {
    const value = query[key];
    const text = Array.isArray(value) ? value[0] : value;
    return Boolean(text);
  });
}

export function isRetiredDashboardHash(hash: string): boolean {
  return RETIRED_DASHBOARD_HASHES.some((id) => id === hash);
}

export function dashboardSectionsFor(canAgents: boolean): DashboardSection[] {
  return DASHBOARD_SECTIONS.filter((s) => canAgents || !s.agentsOnly);
}
