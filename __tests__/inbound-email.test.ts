import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { detectUnsubscribe } from "@/lib/inbound-email-unsubscribe";
import { isInboundMailbox, parseForwardRecipients } from "@/lib/inbound-email-address";
import { sanitizeEmailHtml } from "@/lib/sanitize-email-html";
import {
  buildReplyHeaders,
  forwardInboundCopy,
  ingestReceivedEmail,
  isAddressUnsubscribed,
  type InboundEmailRecord,
  type InboundEmailStore,
  type NewInboundEmailRow,
  type ReceivedEmailPayload,
  type ResendReceivingClient,
} from "@/lib/inbound-email";
import { handleInboundEmailWebhook, verifyResendWebhookPayload } from "@/lib/inbound-email-webhook";
import { getAdminNavItems } from "@/lib/admin-nav";
import { getAdminAccountByFastCode } from "@/lib/admin-constants";
import { accountCanAccessAdminPath } from "@/lib/admin-route-access";

const WEBHOOK_SECRET = "whsec_" + Buffer.from("tsplits-inbound-test-secret").toString("base64");

function signPayload(payload: string, id = "msg_test_1", timestamp = Math.floor(Date.now() / 1000).toString()) {
  const secret = Buffer.from(WEBHOOK_SECRET.replace(/^whsec_/, ""), "base64");
  const signature = createHmac("sha256", secret).update(`${id}.${timestamp}.${payload}`).digest("base64");
  return {
    id,
    timestamp,
    signature: `v1,${signature}`,
    headers: {
      get(name: string) {
        const key = name.toLowerCase();
        if (key === "svix-id") return id;
        if (key === "svix-timestamp") return timestamp;
        if (key === "svix-signature") return `v1,${signature}`;
        return null;
      },
    },
  };
}

function memoryStore(seed: InboundEmailRecord[] = []): InboundEmailStore & { rows: InboundEmailRecord[] } {
  const rows = [...seed];
  return {
    rows,
    async findByResendId(resendEmailId) {
      return rows.find((row) => row.resendEmailId === resendEmailId) ?? null;
    },
    async insert(row: NewInboundEmailRow) {
      const existing = rows.find((item) => item.resendEmailId === row.resend_email_id);
      if (existing) return { record: existing, created: false };
      const record: InboundEmailRecord = {
        id: `id-${rows.length + 1}`,
        resendEmailId: row.resend_email_id,
        fromEmail: row.from_email,
        fromName: row.from_name,
        toEmail: row.to_email,
        subject: row.subject,
        textBody: row.text_body,
        htmlBody: row.html_body,
        messageId: row.message_id,
        inReplyTo: row.in_reply_to,
        referencesHeader: row.references_header,
        receivedAt: row.received_at,
        readAt: null,
        isUnsubscribe: row.is_unsubscribe,
        repliedAt: null,
        linkedProspectId: null,
        attachments: Array.isArray((row.raw_metadata.attachments as unknown[]) || [])
          ? ((row.raw_metadata.attachments as Array<{ filename: string; size: number; contentType: string | null }>) ?? [])
          : [],
      };
      rows.push(record);
      return { record, created: true };
    },
    async list() {
      return rows;
    },
    async getById(id) {
      return rows.find((row) => row.id === id) ?? null;
    },
    async setReadAt(id, readAt) {
      const row = rows.find((item) => item.id === id);
      if (!row) return null;
      row.readAt = readAt;
      return row;
    },
    async setRepliedAt(id, repliedAt) {
      const row = rows.find((item) => item.id === id);
      if (!row) return null;
      row.repliedAt = repliedAt;
      row.readAt = repliedAt;
      return row;
    },
    async hasUnsubscribeFrom(email) {
      return rows.some((row) => row.isUnsubscribe && row.fromEmail === email.trim().toLowerCase());
    },
  };
}

function received(overrides: Partial<ReceivedEmailPayload> = {}): ReceivedEmailPayload {
  return {
    id: "recv_1",
    from: "broker@example.com",
    to: ["welcome@tsplits.com"],
    subject: "Partnership question",
    html: "<p>Hello</p>",
    text: "Hello",
    headers: {
      from: "Ada Broker <broker@example.com>",
      "message-id": "<msg-1@example.com>",
      "in-reply-to": "<prev@example.com>",
      references: "<prev@example.com>",
    },
    message_id: "<msg-1@example.com>",
    created_at: "2026-12-30T10:00:00.000Z",
    attachments: [{ filename: "deck.pdf", size: 2048, content_type: "application/pdf" }],
    ...overrides,
  };
}

function mockClient(email: ReceivedEmailPayload, send = vi.fn(async () => ({ id: "sent_1" }))): ResendReceivingClient {
  return {
    getReceivedEmail: vi.fn(async () => email),
    sendEmail: send,
  };
}

