"use server";

import { revalidatePath } from "next/cache";
import { requireAdminScope } from "@/lib/admin-auth";
import { sendNiceListingOutreach } from "@/lib/email";
import { buildNiceListingEmail, streetFromListingAddress } from "@/lib/outreach/nice-listing";
import { parseOutreachCrmCsv, previewOutreachCrmImport } from "@/lib/outreach-crm/csv";
import { marketSendGate } from "@/lib/outreach-crm/market-rules";
import { ownerFirstName } from "@/lib/outreach-crm/model";
import { resolveOutreachSendRoute } from "@/lib/outreach-crm/send-routing";
import {
  brokerageAlreadyReceivedOutreach,
  createOutreachCrmContact,
  findOutreachCrmContactByKey,
  getNovaScotiaHoldUntil,
  getOutreachCrmContact,
  listOutreachCrmBrokerageKeys,
  bulkSetOutreachCrmStatus,
  markOutreachCrmContactEmailed,
  patchOutreachCrmContact,
  setNovaScotiaHoldUntil,
  setOutreachCrmContactStatus,
  setOutreachCrmResearchSample,
  updateOutreachCrmContact,
} from "@/lib/outreach-crm/store";
import { brokerageDedupeKey } from "@/lib/outreach-crm/dedupe";
import { appendLoggedActivity, joinContactNotes, splitContactNotes, type OutreachCrmLoggedKind } from "@/lib/outreach-crm/activity";
import type { OutreachCrmContactInput } from "@/lib/outreach-crm/model";
import { parseOutreachStatus } from "@/lib/outreach-crm/model";

async function requireCrmAdmin() {
  await requireAdminScope("dashboard");
}

function revalidateCrm(id?: string) {
  revalidatePath("/admin/crm");
  if (id) revalidatePath(`/admin/crm/${id}`);
}

export async function saveOutreachCrmContactAction(
  input: OutreachCrmContactInput & { id?: string },
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  try {
    await requireCrmAdmin();
    const result = input.id
      ? await updateOutreachCrmContact(input.id, input)
      : await createOutreachCrmContact(input);
    if (!result.ok) return result;
    revalidateCrm(result.contact.id);
    return { ok: true, id: result.contact.id };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Could not save the contact." };
  }
}

export async function checkOutreachCrmDuplicateAction(input: {
  brokerageName: string;
  province: string;
  excludeId?: string;
}): Promise<{ duplicate: boolean }> {
  await requireCrmAdmin();
  const key = brokerageDedupeKey(input.brokerageName, input.province);
  if (!key) return { duplicate: false };
  const existing = await findOutreachCrmContactByKey(key);
  return { duplicate: Boolean(existing && existing.id !== input.excludeId) };
}

export async function previewOutreachCrmImportAction(csvText: string) {
  await requireCrmAdmin();
  const parsed = parseOutreachCrmCsv(csvText);
  if (parsed.error) return { ok: false as const, error: parsed.error, rows: [] };
  const [keys, hold] = await Promise.all([listOutreachCrmBrokerageKeys(), getNovaScotiaHoldUntil()]);
  return {
    ok: true as const,
    error: null,
    rows: previewOutreachCrmImport({
      rows: parsed.rows,
      existingKeys: keys,
      novaScotiaHoldUntil: hold,
    }),
  };
}

export async function importOutreachCrmCsvAction(csvText: string) {
  try {
    await requireCrmAdmin();
    const preview = await previewOutreachCrmImportAction(csvText);
    if (!preview.ok) return { ok: false as const, error: preview.error, imported: 0 };
    let imported = 0;
    for (const row of preview.rows) {
      if (!row.importable) continue;
      const created = await createOutreachCrmContact({
        ownerName: row.contactName,
        role: row.role,
        cellPhone: row.phone,
        email: row.email,
        brokerageName: row.brokerage,
        market: row.city,
        province: row.province,
        country: "Canada",
        address: row.address,
        listings: row.address ? [{ address: row.address, url: null }] : [],
        notes: row.dateFound ? `Found ${row.dateFound}` : null,
        sources: [],
      });
      if (created.ok) imported += 1;
    }
    revalidateCrm();
    return { ok: true as const, imported };
  } catch (error) {
    return { ok: false as const, error: error instanceof Error ? error.message : "Import failed.", imported: 0 };
  }
}

export async function saveNovaScotiaHoldAction(date: string) {
  try {
    await requireCrmAdmin();
    const result = await setNovaScotiaHoldUntil(date);
    if (result.ok) revalidateCrm();
    return result;
  } catch (error) {
    return { ok: false as const, error: error instanceof Error ? error.message : "Could not save the hold date." };
  }
}

