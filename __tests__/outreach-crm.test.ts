import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { brokerageDedupeKey, sameBrokerage } from "@/lib/outreach-crm/dedupe";
import { parseOutreachCrmCsv, previewOutreachCrmImport } from "@/lib/outreach-crm/csv";
import {
  appendLoggedActivity,
  CRM_ACTIVITY_MARK,
  joinContactNotes,
  previewContactNotes,
  replaceFreeNotes,
  splitContactNotes,
} from "@/lib/outreach-crm/activity";
import { filterCrmContacts, parseCrmFilters, pickOnePerMarket, researchSampleIds, sortCrmContacts } from "@/lib/outreach-crm/filters";
import { formatCrmPhone } from "@/lib/outreach-crm/format";
import {
  DEFAULT_NOVA_SCOTIA_HOLD_UNTIL,
  marketSendGate,
  normalizeProvince,
  provincePriorityRank,
} from "@/lib/outreach-crm/market-rules";
import { listingStreet, ownerFirstName, phonesMatch, type OutreachCrmContact } from "@/lib/outreach-crm/model";
import {
  OUTREACH_TESTING_ENDS_ON,
  resolveOutreachSendRoute,
  shouldRouteOutreachToTestRecipients,
} from "@/lib/outreach-crm/send-routing";
import { niceListingSubject, streetFromListingAddress } from "@/lib/outreach/nice-listing";
import { DEFAULT_OUTREACH_TEST_RECIPIENTS } from "@/lib/outreach/test-recipients";
import { outreachCrmCopy } from "@/lib/outreach-crm/copy";
import { getAdminNavItems } from "@/lib/admin-nav";
import { getAdminAccountByFastCode } from "@/lib/admin-constants";
import { accountCanAccessAdminPath } from "@/lib/admin-route-access";

function contact(partial: Partial<OutreachCrmContact> & Pick<OutreachCrmContact, "id" | "brokerageName">): OutreachCrmContact {
  return {
    ownerName: "Pat Owner",
    role: "owner-broker",
    cellPhone: null,
    officePhone: null,
    email: "pat@example.com",
    brokerageKey: brokerageDedupeKey(partial.brokerageName, partial.province || "NL"),
    market: "Corner Brook",
    province: "NL",
    country: "Canada",
    address: null,
    notes: null,
    status: "new",
    lastContactedAt: null,
    researchSample: false,
    listings: [],
    sources: [],
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
    ...partial,
  };
}

describe("outreach CRM brokerage dedupe", () => {
  it("keys by normalized brokerage name plus province, not email", () => {
    expect(brokerageDedupeKey("Royal LePage Atlantic Inc.", "Newfoundland")).toBe(
      brokerageDedupeKey("royal lepage atlantic", "NL"),
    );
    expect(sameBrokerage(
      { brokerageName: "Harbour Realty", province: "NS" },
      { brokerageName: "Harbour Realty Ltd", province: "Nova Scotia" },
    )).toBe(true);
    expect(brokerageDedupeKey("Harbour Realty", "NS")).not.toBe(brokerageDedupeKey("Harbour Realty", "NB"));
  });

  it("warns on CSV duplicates by brokerage key", () => {
    const csv = `brokerage,contact_name,role,email,phone,city,province,address,date_found
Harbour Realty,Ann Lee,owner-broker,a@example.com,7095550100,Corner Brook,NL,12 Main St,2026-12-01
Harbour Realty Ltd,Bob Cole,founder-owner,b@example.com,7095550101,Corner Brook,NL,14 Main St,2026-12-02
North Star,Cara Dunn,owner-broker,c@example.com,9025550100,Halifax,NS,1 Water St,2026-12-03
 fleur,Dan Roy,owner-broker,d@example.com,5145550100,Montreal,QC,9 Rue,2026-12-04
`;
    const parsed = parseOutreachCrmCsv(csv);
    expect(parsed.error).toBeNull();
    const preview = previewOutreachCrmImport({
      rows: parsed.rows,
      existingKeys: [],
      novaScotiaHoldUntil: DEFAULT_NOVA_SCOTIA_HOLD_UNTIL,
      now: new Date("2026-12-30T12:00:00Z"),
    });
    expect(preview[1]?.duplicate).toBe(true);
    expect(preview[2]?.held).toBe(true);
    expect(preview[3]?.blocked).toBe(true);
    expect(outreachCrmCopy("de").blockedQuebec).toContain("Französisch");
    expect(preview[0]?.importable).toBe(true);
  });
});

describe("outreach CRM market rules", () => {
  it("prioritizes NL, PE, NB, then ON and blocks Quebec", () => {
    expect(normalizeProvince("PEI")).toBe("PE");
    expect(provincePriorityRank("NL")).toBeLessThan(provincePriorityRank("PE"));
    expect(provincePriorityRank("PE")).toBeLessThan(provincePriorityRank("NB"));
    expect(provincePriorityRank("NB")).toBeLessThan(provincePriorityRank("ON"));
    const quebec = marketSendGate("Quebec");
    expect(quebec.allowed).toBe(false);
    if (!quebec.allowed) expect(quebec.label).toBe("blocked: French only");
  });

  it("holds Nova Scotia until the admin date", () => {
    const held = marketSendGate("NS", {
      now: new Date("2026-12-30T00:00:00Z"),
      novaScotiaHoldUntil: "2027-02-15",
    });
    expect(held.allowed).toBe(false);
    if (!held.allowed) expect(held.reason).toBe("nova_scotia_held");
    const open = marketSendGate("NS", {
      now: new Date("2027-02-15T00:00:00Z"),
      novaScotiaHoldUntil: "2027-02-15",
    });
    expect(open.allowed).toBe(true);
  });
});

