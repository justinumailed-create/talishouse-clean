import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseAdmin, isSupabaseAdminConfigured } from "@/lib/supabaseAdmin";
import { extractEmailAddress } from "@/lib/inbound-email-address";

export const SENT_EMAIL_KINDS = ["reply", "outreach", "transactional", "test"] as const;
export type SentEmailKind = (typeof SENT_EMAIL_KINDS)[number];

export type SentEmailRecord = {
  id: string;
  resendEmailId: string | null;
  fromEmail: string;
  toEmails: string[];
  ccEmails: string[];
  bccEmails: string[];
  replyTo: string[];
  subject: string | null;
  textBody: string | null;
  htmlBody: string | null;
  kind: SentEmailKind;
  inReplyToInboundId: string | null;
  outreachContactId?: string | null;
  status: string;
  error: string | null;
  sentAt: string;
};

export type LogSentEmailInput = {
  resendEmailId?: string | null;
  fromEmail: string;
  toEmails: string[];
  ccEmails?: string[] | null;
  bccEmails?: string[] | null;
  replyTo?: string[] | null;
  subject?: string | null;
  textBody?: string | null;
  htmlBody?: string | null;
  kind: SentEmailKind;
  inReplyToInboundId?: string | null;
  outreachContactId?: string | null;
  status?: "sent" | "failed";
  error?: string | null;
  rawMetadata?: Record<string, unknown>;
};

export type SentEmailStore = {
  insert(input: LogSentEmailInput): Promise<SentEmailRecord>;
  list(query?: string): Promise<SentEmailRecord[]>;
  getById(id: string): Promise<SentEmailRecord | null>;
  listRepliesForInbound(inboundId: string): Promise<SentEmailRecord[]>;
};

function db(): SupabaseClient {
  return getSupabaseAdmin() as unknown as SupabaseClient;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => String(item)).filter(Boolean);
}

function normalizeKind(value: unknown): SentEmailKind {
  return SENT_EMAIL_KINDS.includes(value as SentEmailKind) ? (value as SentEmailKind) : "transactional";
}

function normalizeAddresses(values: readonly string[] | null | undefined): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of values ?? []) {
    const email = extractEmailAddress(raw) || raw.trim();
    if (!email || seen.has(email.toLowerCase())) continue;
    seen.add(email.toLowerCase());
    out.push(email);
  }
  return out;
}

export function mapSentEmailRow(row: Record<string, unknown>): SentEmailRecord {
  return {
    id: String(row.id),
    resendEmailId: (row.resend_email_id as string | null) ?? null,
    fromEmail: String(row.from_email),
    toEmails: asStringArray(row.to_emails),
    ccEmails: asStringArray(row.cc_emails),
    bccEmails: asStringArray(row.bcc_emails),
    replyTo: asStringArray(row.reply_to),
    subject: (row.subject as string | null) ?? null,
    textBody: (row.text_body as string | null) ?? null,
    htmlBody: (row.html_body as string | null) ?? null,
    kind: normalizeKind(row.kind),
    inReplyToInboundId: (row.in_reply_to_inbound_id as string | null) ?? null,
    outreachContactId: (row.outreach_contact_id as string | null) ?? null,
    status: String(row.status || "sent"),
    error: (row.error as string | null) ?? null,
    sentAt: String(row.sent_at),
  };
}

export function createSupabaseSentEmailStore(): SentEmailStore {
  return {
    async insert(input) {
      const row = {
        resend_email_id: input.resendEmailId || null,
        from_email: extractEmailAddress(input.fromEmail) || input.fromEmail,
        to_emails: normalizeAddresses(input.toEmails),
        cc_emails: input.ccEmails?.length ? normalizeAddresses(input.ccEmails) : null,
        bcc_emails: input.bccEmails?.length ? normalizeAddresses(input.bccEmails) : null,
        reply_to: input.replyTo?.length ? normalizeAddresses(input.replyTo) : null,
        subject: input.subject ?? null,
        text_body: input.textBody ?? null,
        html_body: input.htmlBody ?? null,
        kind: input.kind,
        in_reply_to_inbound_id: input.inReplyToInboundId ?? null,
        outreach_contact_id: input.outreachContactId ?? null,
        status: input.status ?? "sent",
        error: input.error ?? null,
        raw_metadata: input.rawMetadata ?? {},
      };
      const { data, error } = await db().from("sent_emails").insert(row).select("*").maybeSingle();
      if (error) throw new Error(error.message);
      if (!data) throw new Error("Insert returned no row");
      return mapSentEmailRow(data as Record<string, unknown>);
    },
    async list(query) {
      let builder = db().from("sent_emails").select("*").order("sent_at", { ascending: false }).limit(200);
      const q = (query || "").trim();
      if (q) {
        const escaped = q.replace(/[%_,]/g, "").toLowerCase();
        builder = builder.or(`to_search.ilike.%${escaped}%,subject.ilike.%${escaped}%`);
      }
      const { data, error } = await builder;
      if (error) throw new Error(error.message);
      return ((data || []) as Record<string, unknown>[]).map(mapSentEmailRow);
    },
    async getById(id) {
      const { data, error } = await db().from("sent_emails").select("*").eq("id", id).maybeSingle();
      if (error) throw new Error(error.message);
      return data ? mapSentEmailRow(data as Record<string, unknown>) : null;
    },
    async listRepliesForInbound(inboundId) {
      const { data, error } = await db()
        .from("sent_emails")
        .select("*")
        .eq("in_reply_to_inbound_id", inboundId)
        .order("sent_at", { ascending: true });
      if (error) throw new Error(error.message);
      return ((data || []) as Record<string, unknown>[]).map(mapSentEmailRow);
    },
  };
}

/** Shared logger for outreach and other sends. Never throws. */
export async function logSentEmail(
  input: LogSentEmailInput,
  store: SentEmailStore | null = isSupabaseAdminConfigured() ? createSupabaseSentEmailStore() : null,
): Promise<SentEmailRecord | null> {
  if (!store) return null;
  try {
    return await store.insert(input);
  } catch (error) {
    console.error("[sent-email] log failed", error);
    return null;
  }
}

export async function listSentEmails(query?: string): Promise<{ emails: SentEmailRecord[]; error: string | null }> {
  if (!isSupabaseAdminConfigured()) {
    return { emails: [], error: "Sent storage is not configured." };
  }
  try {
    const emails = await createSupabaseSentEmailStore().list(query);
    return { emails, error: null };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Sent storage is not available.";
    if (/sent_emails|schema cache|does not exist/i.test(message)) {
      return { emails: [], error: null };
    }
    return { emails: [], error: message };
  }
}

export async function listRepliesForInbound(inboundId: string): Promise<SentEmailRecord[]> {
  if (!isSupabaseAdminConfigured()) return [];
  try {
    return await createSupabaseSentEmailStore().listRepliesForInbound(inboundId);
  } catch (error) {
    console.error("[sent-email] reply lookup failed", error);
    return [];
  }
}

export function sentEmailMatchesQuery(email: SentEmailRecord, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const hay = `${email.toEmails.join(" ")} ${email.subject || ""} ${email.kind}`.toLowerCase();
  return hay.includes(q);
}
