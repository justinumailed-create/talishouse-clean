import {
  contactHasCell,
  digitsOnlyPhone,
  isOwnerRole,
  type OutreachCrmContact,
  type OutreachCrmRole,
  type OutreachCrmStatus,
} from "./model";
import {
  RESEARCH_SAMPLE_SIZE,
  provincePriorityRank,
} from "./market-rules";
import { CRM_PAGE_SIZE } from "./format";

export const CRM_SAVED_VIEWS = [
  "all",
  "has_cell",
  "research_sample",
  "one_per_market",
  "needs_sms",
  "not_contacted",
] as const;
export type OutreachCrmSavedView = (typeof CRM_SAVED_VIEWS)[number];

export const CRM_SORT_KEYS = [
  "ownerName",
  "brokerageName",
  "market",
  "province",
  "cellPhone",
  "email",
  "status",
  "lastContactedAt",
  "role",
] as const;
export type OutreachCrmSortKey = (typeof CRM_SORT_KEYS)[number];

export type OutreachCrmListFilters = {
  ownersOnly: boolean;
  hasCell: boolean;
  market: string;
  province: string;
  status: string;
  onePerMarket: boolean;
  researchSample: boolean;
  notContacted: boolean;
  search: string;
  savedView: OutreachCrmSavedView;
  sort: OutreachCrmSortKey | "";
  dir: "asc" | "desc";
  page: number;
  layout: "table" | "kanban";
};

export const DEFAULT_CRM_FILTERS: OutreachCrmListFilters = {
  ownersOnly: true,
  hasCell: false,
  market: "",
  province: "",
  status: "",
  onePerMarket: false,
  researchSample: false,
  notContacted: false,
  search: "",
  savedView: "all",
  sort: "",
  dir: "asc",
  page: 1,
  layout: "table",
};

function readParam(
  params: URLSearchParams | Record<string, string | string[] | undefined>,
  key: string,
): string {
  if (params instanceof URLSearchParams) {
    const all = params.getAll(key).map((item) => item.trim()).filter(Boolean);
    if (all.includes("1")) return "1";
    return (all[0] || "").trim();
  }
  const value = params[key];
  if (Array.isArray(value)) {
    if (value.includes("1")) return "1";
    return (value[0] || "").trim();
  }
  return (value || "").trim();
}

function parseSavedView(raw: string, onePerMarket: boolean): OutreachCrmSavedView {
  if ((CRM_SAVED_VIEWS as readonly string[]).includes(raw)) return raw as OutreachCrmSavedView;
  if (onePerMarket) return "one_per_market";
  return "all";
}

export function parseCrmFilters(
  params: URLSearchParams | Record<string, string | string[] | undefined>,
): OutreachCrmListFilters {
  const ownersRaw = readParam(params, "owners");
  const onePerMarket = readParam(params, "view") === "market";
  const savedView = parseSavedView(readParam(params, "saved"), onePerMarket);
  const sortRaw = readParam(params, "sort");
  const pageRaw = Number.parseInt(readParam(params, "page") || "1", 10);
  const layout = readParam(params, "layout") === "kanban" ? "kanban" : "table";
  const filters: OutreachCrmListFilters = {
    ownersOnly: ownersRaw === "" ? true : ownersRaw !== "0",
    hasCell: readParam(params, "cell") === "1",
    market: readParam(params, "market"),
    province: readParam(params, "province"),
    status: readParam(params, "status"),
    onePerMarket,
    researchSample: readParam(params, "sample") === "1",
    notContacted: readParam(params, "fresh") === "1",
    search: readParam(params, "q"),
    savedView,
    sort: (CRM_SORT_KEYS as readonly string[]).includes(sortRaw) ? (sortRaw as OutreachCrmSortKey) : "",
    dir: readParam(params, "dir") === "desc" ? "desc" : "asc",
    page: Number.isFinite(pageRaw) && pageRaw > 0 ? pageRaw : 1,
    layout,
  };
  return applySavedView(filters);
}

export function applySavedView(filters: OutreachCrmListFilters): OutreachCrmListFilters {
  const next = { ...filters };
  if (next.savedView === "has_cell") next.hasCell = true;
  if (next.savedView === "research_sample") next.researchSample = true;
  if (next.savedView === "one_per_market") next.onePerMarket = true;
  if (next.savedView === "needs_sms") next.status = "sms_due";
  if (next.savedView === "not_contacted") next.notContacted = true;
  return next;
}

export function crmFiltersToQuery(filters: OutreachCrmListFilters): Record<string, string> {
  const query: Record<string, string> = {};
  if (!filters.ownersOnly) query.owners = "0";
  if (filters.hasCell && filters.savedView !== "has_cell") query.cell = "1";
  if (filters.market) query.market = filters.market;
  if (filters.province) query.province = filters.province;
  if (filters.status && filters.savedView !== "needs_sms") query.status = filters.status;
  if (filters.onePerMarket && filters.savedView !== "one_per_market") query.view = "market";
  if (filters.researchSample && filters.savedView !== "research_sample") query.sample = "1";
  if (filters.notContacted && filters.savedView !== "not_contacted") query.fresh = "1";
  if (filters.search) query.q = filters.search;
  if (filters.savedView !== "all") query.saved = filters.savedView;
  if (filters.sort) query.sort = filters.sort;
  if (filters.sort && filters.dir === "desc") query.dir = "desc";
  if (filters.page > 1) query.page = String(filters.page);
  if (filters.layout === "kanban") query.layout = "kanban";
  return query;
}

