"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  logOutreachCrmActivityAction,
  patchOutreachCrmFieldAction,
  updateOutreachCrmStatusAction,
} from "@/app/admin/crm/actions";
import type { OutreachCrmLoggedKind } from "@/lib/outreach-crm/activity";
import { splitContactNotes } from "@/lib/outreach-crm/activity";
import type { OutreachCrmCopy } from "@/lib/outreach-crm/copy";
import { formatCrmPhone } from "@/lib/outreach-crm/format";
import { OUTREACH_CRM_STATUSES, type OutreachCrmContact, type OutreachCrmStatus } from "@/lib/outreach-crm/model";
import type { OutreachCrmTimelineItem } from "@/lib/outreach-crm/timeline";
import OutreachCrmContactForm from "./OutreachCrmContactForm";
import OutreachCrmPhone from "./OutreachCrmPhone";
import OutreachCrmSendPanel from "./OutreachCrmSendPanel";
import OutreachCrmStatusSelect from "./OutreachCrmStatusSelect";
import { crmAreaClass, crmCompactPrimaryBtn, crmCompactSecondaryBtn, crmFieldClass } from "./styles";

function when(iso: string | null, locale: "en" | "de"): string {
  if (!iso) return "";
  return new Intl.DateTimeFormat(locale === "de" ? "de-DE" : "en-CA", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

function kindLabel(copy: OutreachCrmCopy, kind: OutreachCrmTimelineItem["kind"]): string {
  if (kind === "aisha") return copy.meetingAisha;
  if (kind === "webster") return copy.meetingWebster;
  if (kind === "follow_up") return copy.followUp;
  if (kind === "todo" || kind === "task") return copy.todo;
  if (kind === "sent") return copy.sentEmail;
  if (kind === "inbound") return copy.inboundEmail;
  if (kind === "call") return copy.logCall;
  return copy.logNote;
}

function InlineField({
  label,
  value,
  field,
  contactId,
  copy,
}: {
  label: string;
  value: string;
  field: string;
  contactId: string;
  copy: OutreachCrmCopy;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [pending, startTransition] = useTransition();

  return (
    <div className="border-b border-neutral-100 py-2">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">{label}</p>
      {editing ? (
        <div className="mt-1 flex gap-2">
          <input className={crmFieldClass} value={draft} onChange={(event) => setDraft(event.target.value)} />
          <button
            type="button"
            className={crmCompactPrimaryBtn}
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                await patchOutreachCrmFieldAction({ contactId, field, value: draft });
                setEditing(false);
                router.refresh();
              })
            }
          >
            {copy.save}
          </button>
          <button type="button" className={crmCompactSecondaryBtn} onClick={() => setEditing(false)}>
            {copy.cancel}
          </button>
        </div>
      ) : (
        <button
          type="button"
          className="mt-0.5 text-left text-sm text-neutral-900 hover:text-[#046bd9]"
          onClick={() => {
            setDraft(value);
            setEditing(true);
          }}
        >
          {value || " "}
        </button>
      )}
    </div>
  );
}

