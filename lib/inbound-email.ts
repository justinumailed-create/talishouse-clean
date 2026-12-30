import { Resend } from "resend";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseAdmin, isSupabaseAdminConfigured } from "@/lib/supabaseAdmin";
import {
  INBOUND_FROM,
  INBOUND_MAILBOX,
  extractDisplayName,
  extractEmailAddress,
  isInboundMailbox,
  parseForwardRecipients,
} from "@/lib/inbound-email-address";
import { detectUnsubscribe } from "@/lib/inbound-email-unsubscribe";
import { sendSiteEmail } from "@/lib/email";
import type { SentEmailKind } from "@/lib/sent-email";

export type InboundAttachmentMeta = {
  filename: string;
  size: number;
  contentType: string | null;
};

export type InboundEmailRecord = {
  id: string;
  resendEmailId: string;
  fromEmail: string;
  fromName: string | null;
  toEmail: string;
  subject: string | null;
  textBody: string | null;
  htmlBody: string | null;
  messageId: string | null;
  inReplyTo: string | null;
  referencesHeader: string | null;
  receivedAt: string;
  readAt: string | null;
  isUnsubscribe: boolean;
  repliedAt: string | null;
  linkedProspectId: string | null;
  attachments: InboundAttachmentMeta[];
};

export type ReceivedEmailPayload = {
  id: string;
  from: string;
  to: string[];
  subject: string | null;
  html: string | null;
  text: string | null;
  headers: Record<string, string> | null;
  message_id: string | null;
  created_at: string | null;
  attachments: Array<{
    filename: string | null;
    size: number;
    content_type: string | null;
  }>;
};

export type InboundEmailStore = {
  findByResendId(resendEmailId: string): Promise<InboundEmailRecord | null>;
  insert(row: NewInboundEmailRow): Promise<{ record: InboundEmailRecord; created: boolean }>;
  list(query?: string): Promise<InboundEmailRecord[]>;
  getById(id: string): Promise<InboundEmailRecord | null>;
  setReadAt(id: string, readAt: string | null): Promise<InboundEmailRecord | null>;
  setRepliedAt(id: string, repliedAt: string): Promise<InboundEmailRecord | null>;
  hasUnsubscribeFrom(email: string): Promise<boolean>;
};

export type NewInboundEmailRow = {
  resend_email_id: string;
  from_email: string;
  from_name: string | null;
  to_email: string;
  subject: string | null;
  text_body: string | null;
  html_body: string | null;
  message_id: string | null;
  in_reply_to: string | null;
  references_header: string | null;
  received_at: string;
  is_unsubscribe: boolean;
  raw_metadata: Record<string, unknown>;
};

export type ResendReceivingClient = {
  getReceivedEmail(emailId: string): Promise<ReceivedEmailPayload>;
  sendEmail(input: {
    from: string;
    to: string[];
    subject: string;
    html?: string;
    text?: string;
    replyTo?: string;
    headers?: Record<string, string>;
    kind?: SentEmailKind;
    inReplyToInboundId?: string | null;
    rawMetadata?: Record<string, unknown>;
  }): Promise<{ id?: string }>;
};

function db(): SupabaseClient {
  return getSupabaseAdmin() as unknown as SupabaseClient;
}

function headerValue(headers: Record<string, string> | null | undefined, name: string): string | null {
  if (!headers) return null;
  const want = name.toLowerCase();
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() === want && value?.trim()) return value.trim();
  }
  return null;
}

function asRecord(value: unknown): Record<string, unknown> {
  if (value && typeof value === "object" && !Array.isArray(value)) return value as Record<string, unknown>;
  return {};
}

function attachmentsFromMetadata(raw: unknown): InboundAttachmentMeta[] {
  const record = asRecord(raw);
  const list = record.attachments;
  if (!Array.isArray(list)) return [];
  return list
    .map((item) => {
      const row = asRecord(item);
      const filename = typeof row.filename === "string" && row.filename.trim() ? row.filename.trim() : "attachment";
      const size = typeof row.size === "number" ? row.size : Number(row.size) || 0;
      const contentType = typeof row.contentType === "string" ? row.contentType : typeof row.content_type === "string" ? row.content_type : null;
      return { filename, size, contentType };
    })
    .filter((item) => item.filename);
}

export function mapInboundEmailRow(row: Record<string, unknown>): InboundEmailRecord {
  return {
    id: String(row.id),
    resendEmailId: String(row.resend_email_id),
    fromEmail: String(row.from_email),
    fromName: (row.from_name as string | null) ?? null,
    toEmail: String(row.to_email),
    subject: (row.subject as string | null) ?? null,
    textBody: (row.text_body as string | null) ?? null,
    htmlBody: (row.html_body as string | null) ?? null,
    messageId: (row.message_id as string | null) ?? null,
    inReplyTo: (row.in_reply_to as string | null) ?? null,
    referencesHeader: (row.references_header as string | null) ?? null,
    receivedAt: String(row.received_at),
    readAt: (row.read_at as string | null) ?? null,
    isUnsubscribe: Boolean(row.is_unsubscribe),
    repliedAt: (row.replied_at as string | null) ?? null,
    linkedProspectId: (row.linked_prospect_id as string | null) ?? null,
    attachments: attachmentsFromMetadata(row.raw_metadata),
  };
}

