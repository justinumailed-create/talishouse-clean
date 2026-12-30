import {
  contactHasCell,
  isOwnerRole,
  type OutreachCrmContact,
  type OutreachCrmRole,
  type OutreachCrmStatus,
} from "./model";
import {
  RESEARCH_SAMPLE_SIZE,
  provincePriorityRank,
} from "./market-rules";

export type OutreachCrmListFilters = {
  ownersOnly: boolean;
  hasCell: boolean;
  market: string;
  province: string;
  status: string;
  onePerMarket: boolean;
};

export const DEFAULT_CRM_FILTERS: OutreachCrmListFilters = {
  ownersOnly: true,
  hasCell: false,
  market: "",
  province: "",
  status: "",
  onePerMarket: false,
};

export function parseCrmFilters(params: URLSearchParams | Record<string, string | string[] | undefined>): OutreachCrmListFilters {
  const read = (key: string): string => {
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
  };
  const ownersRaw = read("owners");
  return {
    ownersOnly: ownersRaw === "" ? true : ownersRaw !== "0",
    hasCell: read("cell") === "1",
    market: read("market"),
    province: read("province"),
    status: read("status"),
    onePerMarket: read("view") === "market",
  };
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

export function filterCrmContacts(
  contacts: readonly OutreachCrmContact[],
  filters: OutreachCrmListFilters,
): OutreachCrmContact[] {
  let rows = contacts.filter((contact) => {
    if (filters.ownersOnly && !isOwnerRole(contact.role as OutreachCrmRole)) return false;
    if (filters.hasCell && !contactHasCell(contact)) return false;
    if (filters.market && (contact.market || "").toLowerCase() !== filters.market.toLowerCase()) return false;
    if (filters.province && (contact.province || "").toUpperCase() !== filters.province.toUpperCase()) return false;
    if (filters.status && contact.status !== (filters.status as OutreachCrmStatus)) return false;
    return true;
  });
  rows = sortCrmContacts(rows);
  if (filters.onePerMarket) {
    rows = pickOnePerMarket(rows);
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
