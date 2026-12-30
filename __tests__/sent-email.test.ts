import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
  logSentEmail,
  sentEmailMatchesQuery,
  type LogSentEmailInput,
  type SentEmailRecord,
  type SentEmailStore,
} from "@/lib/sent-email";
import { INBOUND_EMAIL_COPY } from "@/lib/inbound-email-copy";

function memoryStore(options?: { fail?: boolean }): SentEmailStore & { rows: SentEmailRecord[] } {
  const rows: SentEmailRecord[] = [];
  return {
    rows,
    async insert(input: LogSentEmailInput) {
      if (options?.fail) throw new Error("sent_emails insert failed");
      const record: SentEmailRecord = {
        id: `sent-${rows.length + 1}`,
        resendEmailId: input.resendEmailId ?? null,
        fromEmail: input.fromEmail,
        toEmails: input.toEmails,
        ccEmails: input.ccEmails ?? [],
        bccEmails: input.bccEmails ?? [],
        replyTo: input.replyTo ?? [],
        subject: input.subject ?? null,
        textBody: input.textBody ?? null,
        htmlBody: input.htmlBody ?? null,
        kind: input.kind,
        inReplyToInboundId: input.inReplyToInboundId ?? null,
        status: input.status ?? "sent",
        error: input.error ?? null,
        sentAt: new Date().toISOString(),
      };
      rows.push(record);
      return record;
    },
    async list(query) {
      return rows.filter((row) => sentEmailMatchesQuery(row, query || ""));
    },
    async getById(id) {
      return rows.find((row) => row.id === id) ?? null;
    },
    async listRepliesForInbound(inboundId) {
      return rows.filter((row) => row.inReplyToInboundId === inboundId);
    },
  };
}

describe("sent email logging", () => {
  it("records a reply linked to the inbound message", async () => {
    const store = memoryStore();
    const logged = await logSentEmail(
      {
        resendEmailId: "re_reply_1",
        fromEmail: "Tsplits™ <welcome@tsplits.com>",
        toEmails: ["broker@example.com"],
        subject: "Re: Partnership question",
        textBody: "Thanks for writing.",
        htmlBody: "<p>Thanks for writing.</p>",
        kind: "reply",
        inReplyToInboundId: "inbound-1",
      },
      store,
    );
    expect(logged?.kind).toBe("reply");
    expect(logged?.inReplyToInboundId).toBe("inbound-1");
    expect(store.rows).toHaveLength(1);
    expect(await store.listRepliesForInbound("inbound-1")).toHaveLength(1);
  });

  it("lets future outreach sends log through the shared helper", async () => {
    const store = memoryStore();
    await logSentEmail(
      {
        fromEmail: "welcome@tsplits.com",
        toEmails: ["Broker@Example.com"],
        subject: "Tsplits™ introduction",
        kind: "outreach",
      },
      store,
    );
    expect(store.rows[0]?.kind).toBe("outreach");
    expect(sentEmailMatchesQuery(store.rows[0]!, "broker@example.com")).toBe(true);
    expect(sentEmailMatchesQuery(store.rows[0]!, "introduction")).toBe(true);
    expect(sentEmailMatchesQuery(store.rows[0]!, "missing")).toBe(false);
  });

  it("never throws when logging fails", async () => {
    const store = memoryStore({ fail: true });
    await expect(
      logSentEmail(
        {
          fromEmail: "welcome@tsplits.com",
          toEmails: ["broker@example.com"],
          subject: "Hello",
          kind: "transactional",
        },
        store,
      ),
    ).resolves.toBeNull();
  });
});

describe("sent email API and admin wiring", () => {
  it("exposes a protected Sent list route and Inbox Sent tabs", () => {
    const route = readFileSync(resolve("app/api/email/sent/route.ts"), "utf8");
    expect(route).toContain("listSentEmails");
    expect(route).toContain("Unauthorized");
    expect(route).toContain("/admin/email");

    const page = readFileSync(resolve("app/admin/email/page.tsx"), "utf8");
    expect(page).toContain("listSentEmails");
    expect(page).toContain("initialSent");

    const ui = readFileSync(resolve("components/admin/AdminEmailInbox.tsx"), "utf8");
    expect(ui).toContain("copy.inboxTab");
    expect(ui).toContain("copy.sentTab");
    expect(ui).toContain("threadReplies");
    expect(ui).not.toMatch(/TODO|Kyptronix|—/);

    const actions = readFileSync(resolve("app/admin/email/actions.ts"), "utf8");
    expect(actions).toContain('kind: "reply"');
    expect(actions).toContain("inReplyToInboundId");

    const central = readFileSync(resolve("lib/email.ts"), "utf8");
    expect(central).toContain("logSentEmail");
    expect(central).toContain("sendSiteEmail");
    expect(central).toContain('kind: "transactional"');

    const inbound = readFileSync(resolve("lib/inbound-email.ts"), "utf8");
    expect(inbound).toContain("sendSiteEmail");
    expect(inbound).not.toContain("emails.send");
  });

  it("keeps Sent migration service-role only and searchable by recipient", () => {
    const sql = readFileSync(resolve("supabase/migrations/138_sent_emails.sql"), "utf8");
    expect(sql).toMatch(/create table if not exists public\.sent_emails/);
    expect(sql).toMatch(/resend_email_id text/);
    expect(sql).toMatch(/to_emails text\[\]/);
    expect(sql).toMatch(/in_reply_to_inbound_id uuid references public\.inbound_emails\(id\)/);
    expect(sql).toMatch(/sent_at desc/);
    expect(sql).toMatch(/to_search/);
    expect(sql).toMatch(/sent_emails_set_to_search/);
    expect(sql).toMatch(/before insert or update of to_emails, to_search/);
    expect(sql).not.toMatch(/generated always as/i);
    expect(sql).toMatch(/enable row level security/);
    expect(sql).toMatch(/grant select, insert, update on table public\.sent_emails to service_role/);
    expect(sql).not.toMatch(/grant .* to anon/i);
  });

  it("uses Inbox and Sent labels in English and German", () => {
    expect(INBOUND_EMAIL_COPY.en.inboxTab).toBe("Inbox");
    expect(INBOUND_EMAIL_COPY.en.sentTab).toBe("Sent");
    expect(INBOUND_EMAIL_COPY.de.inboxTab).toBe("Posteingang");
    expect(INBOUND_EMAIL_COPY.de.sentTab).toBe("Gesendet");
    expect(JSON.stringify(INBOUND_EMAIL_COPY)).not.toMatch(/—|Kyptronix|TODO/);
  });
});

describe("transactional send logging", () => {
  it("still reports a successful send when sent_emails logging is unavailable", async () => {
    const send = vi.fn(async () => ({ data: { id: "msg_logged" }, error: null }));
    vi.resetModules();
    vi.doMock("resend", () => ({
      Resend: class {
        emails = { send };
      },
    }));
    process.env.RESEND_API_KEY = "re_test_key";
    delete process.env.EMAIL_FROM;
    const { sendBuildRequestReceived } = await import("@/lib/email");
    const result = await sendBuildRequestReceived({
      to: "user@example.com",
      recipientName: "Ada",
      requestId: "req_12345678",
    });
    expect(result.sent).toBe(true);
    expect(send).toHaveBeenCalledTimes(1);
  });
});