export function createSupabaseInboundEmailStore(): InboundEmailStore {
  return {
    async findByResendId(resendEmailId) {
      const { data, error } = await db()
        .from("inbound_emails")
        .select("*")
        .eq("resend_email_id", resendEmailId)
        .maybeSingle();
      if (error) throw new Error(error.message);
      return data ? mapInboundEmailRow(data as Record<string, unknown>) : null;
    },
    async insert(row) {
      const existing = await this.findByResendId(row.resend_email_id);
      if (existing) return { record: existing, created: false };
      const { data, error } = await db().from("inbound_emails").insert(row).select("*").maybeSingle();
      if (error) {
        if (error.code === "23505") {
          const raced = await this.findByResendId(row.resend_email_id);
          if (raced) return { record: raced, created: false };
        }
        throw new Error(error.message);
      }
      if (!data) throw new Error("Insert returned no row");
      return { record: mapInboundEmailRow(data as Record<string, unknown>), created: true };
    },
    async list(query) {
      let builder = db().from("inbound_emails").select("*").order("received_at", { ascending: false }).limit(200);
      const q = (query || "").trim();
      if (q) {
        const escaped = q.replace(/[%_,]/g, "");
        builder = builder.or(`from_email.ilike.%${escaped}%,from_name.ilike.%${escaped}%,subject.ilike.%${escaped}%`);
      }
      const { data, error } = await builder;
      if (error) throw new Error(error.message);
      return ((data || []) as Record<string, unknown>[]).map(mapInboundEmailRow);
    },
    async getById(id) {
      const { data, error } = await db().from("inbound_emails").select("*").eq("id", id).maybeSingle();
      if (error) throw new Error(error.message);
      return data ? mapInboundEmailRow(data as Record<string, unknown>) : null;
    },
    async setReadAt(id, readAt) {
      const { data, error } = await db().from("inbound_emails").update({ read_at: readAt }).eq("id", id).select("*").maybeSingle();
      if (error) throw new Error(error.message);
      return data ? mapInboundEmailRow(data as Record<string, unknown>) : null;
    },
    async setRepliedAt(id, repliedAt) {
      const { data, error } = await db()
        .from("inbound_emails")
        .update({ replied_at: repliedAt, read_at: repliedAt })
        .eq("id", id)
        .select("*")
        .maybeSingle();
      if (error) throw new Error(error.message);
      return data ? mapInboundEmailRow(data as Record<string, unknown>) : null;
    },
    async hasUnsubscribeFrom(email) {
      const normalized = extractEmailAddress(email);
      if (!normalized) return false;
      const { data, error } = await db()
        .from("inbound_emails")
        .select("id")
        .eq("is_unsubscribe", true)
        .ilike("from_email", normalized)
        .limit(1);
      if (error) throw new Error(error.message);
      return Boolean(data && data.length > 0);
    },
  };
}

export function createResendReceivingClient(apiKey = process.env.RESEND_API_KEY): ResendReceivingClient {
  return {
    async getReceivedEmail(emailId) {
      if (!apiKey) throw new Error("RESEND_API_KEY is not configured");
      const resend = new Resend(apiKey);
      const { data, error } = await resend.emails.receiving.get(emailId);
      if (error || !data) throw new Error(error?.message || "Received email not found");
      return {
        id: data.id,
        from: data.from,
        to: data.to || [],
        subject: data.subject ?? null,
        html: data.html ?? null,
        text: data.text ?? null,
        headers: data.headers ?? null,
        message_id: data.message_id ?? null,
        created_at: data.created_at ?? null,
        attachments: (data.attachments || []).map((item) => ({
          filename: item.filename,
          size: item.size,
          content_type: item.content_type,
        })),
      };
    },
    async sendEmail(input) {
      if (!apiKey) throw new Error("RESEND_API_KEY is not configured");
      const result = await sendSiteEmail({
        from: input.from,
        to: input.to,
        subject: input.subject,
        html: input.html,
        text: input.text,
        replyTo: input.replyTo,
        headers: input.headers,
        kind: input.kind ?? "transactional",
        inReplyToInboundId: input.inReplyToInboundId,
        rawMetadata: input.rawMetadata ?? { helper: "inboundSendEmail" },
      });
      if (!result.sent) throw new Error(result.error || "Send failed");
      return { id: result.id };
    },
  };
}

