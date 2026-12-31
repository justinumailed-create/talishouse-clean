import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseAdmin, isSupabaseAdminConfigured } from "@/lib/supabaseAdmin";
import { DEFAULT_NOVA_SCOTIA_HOLD_UNTIL, novaScotiaHoldUntil } from "./market-rules";
import {
  normalizeContactInput,
  parseOutreachRole,
  parseOutreachStatus,
  type OutreachCrmContact,
  type OutreachCrmContactInput,
  type OutreachCrmListing,
  type OutreachCrmSource,
  type OutreachCrmStatus,
} from "./model";
import {
  localAlreadySent,
  localCreate,
  localCrmEnabled,
  localFindByKey,
  localGetContact,
  localHoldUntil,
  localInboundEmails,
  localKeys,
  localListContacts,
  localMarkEmailed,
  localPatch,
  localSentEmails,
  localSetHoldUntil,
  localUpdate,
} from "./local-store";

const CONTACTS = "outreach_crm_contacts";
const LISTINGS = "outreach_crm_listings";
const SOURCES = "outreach_crm_sources";
const SETTINGS = "outreach_crm_settings";

function db(): SupabaseClient {
  return getSupabaseAdmin() as unknown as SupabaseClient;
}

function missingTable(message: string): boolean {
  return /outreach_crm_|schema cache|does not exist/i.test(message);
}

type ContactRow = {
  id: string;
  owner_name: string;
  role: string;
  cell_phone: string | null;
  office_phone: string | null;
  email: string | null;
  brokerage_name: string;
  brokerage_key: string;
  market: string | null;
  province: string | null;
  country: string | null;
  address: string | null;
  notes: string | null;
  status: string;
  last_contacted_at: string | null;
  research_sample: boolean | null;
  created_at: string;
  updated_at: string;
};