export async function previewNiceListingAction(input: { contactId: string; listingAddress: string }) {
  try {
    await requireCrmAdmin();
    const contact = await getOutreachCrmContact(input.contactId);
    if (!contact) return { ok: false as const, error: "not_found" };
    const listingAddress = input.listingAddress.trim();
    if (!listingAddress) return { ok: false as const, error: "need_listing" };
    const hold = await getNovaScotiaHoldUntil();
    const gate = marketSendGate(contact.province, { novaScotiaHoldUntil: hold });
    if (!gate.allowed) return { ok: false as const, error: gate.reason, gateLabel: gate.label };
    if (await brokerageAlreadyReceivedOutreach(contact.brokerageKey)) {
      return { ok: false as const, error: "already_emailed" };
    }
    const firstName = ownerFirstName(contact.ownerName);
    if (!firstName) return { ok: false as const, error: "missing_fields" };
    const email = buildNiceListingEmail({
      firstName,
      listingAddress,
      streetForSubject: streetFromListingAddress(listingAddress),
    });
    const route = resolveOutreachSendRoute({ contactEmail: contact.email });
    if (!route.testRouted && !contact.email) return { ok: false as const, error: "need_email" };
    return {
      ok: true as const,
      preview: {
        subject: email.subject,
        text: email.text,
        html: email.html,
        firstName,
        listingAddress,
        street: streetFromListingAddress(listingAddress),
        testRouted: route.testRouted,
        recipients: route.recipients,
        intendedRecipient: route.intendedRecipient,
        kind: route.kind,
      },
    };
  } catch (error) {
    return { ok: false as const, error: error instanceof Error ? error.message : "Could not build the preview." };
  }
}

export async function sendNiceListingAction(input: { contactId: string; listingAddress: string }) {
  try {
    await requireCrmAdmin();
    const preview = await previewNiceListingAction(input);
    if (!preview.ok) return preview;
    const contact = await getOutreachCrmContact(input.contactId);
    if (!contact) return { ok: false as const, error: "not_found" };
    if (preview.preview.recipients.length === 0) return { ok: false as const, error: "need_email" };

    let lastError: string | null = null;
    let sentAny = false;
    for (const to of preview.preview.recipients) {
      const sent = await sendNiceListingOutreach({
        to,
        firstName: preview.preview.firstName,
        listingAddress: preview.preview.listingAddress,
        streetForSubject: preview.preview.street,
        kind: preview.preview.kind,
        outreachContactId: contact.id,
      });
      if (sent.sent) sentAny = true;
      else lastError = sent.error || "send_failed";
    }
    if (!sentAny) return { ok: false as const, error: lastError || "send_failed" };
    await markOutreachCrmContactEmailed(contact.id);
    revalidateCrm(contact.id);
    revalidatePath("/admin/email");
    return { ok: true as const, testRouted: preview.preview.testRouted };
  } catch (error) {
    return { ok: false as const, error: error instanceof Error ? error.message : "The email could not be sent." };
  }
}

export async function updateOutreachCrmStatusAction(input: {
  contactId: string;
  status: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await requireCrmAdmin();
    const result = await setOutreachCrmContactStatus(input.contactId, parseOutreachStatus(input.status));
    if (!result.ok) return result;
    revalidateCrm(input.contactId);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Could not update the status." };
  }
}

export async function bulkUpdateOutreachCrmStatusAction(input: {
  ids: string[];
  status: string;
}): Promise<{ ok: true; updated: number } | { ok: false; error: string }> {
  try {
    await requireCrmAdmin();
    const result = await bulkSetOutreachCrmStatus(input.ids, parseOutreachStatus(input.status));
    if (result.ok) revalidateCrm();
    return result;
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Could not update the selected contacts." };
  }
}

export async function bulkMarkOutreachCrmSampleAction(input: {
  ids: string[];
}): Promise<{ ok: true; updated: number } | { ok: false; error: string }> {
  try {
    await requireCrmAdmin();
    const result = await setOutreachCrmResearchSample(input.ids, true);
    if (result.ok) revalidateCrm();
    return result;
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Could not mark the research sample." };
  }
}

export async function patchOutreachCrmFieldAction(input: {
  contactId: string;
  field: string;
  value: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await requireCrmAdmin();
    const field = input.field;
    const value = input.value;
    const patch: Record<string, string> = {};
    if (
      field === "ownerName" ||
      field === "role" ||
      field === "cellPhone" ||
      field === "officePhone" ||
      field === "email" ||
      field === "brokerageName" ||
      field === "market" ||
      field === "province" ||
      field === "country" ||
      field === "address" ||
      field === "notes" ||
      field === "status"
    ) {
      patch[field] = value;
    } else {
      return { ok: false, error: "unknown_field" };
    }
    if (field === "notes") {
      const current = await getOutreachCrmContact(input.contactId);
      if (!current) return { ok: false, error: "not_found" };
      patch.notes = joinContactNotes(value, splitContactNotes(current.notes).activities);
    }
    const result = await patchOutreachCrmContact(input.contactId, patch);
    if (!result.ok) return result;
    revalidateCrm(input.contactId);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Could not save the field." };
  }
}

export async function logOutreachCrmActivityAction(input: {
  contactId: string;
  kind: OutreachCrmLoggedKind;
  title: string;
  detail?: string;
  dueAt?: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await requireCrmAdmin();
    const contact = await getOutreachCrmContact(input.contactId);
    if (!contact) return { ok: false, error: "not_found" };
    const title = input.title.trim();
    if (!title) return { ok: false, error: "missing_fields" };
    const now = new Date().toISOString();
    const notes = appendLoggedActivity(contact.notes, {
      kind: input.kind,
      at: now,
      title,
      detail: input.detail || null,
      dueAt: input.dueAt || null,
    });
    const result = await patchOutreachCrmContact(input.contactId, {
      notes,
      lastContactedAt: input.kind === "call" ? now : contact.lastContactedAt,
    });
    if (!result.ok) return result;
    revalidateCrm(input.contactId);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Could not save the activity." };
  }
}