export function buildInboundEmailRow(
  received: ReceivedEmailPayload,
  webhookMeta: Record<string, unknown>,
): NewInboundEmailRow {
  const headerFrom = headerValue(received.headers, "from") || received.from;
  const fromEmail = extractEmailAddress(headerFrom) || extractEmailAddress(received.from);
  const toEmail =
    extractEmailAddress(received.to.find((item) => isInboundMailbox(item)) || received.to[0] || INBOUND_MAILBOX) ||
    INBOUND_MAILBOX;
  const textBody = received.text;
  const htmlBody = received.html;
  const subject = received.subject;
  const attachments = (received.attachments || []).map((item) => ({
    filename: item.filename || "attachment",
    size: item.size || 0,
    contentType: item.content_type,
  }));
  return {
    resend_email_id: received.id,
    from_email: fromEmail,
    from_name: extractDisplayName(headerFrom),
    to_email: toEmail,
    subject,
    text_body: textBody,
    html_body: htmlBody,
    message_id: received.message_id || headerValue(received.headers, "message-id"),
    in_reply_to: headerValue(received.headers, "in-reply-to"),
    references_header: headerValue(received.headers, "references"),
    received_at: received.created_at || new Date().toISOString(),
    is_unsubscribe: detectUnsubscribe(subject, textBody || htmlBody),
    raw_metadata: {
      ...webhookMeta,
      attachments,
      headers: received.headers || {},
    },
  };
}

export async function isAddressUnsubscribed(
  email: string,
  store: InboundEmailStore | null = isSupabaseAdminConfigured() ? createSupabaseInboundEmailStore() : null,
): Promise<boolean> {
  if (!store) return false;
  try {
    return await store.hasUnsubscribeFrom(email);
  } catch (error) {
    console.error("[inbound-email] unsubscribe lookup failed", error);
    return false;
  }
}

export async function listInboundEmails(query?: string): Promise<{ emails: InboundEmailRecord[]; error: string | null }> {
  if (!isSupabaseAdminConfigured()) {
    return { emails: [], error: "Inbox storage is not configured." };
  }
  try {
    const emails = await createSupabaseInboundEmailStore().list(query);
    return { emails, error: null };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Inbox storage is not available.";
    if (/inbound_emails|schema cache|does not exist/i.test(message)) {
      return { emails: [], error: null };
    }
    return { emails: [], error: message };
  }
}

export function replySubject(subject: string | null | undefined): string {
  const value = (subject || "").trim() || "(No subject)";
  return /^re:/i.test(value) ? value : `Re: ${value}`;
}

export function buildReplyHeaders(message: InboundEmailRecord): Record<string, string> {
  const headers: Record<string, string> = {};
  if (message.messageId) {
    headers["In-Reply-To"] = message.messageId;
    const previous = (message.referencesHeader || "")
      .split(/\s+/)
      .map((part) => part.trim())
      .filter(Boolean);
    if (!previous.includes(message.messageId)) previous.push(message.messageId);
    headers.References = previous.join(" ");
  }
  return headers;
}

export async function forwardInboundCopy(params: {
  record: InboundEmailRecord;
  client: ResendReceivingClient;
  forwardTo?: string | null;
}): Promise<{ forwarded: boolean; reason?: string }> {
  if (params.record.isUnsubscribe) return { forwarded: false, reason: "unsubscribe" };
  if (isInboundMailbox(params.record.fromEmail)) return { forwarded: false, reason: "loop" };
  const recipients = parseForwardRecipients(params.forwardTo ?? process.env.INBOUND_FORWARD_TO);
  if (recipients.length === 0) return { forwarded: false, reason: "unset" };
  const subject = params.record.subject?.trim() || "(No subject)";
  const text = params.record.textBody || undefined;
  const html = params.record.htmlBody || (text ? `<pre>${escapeHtml(text)}</pre>` : "<p></p>");
  await params.client.sendEmail({
    from: INBOUND_FROM,
    to: recipients,
    subject,
    html,
    text,
    replyTo: params.record.fromEmail,
    kind: "transactional",
    rawMetadata: { helper: "forwardInboundCopy", inboundId: params.record.id },
  });
  return { forwarded: true };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function ingestReceivedEmail(params: {
  emailId: string;
  webhookMeta: Record<string, unknown>;
  store: InboundEmailStore;
  client: ResendReceivingClient;
  forwardTo?: string | null;
}): Promise<{ stored: boolean; duplicate: boolean; ignored: boolean; forwarded: boolean; record: InboundEmailRecord | null }> {
  const existing = await params.store.findByResendId(params.emailId);
  if (existing) {
    return { stored: true, duplicate: true, ignored: false, forwarded: false, record: existing };
  }

  const received = await params.client.getReceivedEmail(params.emailId);
  const headerFrom = headerValue(received.headers, "from") || received.from;
  if (isInboundMailbox(headerFrom) || isInboundMailbox(received.from)) {
    return { stored: false, duplicate: false, ignored: true, forwarded: false, record: null };
  }

  const row = buildInboundEmailRow(received, params.webhookMeta);
  const inserted = await params.store.insert(row);
  if (!inserted.created) {
    return { stored: true, duplicate: true, ignored: false, forwarded: false, record: inserted.record };
  }

  let forwarded = false;
  try {
    const result = await forwardInboundCopy({
      record: inserted.record,
      client: params.client,
      forwardTo: params.forwardTo,
    });
    forwarded = result.forwarded;
  } catch (error) {
    console.error("[inbound-email] forward failed", error);
  }

  return { stored: true, duplicate: false, ignored: false, forwarded, record: inserted.record };
}