describe("inbound email unsubscribe detection", () => {
  it("flags English and German unsubscribe wording in the subject or opening lines", () => {
    expect(detectUnsubscribe("Please unsubscribe", "Hello")).toBe(true);
    expect(detectUnsubscribe("Hello", "Please remove me from this list.")).toBe(true);
    expect(detectUnsubscribe("STOP", "Thanks")).toBe(true);
    expect(detectUnsubscribe("Abmelden", "Guten Tag")).toBe(true);
    expect(detectUnsubscribe("Frage", "Bitte entfernen Sie mich aus dem Verteiler.")).toBe(true);
    expect(detectUnsubscribe("Meeting", "Looking forward to the call.")).toBe(false);
  });

  it("exports isAddressUnsubscribed for later outreach checks", async () => {
    const store = memoryStore();
    await store.insert({
      resend_email_id: "u1",
      from_email: "stop@example.com",
      from_name: null,
      to_email: "welcome@tsplits.com",
      subject: "Unsubscribe",
      text_body: "Please unsubscribe",
      html_body: null,
      message_id: null,
      in_reply_to: null,
      references_header: null,
      received_at: new Date().toISOString(),
      is_unsubscribe: true,
      raw_metadata: {},
    });
    expect(await isAddressUnsubscribed("Stop@example.com", store)).toBe(true);
    expect(await isAddressUnsubscribed("other@example.com", store)).toBe(false);
  });
});

describe("inbound email webhook security and ingest", () => {
  it("rejects unsigned and invalid signatures", async () => {
    const payload = JSON.stringify({ type: "email.received", data: { email_id: "recv_1" } });
    const unsigned = await handleInboundEmailWebhook({
      payload,
      secret: WEBHOOK_SECRET,
      headers: { get: () => null },
      store: memoryStore(),
      client: mockClient(received()),
    });
    expect(unsigned.status).toBe(400);

    const signed = signPayload(payload);
    const invalid = await handleInboundEmailWebhook({
      payload,
      secret: WEBHOOK_SECRET,
      headers: {
        get(name: string) {
          if (name === "svix-id") return signed.id;
          if (name === "svix-timestamp") return signed.timestamp;
          if (name === "svix-signature") return "v1,not-a-real-signature";
          return null;
        },
      },
      store: memoryStore(),
      client: mockClient(received()),
    });
    expect(invalid.status).toBe(400);
    expect(() =>
      verifyResendWebhookPayload({
        payload,
        secret: WEBHOOK_SECRET,
        headers: signed.headers,
      }),
    ).not.toThrow();
  });

  it("stores a verified email once and stays idempotent on the Resend id", async () => {
    const store = memoryStore();
    const send = vi.fn(async () => ({ id: "sent_1" }));
    const client = mockClient(received(), send);
    const payload = JSON.stringify({
      type: "email.received",
      data: { email_id: "recv_1", from: "broker@example.com" },
    });
    const signed = signPayload(payload);

    const first = await handleInboundEmailWebhook({
      payload,
      secret: WEBHOOK_SECRET,
      headers: signed.headers,
      store,
      client,
      forwardTo: "",
    });
    const second = await handleInboundEmailWebhook({
      payload,
      secret: WEBHOOK_SECRET,
      headers: signed.headers,
      store,
      client,
      forwardTo: "",
    });

    expect(first.status).toBe(200);
    expect(first.body.duplicate).toBe(false);
    expect(second.status).toBe(200);
    expect(second.body.duplicate).toBe(true);
    expect(store.rows).toHaveLength(1);
    expect(store.rows[0]?.fromEmail).toBe("broker@example.com");
    expect(store.rows[0]?.fromName).toBe("Ada Broker");
    expect(store.rows[0]?.messageId).toBe("<msg-1@example.com>");
    expect(store.rows[0]?.inReplyTo).toBe("<prev@example.com>");
    expect(store.rows[0]?.attachments[0]).toEqual({
      filename: "deck.pdf",
      size: 2048,
      contentType: "application/pdf",
    });
    expect(client.getReceivedEmail).toHaveBeenCalledTimes(1);
    expect(send).not.toHaveBeenCalled();
  });

  it("does not forward mail from welcome@tsplits.com and skips storing that loop", async () => {
    const store = memoryStore();
    const send = vi.fn(async () => ({ id: "sent_1" }));
    const client = mockClient(
      received({
        from: "welcome@tsplits.com",
        headers: { from: "Tsplits™ <welcome@tsplits.com>" },
      }),
      send,
    );
    const result = await ingestReceivedEmail({
      emailId: "recv_loop",
      webhookMeta: {},
      store,
      client,
      forwardTo: "just.inumailed@gmail.com,remecom@mac.com",
    });
    expect(result.ignored).toBe(true);
    expect(store.rows).toHaveLength(0);
    expect(send).not.toHaveBeenCalled();
    expect(isInboundMailbox("Tsplits™ <welcome@tsplits.com>")).toBe(true);
    expect(parseForwardRecipients("welcome@tsplits.com, just.inumailed@gmail.com")).toEqual([
      "just.inumailed@gmail.com",
    ]);
  });

  it("forwards a copy with Reply-To set to the original sender, but not unsubscribes", async () => {
    const send = vi.fn(async () => ({ id: "sent_1" }));
    const client = mockClient(received(), send);
    const store = memoryStore();
    const stored = await ingestReceivedEmail({
      emailId: "recv_1",
      webhookMeta: {},
      store,
      client,
      forwardTo: "just.inumailed@gmail.com, remecom@mac.com",
    });
    expect(stored.forwarded).toBe(true);
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({
        from: "Tsplits™ <welcome@tsplits.com>",
        to: ["just.inumailed@gmail.com", "remecom@mac.com"],
        replyTo: "broker@example.com",
      }),
    );

    send.mockClear();
    const unsub = await ingestReceivedEmail({
      emailId: "recv_unsub",
      webhookMeta: {},
      store,
      client: mockClient(received({ id: "recv_unsub", subject: "Unsubscribe", text: "Please remove me" }), send),
      forwardTo: "just.inumailed@gmail.com",
    });
    expect(unsub.record?.isUnsubscribe).toBe(true);
    expect(unsub.forwarded).toBe(false);
    expect(send).not.toHaveBeenCalled();
  });
});

