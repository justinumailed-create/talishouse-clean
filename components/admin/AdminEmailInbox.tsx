"use client";

import { useMemo, useState, useTransition } from "react";
import { markInboundEmailReadAction, replyToInboundEmailAction } from "@/app/admin/email/actions";
import type { InboundEmailRecord } from "@/lib/inbound-email";
import type { InboundEmailCopy } from "@/lib/inbound-email-copy";
import { sanitizeEmailHtml } from "@/lib/sanitize-email-html";
import { sentEmailMatchesQuery, type SentEmailRecord } from "@/lib/sent-email";
import { cardClass } from "@/components/admin/ui";
import AdminOutreachTestPanel from "@/components/admin/AdminOutreachTestPanel";

const primaryBtn =
  "inline-flex h-10 items-center justify-center rounded-md bg-[#046bd9] px-4 text-sm font-semibold text-white hover:bg-[#0358b3] disabled:cursor-not-allowed disabled:opacity-50 tsplits-btn tsplits-btn-blue";
const secondaryBtn =
  "inline-flex h-10 items-center justify-center rounded-md border border-neutral-300 bg-white px-4 text-sm font-semibold text-neutral-800 hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50";

function formatWhen(iso: string, locale: "en" | "de"): string {
  return new Intl.DateTimeFormat(locale === "de" ? "de-DE" : "en-CA", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb < 10 ? 1 : 0)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(mb < 10 ? 1 : 0)} MB`;
}

function MessageBody({ html, text, title }: { html: string | null; text: string | null; title: string }) {
  const sanitized = html ? sanitizeEmailHtml(html) : "";
  if (sanitized) {
    return (
      <iframe
        title={title}
        sandbox=""
        className="min-h-[16rem] w-full rounded-md border border-neutral-200 bg-white"
        srcDoc={`<!doctype html><html><head><meta charset="utf-8"><style>body{font-family:system-ui,sans-serif;font-size:14px;line-height:1.5;color:#171717;margin:12px;}</style></head><body>${sanitized}</body></html>`}
      />
    );
  }
  return (
    <pre className="whitespace-pre-wrap rounded-md border border-neutral-200 bg-neutral-50 p-4 text-sm text-neutral-800">
      {text || ""}
    </pre>
  );
}

