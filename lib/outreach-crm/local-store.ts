import { randomUUID } from "node:crypto";
import { appendLoggedActivity } from "./activity";
import { DEFAULT_NOVA_SCOTIA_HOLD_UNTIL, novaScotiaHoldUntil } from "./market-rules";
import {
  normalizeContactInput,
  parseOutreachRole,
  parseOutreachStatus,
  type OutreachCrmContact,
  type OutreachCrmContactInput,
  type OutreachCrmStatus,
} from "./model";

type LocalEmail = Record<string, unknown>;

type LocalState = {
  contacts: OutreachCrmContact[];
  holdUntil: string;
  sentBrokerageKeys: string[];
  sentEmails: Record<string, LocalEmail[]>;
  inboundEmails: Record<string, LocalEmail[]>;
};

const globalStore = globalThis as typeof globalThis & { __outreachCrmLocal?: LocalState };

type SeedRow = Partial<OutreachCrmContact> &
  Pick<OutreachCrmContact, "ownerName" | "brokerageName" | "market" | "province" | "role">;

function seedContacts(): OutreachCrmContact[] {
  const now = "2026-12-20T15:00:00.000Z";
  const rows: SeedRow[] = [
    {
      ownerName: "Darren Brake",
      role: "owner-broker",
      brokerageName: "K.S.A.B. Real Estate",
      market: "Corner Brook",
      province: "NL",
      cellPhone: "7096321415",
      email: "darren.brake@ksab.example",
      status: "new",
      listings: [{ address: "18 West Street, Corner Brook, NL", url: "https://example.com/listings/18-west" }],
    },
    {
      ownerName: "Noémy Morneau",
      role: "owner-broker",
      brokerageName: "Immeubles Riviera",
      market: "Edmundston",
      province: "NB",
      cellPhone: "5065550144",
      email: "noemy.morneau@riviera.example",
      status: "emailed",
      lastContactedAt: "2026-12-22T14:10:00.000Z",
      listings: [{ address: "42 Rue Principale, Edmundston, NB", url: "https://example.com/listings/42-principale" }],
    },
    {
      ownerName: "Morgan Bailey",
      role: "owner-broker",
      brokerageName: "Harbour Light Realty",
      market: "Corner Brook",
      province: "NL",
      cellPhone: "7095550142",
      email: "morgan.bailey@harbourlight.example",
      status: "replied",
      lastContactedAt: "2026-12-24T16:40:00.000Z",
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
      status: "sms_due",
      lastContactedAt: "2026-12-21T13:00:00.000Z",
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
      status: "call_booked",
      lastContactedAt: "2026-12-26T18:20:00.000Z",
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
      status: "new",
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
      status: "new",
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
      status: "new",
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
      status: "new",
      listings: [{ address: "5 Elizabeth Drive, Gander, NL", url: "https://example.com/listings/5-elizabeth" }],
    },
    {
      ownerName: "Priya Natarajan",
      role: "owner-broker",
      brokerageName: "North Atlantic Homes",
      market: "St. John's",
      province: "NL",
      cellPhone: "7095550177",
      email: "priya.natarajan@northatlantic.example",
      status: "emailed",
      lastContactedAt: "2026-12-23T12:05:00.000Z",
      listings: [{ address: "90 Duckworth Street, St. John's, NL", url: "https://example.com/listings/90-duckworth" }],
    },
    {
      ownerName: "Luc Bergeron",
      role: "founder-owner",
      brokerageName: "Acadie Property Group",
      market: "Moncton",
      province: "NB",
      cellPhone: "5065550162",
      email: "luc.bergeron@acadie.example",
      status: "not_interested",
      lastContactedAt: "2026-12-19T19:00:00.000Z",
      listings: [{ address: "11 Main Street, Moncton, NB", url: "https://example.com/listings/11-main" }],
    },
    {
      ownerName: "Hannah Cole",
      role: "owner-broker",
      brokerageName: "Red Sands Realty",
      market: "Summerside",
      province: "PE",
      cellPhone: "9025550133",
      email: "hannah.cole@redsands.example",
      status: "sms_due",
      lastContactedAt: "2026-12-18T15:30:00.000Z",
      listings: [{ address: "7 Water Street, Summerside, PE", url: "https://example.com/listings/7-water" }],
    },
    {
      ownerName: "Owen Fraser",
      role: "owner-broker",
      brokerageName: "Capital District Realty",
      market: "Ottawa",
      province: "ON",
      cellPhone: "6135550198",
      email: "owen.fraser@capitaldistrict.example",
      status: "replied",
      lastContactedAt: "2026-12-27T11:15:00.000Z",
      listings: [{ address: "220 Sparks Street, Ottawa, ON", url: "https://example.com/listings/220-sparks" }],
    },
    {
      ownerName: "Elena Vasquez",
      role: "founder-owner",
      brokerageName: "Labrador Coast Realty",
      market: "Happy Valley-Goose Bay",
      province: "NL",
      cellPhone: "7095550128",
      email: "elena.vasquez@labradorcoast.example",
      status: "call_booked",
      lastContactedAt: "2026-12-28T17:45:00.000Z",
      listings: [{ address: "4 Hamilton River Road, Happy Valley-Goose Bay, NL", url: "https://example.com/listings/4-hamilton" }],
    },
    {
      ownerName: "Marc Ellis",
      role: "owner-broker",
      brokerageName: "Grand Lake Realty",
      market: "Gander",
      province: "NL",
      cellPhone: null,
      email: "marc.ellis@grandlake.example",
      status: "new",
      listings: [{ address: "22 Roe Avenue, Gander, NL", url: "https://example.com/listings/22-roe" }],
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
      status: row.status,
      listings: row.listings,
      sources: [
        {
          url: "https://example.com/brokerage-directory",
          label: "Public brokerage directory",
          fetchedOn: "2026-12-18",
        },
      ],
      notes:
        index === 0
          ? appendLoggedActivity(
              [
                "Overview: Independent brokerage serving western Newfoundland with residential resale and relocation.",
                "Size: About 12 agents plus two owner-brokers.",
                "Market and focus: Corner Brook and the Bay of Islands. Family homes and waterfront listings.",
                "Online presence: Public brokerage site and directory listings.",
                "Fit for Tsplits™: Owner-led shop that still books listing appointments by phone.",
                "Source: Public brokerage directory, fetched 2026-12-18.",
              ].join("\n"),
              {
                kind: "call",
                at: "2026-12-21T15:00:00.000Z",
                title: "Intro call with Darren Brake",
                detail: "Asked for a Nice Listing on 18 West Street.",
                dueAt: null,
              },
            )
          : null,
    });
    return {
      id: `00000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
      ...normalized,
      lastContactedAt: row.lastContactedAt ?? null,
      researchSample: index < 4,
      createdAt: now,
      updatedAt: now,
    };
  });
}

function seedMail(contacts: OutreachCrmContact[]): {
  sentEmails: Record<string, LocalEmail[]>;
  inboundEmails: Record<string, LocalEmail[]>;
} {
  const sentEmails: Record<string, LocalEmail[]> = {};
  const inboundEmails: Record<string, LocalEmail[]> = {};
  const emailed = contacts.find((contact) => contact.ownerName === "Noémy Morneau");
  const replied = contacts.find((contact) => contact.ownerName === "Morgan Bailey");
  if (emailed) {
    sentEmails[emailed.id] = [
      {
        id: "local-sent-1",
        subject: "Nice Listing… 42 Rue Principale",
        to_emails: [emailed.email],
        sent_at: "2026-12-22T14:10:00.000Z",
      },
    ];
  }
  if (replied) {
    sentEmails[replied.id] = [
      {
        id: "local-sent-2",
        subject: "Nice Listing… 12 West Street",
        to_emails: [replied.email],
        sent_at: "2026-12-23T13:00:00.000Z",
      },
    ];
    inboundEmails[replied.id] = [
      {
        id: "local-in-1",
        subject: "Re: Nice Listing… 12 West Street",
        from_email: replied.email,
        received_at: "2026-12-24T16:40:00.000Z",
      },
    ];
  }
  return { sentEmails, inboundEmails };
}

function state(): LocalState {
  if (!globalStore.__outreachCrmLocal) {
    const contacts = seedContacts();
    const mail = seedMail(contacts);
    globalStore.__outreachCrmLocal = {
      contacts,
      holdUntil: DEFAULT_NOVA_SCOTIA_HOLD_UNTIL,
      sentBrokerageKeys: contacts.filter((contact) => contact.status !== "new").map((contact) => contact.brokerageKey),
      sentEmails: mail.sentEmails,
      inboundEmails: mail.inboundEmails,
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

export function localPatch(
  id: string,
  patch: {
    status?: string | null;
    researchSample?: boolean;
    lastContactedAt?: string | null;
    notes?: string | null;
    ownerName?: string;
    role?: string;
    cellPhone?: string | null;
    officePhone?: string | null;
    email?: string | null;
    brokerageName?: string;
    market?: string | null;
    province?: string | null;
    country?: string | null;
    address?: string | null;
  },
): { ok: true; contact: OutreachCrmContact } | { ok: false; error: string } {
  const current = localGetContact(id);
  if (!current) return { ok: false, error: "not_found" };
  const next: OutreachCrmContact = {
    ...current,
    ownerName: patch.ownerName?.trim() || current.ownerName,
    role: patch.role ? parseOutreachRole(patch.role) : current.role,
    cellPhone: patch.cellPhone === undefined ? current.cellPhone : (patch.cellPhone || "").trim() || null,
    officePhone: patch.officePhone === undefined ? current.officePhone : (patch.officePhone || "").trim() || null,
    email: patch.email === undefined ? current.email : (patch.email || "").trim().toLowerCase() || null,
    brokerageName: patch.brokerageName?.trim() || current.brokerageName,
    market: patch.market === undefined ? current.market : (patch.market || "").trim() || null,
    province: patch.province === undefined ? current.province : (patch.province || "").trim() || null,
    country: patch.country?.trim() || current.country,
    address: patch.address === undefined ? current.address : (patch.address || "").trim() || null,
    notes: patch.notes === undefined ? current.notes : (patch.notes || "").trim() || null,
    status: patch.status ? parseOutreachStatus(patch.status) : current.status,
    researchSample: patch.researchSample === undefined ? current.researchSample : patch.researchSample,
    lastContactedAt: patch.lastContactedAt === undefined ? current.lastContactedAt : patch.lastContactedAt,
    updatedAt: new Date().toISOString(),
  };
  const keyed = normalizeContactInput({
    ownerName: next.ownerName,
    role: next.role,
    brokerageName: next.brokerageName,
    province: next.province,
    market: next.market,
    email: next.email,
    cellPhone: next.cellPhone,
    officePhone: next.officePhone,
    country: next.country,
    address: next.address,
    notes: next.notes,
    status: next.status,
    listings: next.listings,
    sources: next.sources,
  });
  next.brokerageKey = keyed.brokerageKey;
  next.province = keyed.province;
  const clash = localFindByKey(next.brokerageKey);
  if (clash && clash.id !== id) return { ok: false, error: "duplicate_brokerage" };
  state().contacts = state().contacts.map((contact) => (contact.id === id ? next : contact));
  return { ok: true, contact: next };
}

export function localMarkEmailed(id: string): void {
  const current = localGetContact(id);
  if (!current) return;
  current.status = "emailed" satisfies OutreachCrmStatus;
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

export function localSentEmails(contactId: string): LocalEmail[] {
  return state().sentEmails[contactId] || [];
}

export function localInboundEmails(contactId: string): LocalEmail[] {
  return state().inboundEmails[contactId] || [];
}