describe("inbound email helpers and admin wiring", () => {
  it("builds In-Reply-To and References for a reply", () => {
    const headers = buildReplyHeaders({
      id: "1",
      resendEmailId: "recv_1",
      fromEmail: "broker@example.com",
      fromName: null,
      toEmail: "welcome@tsplits.com",
      subject: "Hello",
      textBody: "Hi",
      htmlBody: null,
      messageId: "<msg-1@example.com>",
      inReplyTo: "<prev@example.com>",
      referencesHeader: "<prev@example.com>",
      receivedAt: "",
      readAt: null,
      isUnsubscribe: false,
      repliedAt: null,
      linkedProspectId: null,
      attachments: [],
    });
    expect(headers["In-Reply-To"]).toBe("<msg-1@example.com>");
    expect(headers.References).toBe("<prev@example.com> <msg-1@example.com>");
  });

  it("strips scripts from inbound HTML", () => {
    const clean = sanitizeEmailHtml('<p>Hi</p><script>alert(1)</script><a href="javascript:alert(1)">x</a>');
    expect(clean).toContain("<p>Hi</p>");
    expect(clean).not.toContain("script");
    expect(clean).not.toContain("javascript:");
  });

  it("adds Email to the admin nav and keeps the route behind dashboard access", () => {
    const items = getAdminNavItems(getAdminAccountByFastCode("ARUN"));
    expect(items.map((item) => item.href)).toContain("/admin/email");
    expect(accountCanAccessAdminPath(getAdminAccountByFastCode("ARUN"), "/admin/email")).toBe(true);
    const sql = readFileSync(resolve("supabase/migrations/137_inbound_emails.sql"), "utf8");
    expect(sql).toMatch(/create table if not exists public\.inbound_emails/);
    expect(sql).toMatch(/resend_email_id text not null/);
    expect(sql).toMatch(/unique \(resend_email_id\)/);
    expect(sql).toMatch(/enable row level security/);
    expect(sql).toMatch(/grant select, insert, update on table public\.inbound_emails to service_role/);
    expect(sql).not.toMatch(/grant .* to anon/i);
    const route = readFileSync(resolve("app/api/email/inbound/route.ts"), "utf8");
    expect(route).toContain("handleInboundEmailWebhook");
    const page = readFileSync(resolve("app/admin/email/page.tsx"), "utf8");
    expect(page).toContain("requireAdminScopePage");
    expect(page).not.toMatch(/TODO|placeholder|Kyptronix|—/);
  });
});

describe("forwardInboundCopy loop guard", () => {
  it("never forwards a message whose sender is welcome@tsplits.com", async () => {
    const send = vi.fn(async () => ({ id: "sent_1" }));
    const result = await forwardInboundCopy({
      record: {
        id: "1",
        resendEmailId: "recv_1",
        fromEmail: "welcome@tsplits.com",
        fromName: "Tsplits™",
        toEmail: "welcome@tsplits.com",
        subject: "Copy",
        textBody: "Hi",
        htmlBody: null,
        messageId: null,
        inReplyTo: null,
        referencesHeader: null,
        receivedAt: "",
        readAt: null,
        isUnsubscribe: false,
        repliedAt: null,
        linkedProspectId: null,
        attachments: [],
      },
      client: mockClient(received(), send),
      forwardTo: "just.inumailed@gmail.com",
    });
    expect(result).toEqual({ forwarded: false, reason: "loop" });
    expect(send).not.toHaveBeenCalled();
  });
});