export default function AdminEmailInbox({
  initialEmails,
  initialSent,
  loadError,
  sentLoadError,
  copy,
  locale,
  testRecipients,
}: {
  initialEmails: InboundEmailRecord[];
  initialSent: SentEmailRecord[];
  loadError: string | null;
  sentLoadError: string | null;
  copy: InboundEmailCopy;
  locale: "en" | "de";
  testRecipients: string[];
}) {
  const [tab, setTab] = useState<"inbox" | "sent">("inbox");
  const [emails, setEmails] = useState(initialEmails);
  const [sent, setSent] = useState(initialSent);
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(initialEmails[0]?.id ?? null);
  const [selectedSentId, setSelectedSentId] = useState<string | null>(initialSent[0]?.id ?? null);
  const [reply, setReply] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [refreshing, setRefreshing] = useState(false);
  const [mobileShowMessage, setMobileShowMessage] = useState(false);

  const filteredInbox = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return emails;
    return emails.filter((email) => {
      const hay = `${email.fromName || ""} ${email.fromEmail} ${email.subject || ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [emails, query]);

  const filteredSent = useMemo(() => sent.filter((email) => sentEmailMatchesQuery(email, query)), [sent, query]);
  const selected = emails.find((email) => email.id === selectedId) ?? null;
  const selectedSent = sent.find((email) => email.id === selectedSentId) ?? null;
  const threadReplies = selected ? sent.filter((item) => item.inReplyToInboundId === selected.id) : [];

  function replaceEmail(next: InboundEmailRecord) {
    setEmails((current) => current.map((item) => (item.id === next.id ? next : item)));
  }

  function openMessage(email: InboundEmailRecord) {
    setSelectedId(email.id);
    setReply("");
    setNotice(null);
    setError(null);
    setMobileShowMessage(true);
    if (!email.readAt) {
      startTransition(async () => {
        const result = await markInboundEmailReadAction(email.id, true);
        if (result.ok) replaceEmail(result.email);
      });
    }
  }

  function toggleRead() {
    if (!selected) return;
    startTransition(async () => {
      const result = await markInboundEmailReadAction(selected.id, !selected.readAt);
      if (result.ok) replaceEmail(result.email);
      else setError(result.error);
    });
  }

  async function refreshSent() {
    try {
      const response = await fetch("/api/email/sent");
      if (response.ok) {
        const payload = (await response.json()) as { emails?: SentEmailRecord[] };
        if (payload.emails) setSent(payload.emails);
      }
    } catch {
      // The send already succeeded. The Sent tab refreshes on the next page load.
    }
  }

  async function refreshInbox() {
    try {
      const response = await fetch("/api/email/inbound");
      if (response.ok) {
        const payload = (await response.json()) as { emails?: InboundEmailRecord[] };
        if (payload.emails) setEmails(payload.emails);
      }
    } catch {
      // Keep the current list if refresh fails.
    }
  }

  function refreshCurrentTab() {
    setRefreshing(true);
    const work = tab === "sent" ? refreshSent() : refreshInbox();
    void work.finally(() => setRefreshing(false));
  }

  function sendReply() {
    if (!selected) return;
    startTransition(async () => {
      setError(null);
      setNotice(null);
      const result = await replyToInboundEmailAction(selected.id, reply);
      if (result.ok) {
        replaceEmail(result.email);
        setReply("");
        setNotice(copy.replySent);
        await refreshSent();
      } else {
        setError(result.error || copy.replyError);
      }
    });
  }

  const showingSent = tab === "sent";

  return (
    <div className="space-y-4">
      <AdminOutreachTestPanel recipients={testRecipients} copy={copy} onSent={() => void refreshSent()} />
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={tab === "inbox" ? primaryBtn : secondaryBtn}
          onClick={() => {
            setTab("inbox");
            setMobileShowMessage(false);
          }}
        >
          {copy.inboxTab}
        </button>
        <button
          type="button"
          className={tab === "sent" ? primaryBtn : secondaryBtn}
          onClick={() => {
            setTab("sent");
            setMobileShowMessage(false);
          }}
        >
          {copy.sentTab}
        </button>
        <button
          type="button"
          className={secondaryBtn}
          onClick={refreshCurrentTab}
          disabled={refreshing}
          data-testid="email-refresh"
        >
          {refreshing ? copy.refreshing : copy.refresh}
        </button>
      </div>

      <form
        className="flex flex-col gap-2 sm:flex-row"
        onSubmit={(event) => {
          event.preventDefault();
        }}
      >
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={showingSent ? copy.sentSearchPlaceholder : copy.searchPlaceholder}
          className="h-10 w-full rounded-md border border-neutral-300 bg-white px-3 text-sm text-neutral-900 outline-none focus:border-[#046bd9] focus:ring-2 focus:ring-[#046bd9]/20"
        />
        <button type="submit" className={secondaryBtn}>
          {copy.search}
        </button>
      </form>

      {showingSent
        ? sentLoadError
          ? <p className={`${cardClass} p-4 text-sm text-red-700`}>{copy.sentLoadError}</p>
          : null
        : loadError
          ? <p className={`${cardClass} p-4 text-sm text-red-700`}>{copy.loadError}</p>
          : null}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        <section className={`${cardClass} overflow-hidden ${mobileShowMessage ? "hidden lg:block" : ""}`}>
          {showingSent ? (
            filteredSent.length === 0 ? (
              <p className="p-5 text-sm text-neutral-500">{query.trim() ? copy.emptySentSearch : copy.emptySent}</p>
            ) : (
              <ul className="divide-y divide-neutral-100">
                {filteredSent.map((email) => {
                  const active = email.id === selectedSentId;
                  return (
                    <li key={email.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedSentId(email.id);
                          setMobileShowMessage(true);
                        }}
                        className={`flex w-full flex-col gap-1 px-4 py-3 text-left ${
                          active ? "bg-[#046bd9]/10" : "hover:bg-neutral-50"
                        }`}
                      >
                        <span className="flex items-center justify-between gap-2">
                          <span className="truncate text-sm font-medium text-neutral-800">{email.toEmails.join(", ")}</span>
                          <span className="shrink-0 text-[11px] text-neutral-500">{formatWhen(email.sentAt, locale)}</span>
                        </span>
                        <span className="truncate text-sm text-neutral-600">{email.subject || copy.noSubject}</span>
                        <span className="inline-flex w-fit rounded-md bg-[#046bd9]/10 px-2 py-0.5 text-[11px] font-semibold text-[#046bd9]">
                          {copy.kind[email.kind]}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )
          ) : filteredInbox.length === 0 ? (
            <p className="p-5 text-sm text-neutral-500">{query.trim() ? copy.emptySearch : copy.empty}</p>
          ) : (
            <ul className="divide-y divide-neutral-100">
              {filteredInbox.map((email) => {
                const unread = !email.readAt;
                const active = email.id === selectedId;
                return (
                  <li key={email.id}>
                    <button
                      type="button"
                      onClick={() => openMessage(email)}
                      className={`flex w-full flex-col gap-1 px-4 py-3 text-left ${
                        active ? "bg-[#046bd9]/10" : "hover:bg-neutral-50"
                      }`}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className={`truncate text-sm ${unread ? "font-bold text-neutral-900" : "font-medium text-neutral-700"}`}>
                          {email.fromName || email.fromEmail}
                        </span>
                        <span className="shrink-0 text-[11px] text-neutral-500">{formatWhen(email.receivedAt, locale)}</span>
                      </span>
                      <span className={`truncate text-sm ${unread ? "font-semibold text-neutral-900" : "text-neutral-600"}`}>
                        {email.subject || copy.noSubject}
                      </span>
                      {email.isUnsubscribe ? (
                        <span className="inline-flex w-fit rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                          {copy.unsubscribe}
                        </span>
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className={`${cardClass} min-h-[28rem] p-5 ${mobileShowMessage ? "" : "hidden lg:block"}`}>
          {showingSent ? (
            !selectedSent ? (
              <p className="text-sm text-neutral-500">{copy.selectSent}</p>
            ) : (
              <div className="space-y-4">
                <button type="button" className={`${secondaryBtn} lg:hidden`} onClick={() => setMobileShowMessage(false)}>
                  {copy.backToSent}
                </button>
                <div>
                  <h2 className="text-lg font-semibold text-neutral-900">{selectedSent.subject || copy.noSubject}</h2>
                  <p className="mt-1 text-sm text-neutral-600">
                    {copy.from}: {selectedSent.fromEmail}
                  </p>
                  <p className="text-sm text-neutral-600">
                    {copy.to}: {selectedSent.toEmails.join(", ")}
                  </p>
                  <p className="text-sm text-neutral-500">
                    {copy.sentAt}: {formatWhen(selectedSent.sentAt, locale)}
                  </p>
                  <span className="mt-2 inline-flex rounded-md bg-[#046bd9]/10 px-2 py-0.5 text-[11px] font-semibold text-[#046bd9]">
                    {copy.kind[selectedSent.kind]}
                  </span>
                </div>
                <MessageBody
                  html={selectedSent.htmlBody}
                  text={selectedSent.textBody}
                  title={selectedSent.subject || copy.noSubject}
                />
              </div>
            )
          ) : !selected ? (
            <p className="text-sm text-neutral-500">{copy.selectMessage}</p>
          ) : (
            <div className="space-y-4">
              <button type="button" className={`${secondaryBtn} lg:hidden`} onClick={() => setMobileShowMessage(false)}>
                {copy.backToInbox}
              </button>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-neutral-900">{selected.subject || copy.noSubject}</h2>
                  <p className="mt-1 text-sm text-neutral-600">
                    {copy.from}: {selected.fromName ? `${selected.fromName} <${selected.fromEmail}>` : selected.fromEmail}
                  </p>
                  <p className="text-sm text-neutral-600">
                    {copy.to}: {selected.toEmail}
                  </p>
                  <p className="text-sm text-neutral-500">
                    {copy.received}: {formatWhen(selected.receivedAt, locale)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {selected.isUnsubscribe ? (
                    <span className="inline-flex items-center rounded-md bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
                      {copy.unsubscribe}
                    </span>
                  ) : null}
                  <button type="button" className={secondaryBtn} onClick={toggleRead} disabled={pending}>
                    {selected.readAt ? copy.markUnread : copy.markRead}
                  </button>
                </div>
              </div>

              {selected.attachments.length > 0 ? (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">{copy.attachments}</p>
                  <ul className="mt-1 space-y-1 text-sm text-neutral-700">
                    {selected.attachments.map((attachment) => (
                      <li key={`${attachment.filename}-${attachment.size}`}>
                        {attachment.filename} ({formatSize(attachment.size)})
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <MessageBody html={selected.htmlBody} text={selected.textBody} title={selected.subject || copy.noSubject} />

              {threadReplies.length > 0 ? (
                <div className="space-y-3 border-t border-neutral-200 pt-4">
                  <p className="text-sm font-semibold text-neutral-900">{copy.replies}</p>
                  {threadReplies.map((item) => (
                    <div key={item.id} className="rounded-md border border-neutral-200 bg-neutral-50 p-4">
                      <p className="text-sm font-semibold text-neutral-900">{item.subject || copy.noSubject}</p>
                      <p className="text-xs text-neutral-500">
                        {copy.to}: {item.toEmails.join(", ")} · {formatWhen(item.sentAt, locale)}
                      </p>
                      <div className="mt-3">
                        <MessageBody html={item.htmlBody} text={item.textBody} title={item.subject || copy.noSubject} />
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}

              <div className="space-y-2 border-t border-neutral-200 pt-4">
                <p className="text-sm font-semibold text-neutral-900">{copy.reply}</p>
                <textarea
                  value={reply}
                  onChange={(event) => setReply(event.target.value)}
                  placeholder={copy.replyPlaceholder}
                  rows={6}
                  className="w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 outline-none focus:border-[#046bd9] focus:ring-2 focus:ring-[#046bd9]/20"
                />
                <button type="button" className={primaryBtn} onClick={sendReply} disabled={pending || !reply.trim()}>
                  {pending ? copy.sending : copy.sendReply}
                </button>
                {notice ? <p className="text-sm text-green-700">{notice}</p> : null}
                {error ? <p className="text-sm text-red-700">{error}</p> : null}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