function mapContact(
  row: ContactRow,
  listings: OutreachCrmListing[],
  sources: OutreachCrmSource[],
): OutreachCrmContact {
  return {
    id: row.id,
    ownerName: row.owner_name,
    role: parseOutreachRole(row.role),
    cellPhone: row.cell_phone,
    officePhone: row.office_phone,
    email: row.email,
    brokerageName: row.brokerage_name,
    brokerageKey: row.brokerage_key,
    market: row.market,
    province: row.province,
    country: row.country || "Canada",
    address: row.address,
    notes: row.notes,
    status: parseOutreachStatus(row.status),
    lastContactedAt: row.last_contacted_at,
    researchSample: Boolean(row.research_sample),
    listings,
    sources,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function loadChildren(contactIds: string[]): Promise<{
  listings: Map<string, OutreachCrmListing[]>;
  sources: Map<string, OutreachCrmSource[]>;
}> {
  const listings = new Map<string, OutreachCrmListing[]>();
  const sources = new Map<string, OutreachCrmSource[]>();
  if (contactIds.length === 0) return { listings, sources };

  const [{ data: listingRows, error: listingError }, { data: sourceRows, error: sourceError }] = await Promise.all([
    db().from(LISTINGS).select("*").in("contact_id", contactIds).order("sort_order", { ascending: true }),
    db().from(SOURCES).select("*").in("contact_id", contactIds),
  ]);
  if (listingError) throw new Error(listingError.message);
  if (sourceError) throw new Error(sourceError.message);

  for (const row of (listingRows || []) as Array<Record<string, unknown>>) {
    const contactId = String(row.contact_id);
    const list = listings.get(contactId) || [];
    list.push({
      id: String(row.id),
      address: String(row.address || ""),
      url: (row.url as string | null) ?? null,
    });
    listings.set(contactId, list);
  }
  for (const row of (sourceRows || []) as Array<Record<string, unknown>>) {
    const contactId = String(row.contact_id);
    const list = sources.get(contactId) || [];
    list.push({
      id: String(row.id),
      url: String(row.url || ""),
      label: String(row.label || ""),
      fetchedOn: (row.fetched_on as string | null) ?? null,
    });
    sources.set(contactId, list);
  }
  return { listings, sources };
}

async function replaceChildren(
  contactId: string,
  listings: OutreachCrmListing[],
  sources: OutreachCrmSource[],
): Promise<void> {
  const delListings = await db().from(LISTINGS).delete().eq("contact_id", contactId);
  if (delListings.error) throw new Error(delListings.error.message);
  const delSources = await db().from(SOURCES).delete().eq("contact_id", contactId);
  if (delSources.error) throw new Error(delSources.error.message);
  if (listings.length) {
    const inserted = await db().from(LISTINGS).insert(
      listings.map((listing, index) => ({
        contact_id: contactId,
        address: listing.address,
        url: listing.url,
        sort_order: index,
      })),
    );
    if (inserted.error) throw new Error(inserted.error.message);
  }
  if (sources.length) {
    const inserted = await db().from(SOURCES).insert(
      sources.map((source) => ({
        contact_id: contactId,
        url: source.url,
        label: source.label,
        fetched_on: source.fetchedOn,
      })),
    );
    if (inserted.error) throw new Error(inserted.error.message);
  }
}

export async function listOutreachCrmContacts(): Promise<{
  contacts: OutreachCrmContact[];
  error: string | null;
  missing: boolean;
}> {
  if (localCrmEnabled()) {
    return { contacts: localListContacts(), error: null, missing: false };
  }
  if (!isSupabaseAdminConfigured()) {
    return { contacts: [], error: "CRM storage is not configured.", missing: true };
  }
  try {
    const { data, error } = await db().from(CONTACTS).select("*").order("brokerage_name", { ascending: true });
    if (error) throw new Error(error.message);
    const rows = (data || []) as ContactRow[];
    const children = await loadChildren(rows.map((row) => row.id));
    return {
      contacts: rows.map((row) =>
        mapContact(row, children.listings.get(row.id) || [], children.sources.get(row.id) || []),
      ),
      error: null,
      missing: false,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "CRM storage is not available.";
    if (missingTable(message)) return { contacts: [], error: null, missing: true };
    return { contacts: [], error: message, missing: false };
  }
}

export async function getOutreachCrmContact(id: string): Promise<OutreachCrmContact | null> {
  if (localCrmEnabled()) return localGetContact(id);
  if (!isSupabaseAdminConfigured()) return null;
  const { data, error } = await db().from(CONTACTS).select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  const children = await loadChildren([id]);
  return mapContact(data as ContactRow, children.listings.get(id) || [], children.sources.get(id) || []);
}

export async function findOutreachCrmContactByKey(brokerageKey: string): Promise<OutreachCrmContact | null> {
  if (localCrmEnabled()) return localFindByKey(brokerageKey);
  if (!brokerageKey || !isSupabaseAdminConfigured()) return null;
  const { data, error } = await db().from(CONTACTS).select("*").eq("brokerage_key", brokerageKey).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  const row = data as ContactRow;
  const children = await loadChildren([row.id]);
  return mapContact(row, children.listings.get(row.id) || [], children.sources.get(row.id) || []);
}

export async function listOutreachCrmBrokerageKeys(): Promise<string[]> {
  if (localCrmEnabled()) return localKeys();
  if (!isSupabaseAdminConfigured()) return [];
  const { data, error } = await db().from(CONTACTS).select("brokerage_key");
  if (error) {
    if (missingTable(error.message)) return [];
    throw new Error(error.message);
  }
  return ((data || []) as Array<{ brokerage_key: string }>).map((row) => row.brokerage_key);
}

export async function createOutreachCrmContact(
  input: OutreachCrmContactInput,
): Promise<{ ok: true; contact: OutreachCrmContact } | { ok: false; error: string }> {
  if (localCrmEnabled()) return localCreate(input);
  const normalized = normalizeContactInput(input);
  if (!normalized.ownerName || !normalized.brokerageName || !normalized.brokerageKey) {
    return { ok: false, error: "missing_fields" };
  }
  const existing = await findOutreachCrmContactByKey(normalized.brokerageKey);
  if (existing) return { ok: false, error: "duplicate_brokerage" };

  const { data, error } = await db()
    .from(CONTACTS)
    .insert({
      owner_name: normalized.ownerName,
      role: normalized.role,
      cell_phone: normalized.cellPhone,
      office_phone: normalized.officePhone,
      email: normalized.email,
      brokerage_name: normalized.brokerageName,
      brokerage_key: normalized.brokerageKey,
      market: normalized.market,
      province: normalized.province,
      country: normalized.country,
      address: normalized.address,
      notes: normalized.notes,
      status: normalized.status,
    })
    .select("*")
    .maybeSingle();
  if (error) {
    if (/duplicate|unique/i.test(error.message)) return { ok: false, error: "duplicate_brokerage" };
    return { ok: false, error: error.message };
  }
  if (!data) return { ok: false, error: "insert_failed" };
  const row = data as ContactRow;
  await replaceChildren(row.id, normalized.listings, normalized.sources);
  const contact = await getOutreachCrmContact(row.id);
  if (!contact) return { ok: false, error: "insert_failed" };
  return { ok: true, contact };
}

export async function updateOutreachCrmContact(
  id: string,
  input: OutreachCrmContactInput,
): Promise<{ ok: true; contact: OutreachCrmContact } | { ok: false; error: string }> {
  if (localCrmEnabled()) return localUpdate(id, input);
  const current = await getOutreachCrmContact(id);
  if (!current) return { ok: false, error: "not_found" };
  const normalized = normalizeContactInput(input);
  if (!normalized.ownerName || !normalized.brokerageName || !normalized.brokerageKey) {
    return { ok: false, error: "missing_fields" };
  }
  if (normalized.brokerageKey !== current.brokerageKey) {
    const existing = await findOutreachCrmContactByKey(normalized.brokerageKey);
    if (existing && existing.id !== id) return { ok: false, error: "duplicate_brokerage" };
  }
  const { error } = await db()
    .from(CONTACTS)
    .update({
      owner_name: normalized.ownerName,
      role: normalized.role,
      cell_phone: normalized.cellPhone,
      office_phone: normalized.officePhone,
      email: normalized.email,
      brokerage_name: normalized.brokerageName,
      brokerage_key: normalized.brokerageKey,
      market: normalized.market,
      province: normalized.province,
      country: normalized.country,
      address: normalized.address,
      notes: normalized.notes,
      status: normalized.status,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);
  if (error) {
    if (/duplicate|unique/i.test(error.message)) return { ok: false, error: "duplicate_brokerage" };
    return { ok: false, error: error.message };
  }
  await replaceChildren(id, normalized.listings, normalized.sources);
  const contact = await getOutreachCrmContact(id);
  if (!contact) return { ok: false, error: "not_found" };
  return { ok: true, contact };
}

export async function patchOutreachCrmContact(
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
): Promise<{ ok: true; contact: OutreachCrmContact } | { ok: false; error: string }> {
  const current = await getOutreachCrmContact(id);
  if (!current) return { ok: false, error: "not_found" };
  if (localCrmEnabled()) return localPatch(id, patch);

  const nextInput = {
    ownerName: patch.ownerName ?? current.ownerName,
    role: patch.role ?? current.role,
    cellPhone: patch.cellPhone === undefined ? current.cellPhone : patch.cellPhone,
    officePhone: patch.officePhone === undefined ? current.officePhone : patch.officePhone,
    email: patch.email === undefined ? current.email : patch.email,
    brokerageName: patch.brokerageName ?? current.brokerageName,
    market: patch.market === undefined ? current.market : patch.market,
    province: patch.province === undefined ? current.province : patch.province,
    country: patch.country ?? current.country,
    address: patch.address === undefined ? current.address : patch.address,
    notes: patch.notes === undefined ? current.notes : patch.notes,
    status: patch.status ?? current.status,
    listings: current.listings,
    sources: current.sources,
  };
  const normalized = normalizeContactInput(nextInput);
  if (!normalized.ownerName || !normalized.brokerageName || !normalized.brokerageKey) {
    return { ok: false, error: "missing_fields" };
  }
  if (normalized.brokerageKey !== current.brokerageKey) {
    const existing = await findOutreachCrmContactByKey(normalized.brokerageKey);
    if (existing && existing.id !== id) return { ok: false, error: "duplicate_brokerage" };
  }
  const update: Record<string, unknown> = {
    owner_name: normalized.ownerName,
    role: normalized.role,
    cell_phone: normalized.cellPhone,
    office_phone: normalized.officePhone,
    email: normalized.email,
    brokerage_name: normalized.brokerageName,
    brokerage_key: normalized.brokerageKey,
    market: normalized.market,
    province: normalized.province,
    country: normalized.country,
    address: normalized.address,
    notes: normalized.notes,
    status: normalized.status,
    updated_at: new Date().toISOString(),
  };
  if (patch.researchSample !== undefined) update.research_sample = patch.researchSample;
  if (patch.lastContactedAt !== undefined) update.last_contacted_at = patch.lastContactedAt;
  const { error } = await db().from(CONTACTS).update(update).eq("id", id);
  if (error) {
    if (/duplicate|unique/i.test(error.message)) return { ok: false, error: "duplicate_brokerage" };
    return { ok: false, error: error.message };
  }
  const contact = await getOutreachCrmContact(id);
  if (!contact) return { ok: false, error: "not_found" };
  return { ok: true, contact };
}

export async function setOutreachCrmContactStatus(
  id: string,
  status: string,
): Promise<{ ok: true; contact: OutreachCrmContact } | { ok: false; error: string }> {
  return patchOutreachCrmContact(id, { status: parseOutreachStatus(status) });
}

export async function setOutreachCrmResearchSample(
  ids: readonly string[],
  researchSample: boolean,
): Promise<{ ok: true; updated: number } | { ok: false; error: string }> {
  let updated = 0;
  for (const id of ids) {
    const result = await patchOutreachCrmContact(id, { researchSample });
    if (!result.ok) return result;
    updated += 1;
  }
  return { ok: true, updated };
}

export async function bulkSetOutreachCrmStatus(
  ids: readonly string[],
  status: OutreachCrmStatus | string,
): Promise<{ ok: true; updated: number } | { ok: false; error: string }> {
  let updated = 0;
  for (const id of ids) {
    const result = await setOutreachCrmContactStatus(id, status);
    if (!result.ok) return result;
    updated += 1;
  }
  return { ok: true, updated };
}

export async function markOutreachCrmContactEmailed(id: string): Promise<void> {
  if (localCrmEnabled()) {
    localMarkEmailed(id);
    return;
  }
  await db()
    .from(CONTACTS)
    .update({
      status: "emailed",
      last_contacted_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);
}

export async function brokerageAlreadyReceivedOutreach(brokerageKey: string): Promise<boolean> {
  if (localCrmEnabled()) return localAlreadySent(brokerageKey);
  if (!brokerageKey || !isSupabaseAdminConfigured()) return false;
  const { data: contacts, error } = await db().from(CONTACTS).select("id").eq("brokerage_key", brokerageKey);
  if (error) {
    if (missingTable(error.message)) return false;
    throw new Error(error.message);
  }
  const ids = ((contacts || []) as Array<{ id: string }>).map((row) => row.id);
  if (ids.length === 0) return false;
  const sent = await db()
    .from("sent_emails")
    .select("id")
    .in("outreach_contact_id", ids)
    .in("kind", ["outreach", "test"])
    .eq("status", "sent")
    .limit(1);
  if (sent.error) {
    if (/outreach_contact_id|schema cache|does not exist/i.test(sent.error.message)) return false;
    throw new Error(sent.error.message);
  }
  return (sent.data || []).length > 0;
}

export async function getNovaScotiaHoldUntil(): Promise<string> {
  if (localCrmEnabled()) return localHoldUntil();
  if (!isSupabaseAdminConfigured()) return DEFAULT_NOVA_SCOTIA_HOLD_UNTIL;
  try {
    const { data, error } = await db().from(SETTINGS).select("nova_scotia_hold_until").eq("id", 1).maybeSingle();
    if (error) throw new Error(error.message);
    return novaScotiaHoldUntil((data as { nova_scotia_hold_until?: string } | null)?.nova_scotia_hold_until);
  } catch {
    return DEFAULT_NOVA_SCOTIA_HOLD_UNTIL;
  }
}

export async function setNovaScotiaHoldUntil(date: string): Promise<{ ok: true } | { ok: false; error: string }> {
  if (localCrmEnabled()) {
    localSetHoldUntil(date);
    return { ok: true };
  }
  const value = novaScotiaHoldUntil(date);
  const { error } = await db()
    .from(SETTINGS)
    .upsert({ id: 1, nova_scotia_hold_until: value, updated_at: new Date().toISOString() });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function listSentEmailsForContact(contact: OutreachCrmContact) {
  if (localCrmEnabled()) return localSentEmails(contact.id);
  if (!isSupabaseAdminConfigured()) return [];
  const { data, error } = await db()
    .from("sent_emails")
    .select("*")
    .eq("outreach_contact_id", contact.id)
    .order("sent_at", { ascending: false })
    .limit(100);
  if (!error) return (data || []) as Record<string, unknown>[];
  if (contact.email) {
    const fallback = await db()
      .from("sent_emails")
      .select("*")
      .contains("to_emails", [contact.email])
      .order("sent_at", { ascending: false })
      .limit(100);
    if (!fallback.error) return (fallback.data || []) as Record<string, unknown>[];
  }
  return [];
}

export async function listInboundEmailsForContact(contact: OutreachCrmContact) {
  if (localCrmEnabled()) return localInboundEmails(contact.id);
  if (!isSupabaseAdminConfigured() || !contact.email) return [];
  const { data, error } = await db()
    .from("inbound_emails")
    .select("*")
    .ilike("from_email", contact.email)
    .order("received_at", { ascending: false })
    .limit(100);
  if (error) return [];
  return (data || []) as Record<string, unknown>[];
}
