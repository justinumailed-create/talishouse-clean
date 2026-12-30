import { notFound } from "next/navigation";
import OutreachCrmRecordClient from "@/components/admin/outreach-crm/OutreachCrmRecordClient";
import { requireAdminScopePage } from "@/lib/admin-auth";
import { getLocale } from "@/lib/i18n/server";
import { outreachCrmCopy } from "@/lib/outreach-crm/copy";
import { marketSendGate } from "@/lib/outreach-crm/market-rules";
import { getNovaScotiaHoldUntil, getOutreachCrmContact } from "@/lib/outreach-crm/store";
import { loadOutreachCrmTimeline } from "@/lib/outreach-crm/timeline";

export const dynamic = "force-dynamic";

export default async function AdminCrmContactPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminScopePage("dashboard");
  const { id } = await params;
  const locale = (await getLocale()) === "de" ? "de" : "en";
  const copy = outreachCrmCopy(locale);
  const contact = await getOutreachCrmContact(id);
  if (!contact) notFound();
  const holdUntil = await getNovaScotiaHoldUntil();
  const gate = marketSendGate(contact.province, { novaScotiaHoldUntil: holdUntil });
  const timeline = await loadOutreachCrmTimeline(contact);
  const blockedReason = !gate.allowed
    ? gate.reason === "quebec_blocked"
      ? copy.blockedQuebec
      : gate.reason === "nova_scotia_held"
        ? `${copy.heldNovaScotia} ${holdUntil}`
        : gate.label
    : null;

  return (
    <OutreachCrmRecordClient
      copy={copy}
      locale={locale}
      contact={contact}
      timeline={timeline}
      blockedReason={blockedReason}
    />
  );
}
