import { randomUUID } from "node:crypto";
import { DEFAULT_NOVA_SCOTIA_HOLD_UNTIL, novaScotiaHoldUntil } from "./market-rules";
import {
  normalizeContactInput,
  type OutreachCrmContact,
  type OutreachCrmContactInput,
} from "./model";

type LocalState = {
  contacts: OutreachCrmContact[];
  holdUntil: string;
  sentBrokerageKeys: string[];
};

const globalStore = globalThis as typeof globalThis & { __outreachCrmLocal?: LocalState };

function seedContacts(): OutreachCrmContact[] {
  const now = "2026-12-20T15:00:00.000Z";
  const rows: Array<Partial<OutreachCrmContact> & Pick<OutreachCrmContact, "ownerName" | "brokerageName" | "market" | "province" | "role">> = [
    {
      ownerName: "Morgan Bailey",
      role: "owner-broker",
      brokerageName: "Harbour Light Realty",
      market: "Corner Brook",
      province: "NL",
      cellPhone: "7095550142",
      email: "morgan.bailey@harbourlight.example",
      listings: [{ address: "12 West Street, Corner Brook, NL", url: "https://example.com/listings/12-west" }],
    },
    {
      ownerName: "Avery Quinn",
      role: "founder-owner",
      brokerageName: "Island Home Brokers",
      market: "Charlottetown",
      province: "PE",
      cellPhone: "9025550188",
      email: "avery.quinn@islandhome.example",
      listings: [{ address: "88 Great George Street, Charlottetown, PE", url: "https://example.com/listings/88-george" }],
    },
    {
      ownerName: "Riley Chen",
      role: "owner-broker",
      brokerageName: "Fundy Shore Realty",
      market: "Saint John",
      province: "NB",
      cellPhone: "5065550110",
      email: "riley.chen@fundyshore.example",
      listings: [{ address: "40 King Street, Saint John, NB", url: "https://example.com/listings/40-king" }],
    },
    {
      ownerName: "Jordan Hale",
      role: "owner-broker",
      brokerageName: "Lakeshore Homes",
      market: "Kingston",
      province: "ON",
      cellPhone: "6135550164",
      email: "jordan.hale@lakeshore.example",
      listings: [{ address: "15 Ontario Street, Kingston, ON", url: "https://example.com/listings/15-ontario" }],
    },
    {
      ownerName: "Camille Roy",
      role: "owner-broker",
      brokerageName: "Fleuve Realty",
      market: "Montreal",
      province: "QC",
      cellPhone: "5145550190",
      email: "camille.roy@fleuve.example",
      listings: [{ address: "200 Rue Saint Paul, Montreal, QC", url: "https://example.com/listings/200-paul" }],
    },
    {
      ownerName: "Sam Reid",
      role: "founder-owner",
      brokerageName: "Atlantic Crest Realty",
      market: "Halifax",
      province: "NS",
      cellPhone: null,
      email: "sam.reid@atlanticcrest.example",
      listings: [{ address: "1 Water Street, Halifax, NS", url: "https://example.com/listings/1-water" }],
    },
    {
      ownerName: "Taylor Brooks",
      role: "other",
      brokerageName: "Office Desk Realty",
      market: "Gander",
      province: "NL",
      cellPhone: "7095550101",
      email: "taylor.brooks@officedesk.example",
      listings: [{ address: "5 Elizabeth Drive, Gander, NL", url: "https://example.com/listings/5-elizabeth" }],
    },
  ];

  return rows.map((row, index) => {
    const normalized = normalizeContactInput({
      ownerName: row.ownerName,
      role: row.role,
      cellPhone: row.cellPhone,
      email: row.email,
      brokerageName: row.brokerageName,
      market: row.market,
      province: row.province,
      country: "Canada",
      address: row.listings?.[0]?.address,
      listings: row.listings,
      sources: [
        {
          url: "https://example.com/brokerage-directory",
          label: "Public brokerage directory",
          fetchedOn: "2026-12-18",
        },
      ],
    });
    return {
      id: `00000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
      ...normalized,
      lastContactedAt: null,
      researchSample: index < 4,
      createdAt: now,
      updatedAt: now,
    };
  });
}

function state(): LocalState {
  if (!globalStore.__outreachCrmLocal) {
    globalStore.__outreachCrmLocal = {
      contacts: seedContacts(),
      holdUntil: DEFAULT_NOVA_SCOTIA_HOLD_UNTIL,
      sentBrokerageKeys: [],
    };
  }
  return globalStore.__outreachCrmLocal;
}

export function localCrmEnabled(): boolean {
  return process.env.OUTREACH_CRM_LOCAL === "1";
}

export function localListContacts(): OutreachCrmContact[] {
  return state().contacts;
}

export function localGetContact(id: string): OutreachCrmContact | null {
  return state().contacts.find((contact) => contact.id === id) ?? null;
}

export function localFindByKey(key: string): OutreachCrmContact | null {
  return state().contacts.find((contact) => contact.brokerageKey === key) ?? null;
}

export function localKeys(): string[] {
  return state().contacts.map((contact) => contact.brokerageKey);
}

export function localCreate(input: OutreachCrmContactInput): { ok: true; contact: OutreachCrmContact } | { ok: false; error: string } {
  const normalized = normalizeContactInput(input);
  if (!normalized.ownerName || !normalized.brokerageName || !normalized.brokerageKey) {
    return { ok: false, error: "missing_fields" };
  }
  if (localFindByKey(normalized.brokerageKey)) return { ok: false, error: "duplicate_brokerage" };
  const now = new Date().toISOString();
  const contact: OutreachCrmContact = {
    id: randomUUID(),
    ...normalized,
    lastContactedAt: null,
    researchSample: false,
    createdAt: now,
    updatedAt: now,
  };
  state().contacts.push(contact);
  return { ok: true, contact };
}

export function localUpdate(
  id: string,
  input: OutreachCrmContactInput,
): { ok: true; contact: OutreachCrmContact } | { ok: false; error: string } {
  const current = localGetContact(id);
  if (!current) return { ok: false, error: "not_found" };
  const normalized = normalizeContactInput(input);
  const clash = localFindByKey(normalized.brokerageKey);
  if (clash && clash.id !== id) return { ok: false, error: "duplicate_brokerage" };
  const next: OutreachCrmContact = {
    ...current,
    ...normalized,
    updatedAt: new Date().toISOString(),
  };
  state().contacts = state().contacts.map((contact) => (contact.id === id ? next : contact));
  return { ok: true, contact: next };
}

export function localMarkEmailed(id: string): void {
  const current = localGetContact(id);
  if (!current) return;
  current.status = "emailed";
  current.lastContactedAt = new Date().toISOString();
  if (!state().sentBrokerageKeys.includes(current.brokerageKey)) {
    state().sentBrokerageKeys.push(current.brokerageKey);
  }
}

export function localAlreadySent(brokerageKey: string): boolean {
  return state().sentBrokerageKeys.includes(brokerageKey);
}

export function localHoldUntil(): string {
  return novaScotiaHoldUntil(state().holdUntil);
}

export function localSetHoldUntil(date: string): void {
  state().holdUntil = novaScotiaHoldUntil(date);
}