describe("Nice Listing subject", () => {
  it("uses the street before the first comma", () => {
    expect(streetFromListingAddress("12 Water Street, Corner Brook, NL")).toBe("12 Water Street");
    expect(niceListingSubject(streetFromListingAddress("12 Water Street, Corner Brook, NL"))).toBe(
      "Nice Listing… 12 Water Street",
    );
    expect(listingStreet("88 King Street, Charlottetown")).toBe("88 King Street");
    expect(ownerFirstName("Morgan Bailey")).toBe("Morgan");
  });
});

describe("outreach test-recipient routing", () => {
  it("routes to the test allowlist until Dec 31 2026 and while live send is off", () => {
    expect(OUTREACH_TESTING_ENDS_ON).toBe("2026-12-31");
    expect(shouldRouteOutreachToTestRecipients({ now: new Date("2026-12-30T15:00:00Z"), liveSend: true })).toBe(true);
    expect(shouldRouteOutreachToTestRecipients({ now: new Date("2027-01-02T15:00:00Z"), liveSend: false })).toBe(true);
    expect(shouldRouteOutreachToTestRecipients({ now: new Date("2027-01-02T15:00:00Z"), liveSend: true })).toBe(false);

    const testing = resolveOutreachSendRoute({
      contactEmail: "broker@example.com",
      now: new Date("2026-12-30T15:00:00Z"),
      liveSend: true,
      testRecipientsRaw: "",
    });
    expect(testing.testRouted).toBe(true);
    expect(testing.kind).toBe("test");
    expect(testing.recipients).toEqual([...DEFAULT_OUTREACH_TEST_RECIPIENTS]);
    expect(testing.intendedRecipient).toBe("broker@example.com");

    const live = resolveOutreachSendRoute({
      contactEmail: "broker@example.com",
      now: new Date("2027-01-02T15:00:00Z"),
      liveSend: true,
    });
    expect(live.testRouted).toBe(false);
    expect(live.kind).toBe("outreach");
    expect(live.recipients).toEqual(["broker@example.com"]);
  });
});