const NOTE_LABEL = /^(\p{L}[\p{L}0-9 /&.'’™-]{0,48}):(\s*)(.*)$/u;

function NotesBody({ value }: { value: string }) {
  if (!value) return <span>&nbsp;</span>;
  const lines = value.split("\n");
  return (
    <>
      {lines.map((line, index) => {
        const match = NOTE_LABEL.exec(line);
        const label = match?.[1] || "";
        const labelled = Boolean(match) && !/^(https?|mailto)$/i.test(label);
        return (
          <span key={`${index}-${line}`}>
            {labelled && match ? (
              <>
                <strong className="font-semibold">{match[1]}:</strong>
                {match[2]}
                {match[3]}
              </>
            ) : (
              line
            )}
            {index < lines.length - 1 ? "\n" : null}
          </span>
        );
      })}
    </>
  );
}

function InlineNotesField({
  label,
  value,
  contactId,
  copy,
}: {
  label: string;
  value: string;
  contactId: string;
  copy: OutreachCrmCopy;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [pending, startTransition] = useTransition();

  return (
    <div className="border-b border-neutral-100 py-2">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">{label}</p>
      {editing ? (
        <div className="mt-1 space-y-2" data-testid="crm-notes-editor">
          <textarea
            className={`${crmAreaClass} min-h-48`}
            rows={10}
            value={draft}
            aria-label={label}
            onChange={(event) => setDraft(event.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={crmCompactPrimaryBtn}
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  await patchOutreachCrmFieldAction({ contactId, field: "notes", value: draft });
                  setEditing(false);
                  router.refresh();
                })
              }
            >
              {copy.save}
            </button>
            <button
              type="button"
              className={crmCompactSecondaryBtn}
              onClick={() => {
                setDraft(value);
                setEditing(false);
              }}
            >
              {copy.cancel}
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          className="mt-0.5 block w-full whitespace-pre-line break-words text-left text-sm leading-6 text-neutral-900 hover:text-[#046bd9]"
          data-testid="crm-notes-display"
          onClick={() => {
            setDraft(value);
            setEditing(true);
          }}
        >
          <NotesBody value={value} />
        </button>
      )}
    </div>
  );
}

export default function OutreachCrmRecordClient({
  copy,
  locale,
  contact,
  timeline,
  blockedReason,
}: {
  copy: OutreachCrmCopy;
  locale: "en" | "de";
  contact: OutreachCrmContact;
  timeline: OutreachCrmTimelineItem[];
  blockedReason: string | null;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"details" | "related">("details");
  const [editing, setEditing] = useState(false);
  const [sendOpen, setSendOpen] = useState(false);
  const [composerKind, setComposerKind] = useState<OutreachCrmLoggedKind>("note");
  const [composerText, setComposerText] = useState("");
  const [dueAt, setDueAt] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const freeNotes = splitContactNotes(contact.notes).freeNotes;
  const upcoming = useMemo(() => timeline.filter((item) => item.upcoming), [timeline]);
  const past = useMemo(() => timeline.filter((item) => !item.upcoming), [timeline]);

  function setStatus(status: OutreachCrmStatus) {
    startTransition(async () => {
      await updateOutreachCrmStatusAction({ contactId: contact.id, status });
      router.refresh();
    });
  }

  function saveActivity() {
    startTransition(async () => {
      const result = await logOutreachCrmActivityAction({
        contactId: contact.id,
        kind: composerKind,
        title: composerText,
        dueAt: composerKind === "task" ? dueAt : undefined,
      });
      if (result.ok) {
        setComposerText("");
        setDueAt("");
        setNotice(copy.activitySaved);
        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-3" data-testid="crm-contact-page">
      <div className="overflow-hidden rounded-md border border-neutral-200 bg-white" data-testid="crm-highlights">
        <div className="flex flex-wrap items-start justify-between gap-3 px-4 py-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#046bd9]">{copy.objectTitle}</p>
            <h1 className="text-xl font-semibold text-neutral-900">{contact.ownerName}</h1>
            <p className="text-sm text-neutral-600">
              {contact.brokerageName}
              {contact.market || contact.province ? ` · ${[contact.market, contact.province].filter(Boolean).join(", ")}` : ""}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={crmCompactPrimaryBtn} onClick={() => setSendOpen(true)} data-testid="crm-send-open">
              {copy.sendNiceListing}
            </button>
            <button
              type="button"
              className={crmCompactSecondaryBtn}
              onClick={() => {
                setComposerKind("call");
                document.getElementById("crm-activity-composer")?.focus();
              }}
            >
              {copy.logCall}
            </button>
            <button
              type="button"
              className={crmCompactSecondaryBtn}
              onClick={() => {
                setComposerKind("task");
                document.getElementById("crm-activity-composer")?.focus();
              }}
            >
              {copy.newTask}
            </button>
            <button type="button" className={crmCompactSecondaryBtn} onClick={() => setEditing((value) => !value)}>
              {copy.edit}
            </button>
            <Link href="/admin/crm" className={crmCompactSecondaryBtn}>
              {copy.back}
            </Link>
          </div>
        </div>
        <dl className="grid gap-3 border-t border-neutral-200 px-4 py-3 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">{copy.cellPhone}</dt>
            <dd className="mt-0.5 text-sm">
              <OutreachCrmPhone value={contact.cellPhone} copyLabel={copy.copyPhone} copiedLabel={copy.copied} />
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">{copy.email}</dt>
            <dd className="mt-0.5 truncate text-sm text-neutral-900">{contact.email || ""}</dd>
          </div>
          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">{copy.market}</dt>
            <dd className="mt-0.5 text-sm text-neutral-900">
              {[contact.market, contact.province].filter(Boolean).join(", ")}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">{copy.status}</dt>
            <dd className="mt-0.5">
              <OutreachCrmStatusSelect copy={copy} contactId={contact.id} status={contact.status} onChanged={() => router.refresh()} />
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">{copy.role}</dt>
            <dd className="mt-0.5 text-sm text-neutral-900">{copy.roleLabel[contact.role]}</dd>
          </div>
        </dl>
      </div>

      <div className="overflow-x-auto rounded-md border border-neutral-200 bg-white px-2 py-2" data-testid="crm-path">
        <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">{copy.pathLabel}</p>
        <ol className="flex min-w-max items-center gap-0 px-1">
          {OUTREACH_CRM_STATUSES.map((status, index) => {
            const active = contact.status === status;
            const passed = OUTREACH_CRM_STATUSES.indexOf(contact.status) > index && contact.status !== "not_interested";
            return (
              <li key={status} className="-ml-2 first:ml-0">
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => setStatus(status)}
                  className={`relative h-9 min-w-[7.5rem] px-5 text-xs font-semibold ${
                    active
                      ? "bg-[#046bd9] text-white"
                      : passed
                        ? "bg-[#046bd9]/15 text-[#046bd9]"
                        : "bg-neutral-100 text-neutral-600"
                  }`}
                  style={{
                    clipPath:
                      index === 0
                        ? "polygon(0 0, calc(100% - 12px) 0, 100% 50%, calc(100% - 12px) 100%, 0 100%)"
                        : index === OUTREACH_CRM_STATUSES.length - 1
                          ? "polygon(0 0, 100% 0, 100% 100%, 0 100%, 12px 50%)"
                          : "polygon(0 0, calc(100% - 12px) 0, 100% 50%, calc(100% - 12px) 100%, 0 100%, 12px 50%)",
                  }}
                >
                  {copy.statusLabel[status]}
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      {blockedReason ? <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">{blockedReason}</p> : null}

      {sendOpen ? (
        <OutreachCrmSendPanel copy={copy} contact={contact} blockedReason={blockedReason} />
      ) : null}

      {editing ? <OutreachCrmContactForm copy={copy} contact={contact} /> : null}

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1.4fr)_minmax(18rem,0.8fr)]">
        <section className="rounded-md border border-neutral-200 bg-white" data-testid="crm-contact-detail">
          <div className="flex border-b border-neutral-200">
            <button
              type="button"
              className={`px-4 py-2 text-sm font-semibold ${tab === "details" ? "border-b-2 border-[#046bd9] text-[#046bd9]" : "text-neutral-600"}`}
              onClick={() => setTab("details")}
            >
              {copy.detailsTab}
            </button>
            <button
              type="button"
              className={`px-4 py-2 text-sm font-semibold ${tab === "related" ? "border-b-2 border-[#046bd9] text-[#046bd9]" : "text-neutral-600"}`}
              onClick={() => setTab("related")}
            >
              {copy.relatedTab}
            </button>
          </div>
          {tab === "details" ? (
            <div className="grid gap-x-6 px-4 py-2 sm:grid-cols-2">
              <InlineField label={copy.ownerName} value={contact.ownerName} field="ownerName" contactId={contact.id} copy={copy} />
              <InlineField label={copy.brokerage} value={contact.brokerageName} field="brokerageName" contactId={contact.id} copy={copy} />
              <div className="border-b border-neutral-100 py-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">{copy.role}</p>
                <p className="mt-0.5 text-sm text-neutral-900">{copy.roleLabel[contact.role]}</p>
              </div>
              <div className="border-b border-neutral-100 py-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">{copy.status}</p>
                <p className="mt-0.5 text-sm text-neutral-900">{copy.statusLabel[contact.status]}</p>
              </div>
              <InlineField label={copy.cellPhone} value={formatCrmPhone(contact.cellPhone)} field="cellPhone" contactId={contact.id} copy={copy} />
              <InlineField label={copy.officePhone} value={contact.officePhone || ""} field="officePhone" contactId={contact.id} copy={copy} />
              <InlineField label={copy.email} value={contact.email || ""} field="email" contactId={contact.id} copy={copy} />
              <InlineField label={copy.market} value={contact.market || ""} field="market" contactId={contact.id} copy={copy} />
              <InlineField label={copy.province} value={contact.province || ""} field="province" contactId={contact.id} copy={copy} />
              <InlineField label={copy.country} value={contact.country} field="country" contactId={contact.id} copy={copy} />
              <div className="sm:col-span-2">
                <InlineField label={copy.address} value={contact.address || ""} field="address" contactId={contact.id} copy={copy} />
              </div>
              <div className="sm:col-span-2">
                <InlineNotesField label={copy.notes} value={freeNotes} contactId={contact.id} copy={copy} />
              </div>
              <p className="py-2 text-xs text-neutral-500 sm:col-span-2">
                {copy.lastContacted}: {when(contact.lastContactedAt, locale)}
              </p>
            </div>
          ) : (
            <div className="space-y-4 px-4 py-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">{copy.listings}</p>
                {contact.listings.length === 0 ? (
                  <p className="mt-1 text-sm text-neutral-500">{copy.noListings}</p>
                ) : (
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
                )}
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">{copy.sources}</p>
                {contact.sources.length === 0 ? (
                  <p className="mt-1 text-sm text-neutral-500">{copy.noSources}</p>
                ) : (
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
                )}
              </div>
            </div>
          )}
        </section>

        <aside className="rounded-md border border-neutral-200 bg-white p-4" data-testid="crm-timeline">
          <h2 className="text-sm font-semibold text-neutral-900">{copy.timeline}</h2>
          <div className="mt-3 space-y-2">
            <div className="flex flex-wrap gap-1">
              {(
                [
                  ["note", copy.logNote],
                  ["call", copy.logCall],
                  ["task", copy.newTask],
                ] as Array<[OutreachCrmLoggedKind, string]>
              ).map(([kind, label]) => (
                <button
                  key={kind}
                  type="button"
                  className={composerKind === kind ? crmCompactPrimaryBtn : crmCompactSecondaryBtn}
                  onClick={() => setComposerKind(kind)}
                >
                  {label}
                </button>
              ))}
            </div>
            <textarea
              id="crm-activity-composer"
              className={`${crmAreaClass} min-h-20`}
              placeholder={copy.composerHint}
              value={composerText}
              onChange={(event) => setComposerText(event.target.value)}
            />
            {composerKind === "task" ? (
              <input type="date" className={crmFieldClass} value={dueAt} onChange={(event) => setDueAt(event.target.value)} />
            ) : null}
            <button type="button" className={crmCompactPrimaryBtn} disabled={pending || !composerText.trim()} onClick={saveActivity}>
              {copy.composerSave}
            </button>
            {notice ? <p className="text-xs text-green-700">{notice}</p> : null}
          </div>

          {timeline.length === 0 ? (
            <p className="mt-4 text-sm text-neutral-500">{copy.timelineEmpty}</p>
          ) : (
            <div className="mt-4 space-y-4">
              {upcoming.length > 0 ? (
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">{copy.upcoming}</p>
                  <ul className="mt-2 space-y-2">
                    {upcoming.map((item) => (
                      <TimelineRow key={item.id} copy={copy} locale={locale} item={item} />
                    ))}
                  </ul>
                </div>
              ) : null}
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">{copy.past}</p>
                <ul className="mt-2 space-y-2">
                  {past.map((item) => (
                    <TimelineRow key={item.id} copy={copy} locale={locale} item={item} />
                  ))}
                </ul>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

function TimelineRow({
  copy,
  locale,
  item,
}: {
  copy: OutreachCrmCopy;
  locale: "en" | "de";
  item: OutreachCrmTimelineItem;
}) {
  return (
    <li className="rounded-md border border-neutral-200 p-2.5">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
        {kindLabel(copy, item.kind)}
        {item.at ? ` · ${when(item.at, locale)}` : ""}
      </p>
      <p className="mt-1 text-sm font-semibold text-neutral-900">{item.title}</p>
      {item.detail ? <p className="mt-0.5 text-xs text-neutral-600">{item.detail}</p> : null}
      {item.href ? (
        <Link href={item.href} className="mt-1 inline-block text-xs font-semibold text-[#046bd9]">
          {item.kind === "aisha" || item.kind === "webster" ? copy.openCall : copy.openItem}
        </Link>
      ) : null}
    </li>
  );
}