function marketKey(contact: OutreachCrmContact): string {
  return (contact.market || "").trim().toLowerCase();
}

export function sortCrmContacts(contacts: readonly OutreachCrmContact[]): OutreachCrmContact[] {
  return [...contacts].sort((a, b) => {
    const cell = Number(contactHasCell(b)) - Number(contactHasCell(a));
    if (cell) return cell;
    const province = provincePriorityRank(a.province) - provincePriorityRank(b.province);
    if (province) return province;
    const market = (a.market || "").localeCompare(b.market || "", "en");
    if (market) return market;
    return a.brokerageName.localeCompare(b.brokerageName, "en");
  });
}

export function sortCrmContactsBy(
  contacts: readonly OutreachCrmContact[],
  sort: OutreachCrmSortKey | "",
  dir: "asc" | "desc",
): OutreachCrmContact[] {
  if (!sort) return sortCrmContacts(contacts);
  const factor = dir === "desc" ? -1 : 1;
  return [...contacts].sort((a, b) => {
    const left = sortValue(a, sort);
    const right = sortValue(b, sort);
    const compared = left.localeCompare(right, "en", { numeric: true, sensitivity: "base" });
    if (compared) return compared * factor;
    return a.brokerageName.localeCompare(b.brokerageName, "en");
  });
}

function sortValue(contact: OutreachCrmContact, sort: OutreachCrmSortKey): string {
  if (sort === "cellPhone") return digitsOnlyPhone(contact.cellPhone) || "";
  if (sort === "lastContactedAt") return contact.lastContactedAt || "";
  const value = contact[sort];
  return value == null ? "" : String(value);
}

function matchesSearch(contact: OutreachCrmContact, search: string): boolean {
  const query = search.trim().toLowerCase();
  if (!query) return true;
  const haystack = [
    contact.ownerName,
    contact.brokerageName,
    contact.market,
    contact.email,
    contact.cellPhone,
    contact.officePhone,
    contact.province,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  if (haystack.includes(query)) return true;
  const digits = query.replace(/\D/g, "");
  if (digits.length >= 3) {
    const phones = `${digitsOnlyPhone(contact.cellPhone)}${digitsOnlyPhone(contact.officePhone)}`;
    if (phones.includes(digits)) return true;
  }
  return false;
}

export function contactIsNotContacted(contact: OutreachCrmContact): boolean {
  return !contact.lastContactedAt && contact.status === "new";
}

export function filterCrmContacts(
  contacts: readonly OutreachCrmContact[],
  filters: Partial<OutreachCrmListFilters>,
  sampleIds?: ReadonlySet<string>,
): OutreachCrmContact[] {
  const active = { ...DEFAULT_CRM_FILTERS, ...filters };
  let rows = contacts.filter((contact) => {
    if (active.ownersOnly && !isOwnerRole(contact.role as OutreachCrmRole)) return false;
    if (active.hasCell && !contactHasCell(contact)) return false;
    if (active.market && (contact.market || "").toLowerCase() !== active.market.toLowerCase()) return false;
    if (active.province && (contact.province || "").toUpperCase() !== active.province.toUpperCase()) return false;
    if (active.status && contact.status !== (active.status as OutreachCrmStatus)) return false;
    if (active.notContacted && !contactIsNotContacted(contact)) return false;
    if (active.researchSample) {
      const flagged = contact.researchSample || Boolean(sampleIds?.has(contact.id));
      if (!flagged) return false;
    }
    if (!matchesSearch(contact, active.search)) return false;
    return true;
  });
  rows = sortCrmContactsBy(rows, active.sort, active.dir);
  if (active.onePerMarket) {
    rows = pickOnePerMarket(sortCrmContacts(rows));
    rows = sortCrmContactsBy(rows, active.sort, active.dir);
  }
  return rows;
}

/** One brokerage per market. Input should already be sorted (cell first, province priority). */
export function pickOnePerMarket(contacts: readonly OutreachCrmContact[]): OutreachCrmContact[] {
  const seen = new Set<string>();
  const out: OutreachCrmContact[] = [];
  for (const contact of contacts) {
    const key = marketKey(contact);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(contact);
  }
  return out;
}

export function researchSampleIds(onePerMarket: readonly OutreachCrmContact[]): Set<string> {
  return new Set(onePerMarket.slice(0, RESEARCH_SAMPLE_SIZE).map((contact) => contact.id));
}

export function uniqueMarkets(contacts: readonly OutreachCrmContact[]): string[] {
  return [...new Set(contacts.map((contact) => (contact.market || "").trim()).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, "en"),
  );
}

export function uniqueProvinces(contacts: readonly OutreachCrmContact[]): string[] {
  return [...new Set(contacts.map((contact) => (contact.province || "").trim()).filter(Boolean))].sort((a, b) => {
    const rank = provincePriorityRank(a) - provincePriorityRank(b);
    return rank || a.localeCompare(b, "en");
  });
}

export function paginateCrmContacts<T>(rows: readonly T[], page: number, pageSize = CRM_PAGE_SIZE): {
  page: number;
  pageCount: number;
  total: number;
  rows: T[];
} {
  const total = rows.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), pageCount);
  const start = (safePage - 1) * pageSize;
  return { page: safePage, pageCount, total, rows: rows.slice(start, start + pageSize) };
}