describe("outreach CRM list helpers", () => {
  it("sorts contacts with a cell number first and can pick one per market", () => {
    const rows = sortCrmContacts([
      contact({ id: "1", brokerageName: "A", cellPhone: null, market: "Gander", province: "NL" }),
      contact({ id: "2", brokerageName: "B", cellPhone: "7095550199", market: "Gander", province: "NL" }),
      contact({ id: "3", brokerageName: "C", cellPhone: "9025550100", market: "Charlottetown", province: "PE" }),
    ]);
    expect(rows[0]?.cellPhone).toBeTruthy();
    const one = pickOnePerMarket(rows);
    expect(one).toHaveLength(2);
    expect(researchSampleIds(one).size).toBe(2);
    const owners = filterCrmContacts(
      [contact({ id: "4", brokerageName: "D", role: "other" }), contact({ id: "5", brokerageName: "E", role: "founder-owner" })],
      { ownersOnly: true, hasCell: false, market: "", province: "", status: "", onePerMarket: false },
    );
    expect(owners.map((row) => row.id)).toEqual(["5"]);
  });

  it("matches phones by the last 10 digits", () => {
    expect(phonesMatch("+1 (709) 555-0199", "7095550199")).toBe(true);
  });

  it("formats cell numbers and applies saved views plus search", () => {
    expect(formatCrmPhone("7096321415")).toBe("(709) 632-1415");
    const rows = [
      contact({ id: "1", brokerageName: "A", ownerName: "Darren Brake", cellPhone: "7096321415", status: "new" }),
      contact({ id: "2", brokerageName: "B", ownerName: "Riley Chen", cellPhone: null, status: "sms_due", lastContactedAt: "2026-12-21T00:00:00.000Z" }),
    ];
    const searched = filterCrmContacts(rows, { search: "632-1415" });
    expect(searched.map((row) => row.id)).toEqual(["1"]);
    const sms = filterCrmContacts(rows, parseCrmFilters({ saved: "needs_sms" }));
    expect(sms.map((row) => row.id)).toEqual(["2"]);
    const fresh = filterCrmContacts(rows, parseCrmFilters({ saved: "not_contacted" }));
    expect(fresh.map((row) => row.id)).toEqual(["1"]);
  });

  it("stores logged notes beside freeform contact notes", () => {
    const notes = appendLoggedActivity("Priority market.", {
      kind: "call",
      at: "2026-12-21T15:00:00.000Z",
      title: "Intro call",
      detail: "Asked for a listing.",
    });
    const split = splitContactNotes(notes);
    expect(split.freeNotes).toBe("Priority market.");
    expect(split.activities[0]?.title).toBe("Intro call");
  });

  it("round-trips multi-line brokerage profile notes without an activity block", () => {
    const profile = [
      "Overview: Independent brokerage serving western Newfoundland.",
      "Size: About 12 agents plus two owner-brokers.",
      "Market and focus: Corner Brook and the Bay of Islands.",
      "Online presence: Public brokerage site and directory listings.",
      "Fit for Tsplits™: Owner-led shop that still books listing appointments by phone.",
      "Source: Public brokerage directory, fetched 2026-12-18.",
    ].join("\n");
    expect(splitContactNotes(profile).freeNotes).toBe(profile);
    expect(splitContactNotes(profile).activities).toEqual([]);
    expect(replaceFreeNotes(null, profile)).toBe(profile);
    expect(joinContactNotes(profile, [])).toBe(profile);
    expect(previewContactNotes(profile, 40)).toMatch(/^Overview: Independent brokerage/);
    expect(previewContactNotes(profile, 40)).not.toContain("\n");
  });

  it("round-trips multi-line notes and keeps the activity block byte for byte", () => {
    const originalProfile = "Overview: Old profile.\nSize: 4 agents.";
    const stored = appendLoggedActivity(originalProfile, {
      id: "act-seed-1",
      kind: "call",
      at: "2026-12-21T15:00:00.000Z",
      title: "Intro call",
      detail: "Asked for a listing.",
    });
    const suffix = stored.slice(stored.indexOf(CRM_ACTIVITY_MARK));
    expect(suffix.startsWith(CRM_ACTIVITY_MARK)).toBe(true);
    expect(splitContactNotes(stored).freeNotes).toBe(originalProfile);

    const nextProfile = [
      "Overview: Independent brokerage serving western Newfoundland.",
      "Size: About 12 agents plus two owner-brokers.",
      "Fit for Tsplits™: Owner-led shop that still books listing appointments by phone.",
    ].join("\n");
    const updated = replaceFreeNotes(stored, nextProfile);
    expect(updated.slice(updated.indexOf(CRM_ACTIVITY_MARK))).toBe(suffix);
    expect(splitContactNotes(updated).freeNotes).toBe(nextProfile);
    expect(splitContactNotes(updated).activities[0]?.title).toBe("Intro call");
    expect(joinContactNotes(nextProfile, splitContactNotes(stored).activities)).toContain(nextProfile);
  });
});

describe("outreach CRM notes UI", () => {
  it("renders multi-line notes and edits them in a textarea", () => {
    const record = readFileSync(resolve("components/admin/outreach-crm/OutreachCrmRecordClient.tsx"), "utf8");
    expect(record).toContain("whitespace-pre-line");
    expect(record).toContain("crm-notes-display");
    expect(record).toContain("crm-notes-editor");
    expect(record).toContain("InlineNotesField");
    expect(record).toMatch(/<textarea[\s\S]*rows=\{10\}/);
    const form = readFileSync(resolve("components/admin/outreach-crm/OutreachCrmContactForm.tsx"), "utf8");
    expect(form).toMatch(/<textarea[\s\S]*rows=\{10\}/);
    expect(form).toContain("replaceFreeNotes");
    const actions = readFileSync(resolve("app/admin/crm/actions.ts"), "utf8");
    expect(actions).toContain("replaceFreeNotes(current.notes, value)");
    const list = readFileSync(resolve("components/admin/outreach-crm/OutreachCrmListClient.tsx"), "utf8");
    expect(list).not.toContain("contact.notes");
  });
});

describe("outreach CRM admin wiring", () => {
  it("adds CRM to the admin sidebar and keeps copy clean", () => {
    const items = getAdminNavItems(getAdminAccountByFastCode("ARUN"));
    expect(items.map((item) => item.href)).toContain("/admin/crm");
    expect(accountCanAccessAdminPath(getAdminAccountByFastCode("ARUN"), "/admin/crm")).toBe(true);
    expect(outreachCrmCopy("en").nav).toBe("CRM");
    expect(outreachCrmCopy("de").nav).toBe("CRM");
    const visible = (copy: ReturnType<typeof outreachCrmCopy>) =>
      JSON.stringify(copy, (key, value) => (key === "todo" ? undefined : value));
    expect(visible(outreachCrmCopy("en"))).not.toMatch(/—|Kyptronix|\bTODO\b|scraped|placeholder/i);
    expect(visible(outreachCrmCopy("de"))).not.toMatch(/—|Kyptronix|\bTODO\b|scraped|placeholder/i);
    const sql = readFileSync(resolve("supabase/migrations/139_outreach_crm.sql"), "utf8");
    expect(sql).toMatch(/outreach_crm_contacts/);
    expect(sql).toMatch(/brokerage_key/);
    expect(sql).toMatch(/outreach_contact_id/);
    const inbox = readFileSync(resolve("components/admin/AdminEmailInbox.tsx"), "utf8");
    expect(inbox).toContain("email-refresh");
    expect(inbox).toContain("/api/email/inbound");
  });
});
