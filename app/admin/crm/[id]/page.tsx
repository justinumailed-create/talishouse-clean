import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader, cardClass } from "@/components/admin/ui";
import OutreachCrmContactForm from "@/components/admin/outreach-crm/OutreachCrmContactForm";
import OutreachCrmSendPanel from "@/components/admin/outreach-crm/OutreachCrmSendPanel";
import { requireAdminScopePage } from "@/lib/admin-auth";
import { getLocale } from "@/lib/i18n/server";
import { outreachCrmCopy } from "@/lib/outreach-crm/copy";
import { marketSendGate } from "@/lib/outreach-crm/market-rules";
import { getNovaScotiaHoldUntil, getOutreachCrmContact } from "@/lib/outreach-crm/store";
import { loadOutreachCrmTimeline } from "@/lib/outreach-crm/timeline";

export const dynamic = "force-dynamic";

function when(iso: string | null, locale: "en" | "de"): string {
  if (!iso) return "";
  return new Intl.DateTimeFormat(locale === "de" ? "de-DE" : "en-CA", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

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
    <div className="space-y-6" data-testid="crm-contact-page">
      <PageHeader
        kicker={copy.kicker}
        title={contact.ownerName}
        subtitle={`${contact.brokerageName}${contact.market ? ` · ${contact.market}` : ""}`}
        actions={
          <Link href="/admin/crm" className="text-sm font-semibold text-[#046bd9]">
            {copy.back}
          </Link>
        }
      />

      <section className={`${cardClass} grid gap-3 p-5 sm:grid-cols-2`} data-testid="crm-contact-detail">
        <p><span className="text-xs uppercase tracking-wider text-neutral-500">{copy.role}</span><br />{copy.roleLabel[contact.role]}</p>
        <p><span className="text-xs uppercase tracking-wider text-neutral-500">{copy.status}</span><br />{copy.statusLabel[contact.status]}</p>
        <p><span className="text-xs uppercase tracking-wider text-neutral-500">{copy.cellPhone}</span><br />{contact.cellPhone || ""}</p>
        <p><span className="text-xs uppercase tracking-wider text-neutral-500">{copy.officePhone}</span><br />{contact.officePhone || ""}</p>
        <p><span className="text-xs uppercase tracking-wider text-neutral-500">{copy.email}</span><br />{contact.email || ""}</p>
        <p><span className="text-xs uppercase tracking-wider text-neutral-500">{copy.province}</span><br />{contact.province || ""} {!gate.allowed ? gate.label : ""}</p>
        <p><span className="text-xs uppercase tracking-wider text-neutral-500">{copy.country}</span><br />{contact.country}</p>
        <p><span className="text-xs uppercase tracking-wider text-neutral-500">{copy.lastContacted}</span><br />{when(contact.lastContactedAt, locale)}</p>
        <p className="sm:col-span-2"><span className="text-xs uppercase tracking-wider text-neutral-500">{copy.address}</span><br />{contact.address || ""}</p>
        <div className="sm:col-span-2">
          <p className="text-xs uppercase tracking-wider text-neutral-500">{copy.listings}</p>
          <ul className="mt-1 space-y-1 text-sm">
            {contact.listings.map((listing) => (
              <li key={listing.id || listing.address}>
                {listing.address}
                {listing.url ? (
                  <>
                    {" "}
                    <a href={listing.url} className="text-[#046bd9]" target="_blank" rel="noreferrer">
                      {listing.url}
                    </a>
                  </>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
        <div className="sm:col-span-2">
          <p className="text-xs uppercase tracking-wider text-neutral-500">{copy.sources}</p>
          <ul className="mt-1 space-y-1 text-sm">
            {contact.sources.map((source) => (
              <li key={source.id || source.url}>
                {source.label ? `${source.label}: ` : ""}
                <a href={source.url} className="text-[#046bd9]" target="_blank" rel="noreferrer">
                  {source.url}
                </a>
                {source.fetchedOn ? ` · ${source.fetchedOn}` : ""}
              </li>
            ))}
          </ul>
        </div>
        {contact.notes ? (
          <p className="sm:col-span-2"><span className="text-xs uppercase tracking-wider text-neutral-500">{copy.notes}</span><br />{contact.notes}</p>
        ) : null}
      </section>

      <OutreachCrmSendPanel copy={copy} contact={contact} blockedReason={blockedReason} />

      <section className={`${cardClass} p-5`} data-testid="crm-timeline">
        <h2 className="text-lg font-semibold text-neutral-900">{copy.timeline}</h2>
        {timeline.length === 0 ? (
          <p className="mt-2 text-sm text-neutral-500">{copy.timelineEmpty}</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {timeline.map((item) => (
              <li key={item.id} className="rounded-md border border-neutral-200 p-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                  {item.kind === "aisha"
                    ? copy.meetingAisha
                    : item.kind === "webster"
                      ? copy.meetingWebster
                      : item.kind === "follow_up"
                        ? copy.followUp
                        : item.kind === "todo"
                          ? copy.todo
                          : item.kind === "sent"
                            ? copy.sentEmail
                            : copy.inboundEmail}
                  {item.at ? ` · ${when(item.at, locale)}` : ""}
                </p>
                <p className="mt-1 text-sm font-semibold text-neutral-900">{item.title}</p>
                {item.detail ? <p className="mt-1 text-sm text-neutral-600">{item.detail}</p> : null}
                {item.href ? (
                  <Link href={item.href} className="mt-1 inline-block text-sm font-semibold text-[#046bd9]">
                    {copy.openCall}
                  </Link>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>

      <div>
        <h2 className="mb-3 text-lg font-semibold text-neutral-900">{copy.edit}</h2>
        <OutreachCrmContactForm copy={copy} contact={contact} />
      </div>
    </div>
  );
}
