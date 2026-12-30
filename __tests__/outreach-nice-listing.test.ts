import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_OUTREACH_TEST_RECIPIENTS,
  isOutreachTestRecipient,
  outreachTestRecipients,
} from "@/lib/outreach/test-recipients";
import {
  NICE_LISTING_HEADERS,
  NICE_LISTING_SUBJECT_PREFIX,
  buildNiceListingEmail,
  niceListingGreeting,
  niceListingParagraphs,
  niceListingSubject,
  streetFromListingAddress,
} from "@/lib/outreach/nice-listing";
import { TSPLITS_INC_MAILING_LINE, TSPLITS_INC_PHONE, TSPLITS_INC_STREET_ADDRESS } from "@/lib/outreach/company";
import { INBOUND_EMAIL_COPY } from "@/lib/inbound-email-copy";
import { logSentEmail, type LogSentEmailInput, type SentEmailRecord, type SentEmailStore } from "@/lib/sent-email";

const ORIGINAL_ALLOWLIST = process.env.OUTREACH_TEST_RECIPIENTS;
const ORIGINAL_RESEND = process.env.RESEND_API_KEY;

afterEach(() => {
  if (ORIGINAL_ALLOWLIST === undefined) delete process.env.OUTREACH_TEST_RECIPIENTS;
  else process.env.OUTREACH_TEST_RECIPIENTS = ORIGINAL_ALLOWLIST;
  if (ORIGINAL_RESEND === undefined) delete process.env.RESEND_API_KEY;
  else process.env.RESEND_API_KEY = ORIGINAL_RESEND;
});

function walkTsFiles(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === ".next" || name === ".git" || name === "__tests__") continue;
    const path = join(dir, name);
    const stat = statSync(path);
    if (stat.isDirectory()) walkTsFiles(path, out);
    else if (/\.(ts|tsx|js|mjs)$/.test(name)) out.push(path);
  }
  return out;
}

describe("outreach test recipient allowlist", () => {
  it("defaults to the two approved test inboxes", () => {
    delete process.env.OUTREACH_TEST_RECIPIENTS;
    expect(outreachTestRecipients()).toEqual([...DEFAULT_OUTREACH_TEST_RECIPIENTS]);
    expect(isOutreachTestRecipient("Just.Inumailed@gmail.com")).toBe(true);
    expect(isOutreachTestRecipient("remecom@mac.com")).toBe(true);
    expect(isOutreachTestRecipient("broker@example.com")).toBe(false);
  });

  it("uses OUTREACH_TEST_RECIPIENTS when it is set", () => {
    process.env.OUTREACH_TEST_RECIPIENTS = "one@example.com, Two@Example.com";
    expect(outreachTestRecipients()).toEqual(["one@example.com", "two@example.com"]);
    expect(isOutreachTestRecipient("two@example.com")).toBe(true);
    expect(isOutreachTestRecipient("just.inumailed@gmail.com")).toBe(false);
  });

  it("falls back to the default pair when the env list is empty", () => {
    expect(outreachTestRecipients("  ,  ")).toEqual([...DEFAULT_OUTREACH_TEST_RECIPIENTS]);
  });
});

describe("Nice Listing outreach template", () => {
  const email = buildNiceListingEmail({
    firstName: "Ralf",
    listingAddress: "12 King Street, Timmins",
  });

  it("uses the exact subject, shortened body, footer, headers, and plain text", () => {
    expect(NICE_LISTING_SUBJECT_PREFIX).toBe("Nice Listing…");
    expect(streetFromListingAddress("41 Sunset Drive, Timmins, ON")).toBe("41 Sunset Drive");
    expect(niceListingSubject("41 Sunset Drive")).toBe("Nice Listing… 41 Sunset Drive");
    expect(email.subject).toBe("Nice Listing… 12 King Street");
    expect(
      buildNiceListingEmail({
        firstName: "Ralf",
        listingAddress: "41 Sunset Drive, Timmins, ON",
        streetForSubject: "41 Sunset Drive",
      }).subject,
    ).toBe("Nice Listing… 41 Sunset Drive");
    expect(niceListingGreeting("Ralf", "12 King Street, Timmins")).toBe(
      "Hi Ralf. Recently I came across your Listing at 12 King Street, Timmins.  I think it would be perfect for you to explore, if you could make your in-house advertising revenue producing. We hereby invite you to do just that.",
    );
    expect(niceListingParagraphs({ firstName: "Ralf", listingAddress: "12 King Street, Timmins" })).toEqual([
      "Hi Ralf. Recently I came across your Listing at 12 King Street, Timmins.  I think it would be perfect for you to explore, if you could make your in-house advertising revenue producing. We hereby invite you to do just that.",
      "We are seeking real estate brokerages with high end or otherwise special listings to help develop and functionally utilize an innovative new in-house advertising platform that can become revenue producing, if desired.",
      "There is a modest setup cost associated with participation. However, to make this development phase more attractive, we are prepared to give you a second year at that same cost, even if by then standard retail pricing will have been instituted.",
      "Please follow this link to have Customer Service explain stage one.",
      "If this opportunity is of interest, please contact us. We'd be pleased to help initiate next steps.",
      "Aisha for Tsplits Inc.",
    ]);
    expect(email.html).toContain('<a href="https://www.tsplits.com/aisha">this link</a>');
    expect(email.html).toContain('<hr style="border:none;border-top:1px solid #ddd;margin:24px 0 12px">');
    expect(email.html).toContain('<p style="font-size:12px;color:#666;line-height:1.5">');
    expect(email.html).toContain("Tsplits Inc. | welcome@tsplits.com | www.tsplits.com");
    expect(email.html).toContain(TSPLITS_INC_MAILING_LINE);
    expect(email.html).toContain(TSPLITS_INC_STREET_ADDRESS);
    expect(email.html).toContain(TSPLITS_INC_PHONE);
    expect(email.html).not.toMatch(/max-width/i);
    expect(email.html).toContain("can become revenue producing, if desired.");
    expect(email.html).toContain("modest setup cost associated with participation");
    expect(email.html).toContain("We'd be pleased to help initiate next steps.");
    expect(email.html).not.toContain("Tsplits Inc. is currently seeking select real estate brokerages");
    expect(email.html).not.toContain("revenue producing for them");
    expect(email.text).toContain("can become revenue producing, if desired.");
    expect(email.text).toContain("We'd be pleased to help initiate next steps.");
    expect(email.text).toContain("Please follow this link (https://www.tsplits.com/aisha) to have Customer Service explain stage one.");
    expect(email.text).toContain(TSPLITS_INC_MAILING_LINE);
    expect(email.headers).toEqual(NICE_LISTING_HEADERS);
    expect(email.headers["List-Unsubscribe"]).toBe("<mailto:welcome@tsplits.com?subject=Unsubscribe>");
    expect(email.headers["List-Unsubscribe-Post"]).toBe("List-Unsubscribe=One-Click");
  });

  it("escapes first name and listing address in HTML", () => {
    const unsafe = buildNiceListingEmail({
      firstName: `<Ada>`,
      listingAddress: `1 Main & "King"`,
    });
    expect(unsafe.html).toContain("Hi &lt;Ada&gt;.");
    expect(unsafe.html).toContain("1 Main &amp; &quot;King&quot;");
    expect(unsafe.html).not.toContain("<Ada>");
  });
});

describe("admin send test panel copy and wiring", () => {
  it("adds EN and DE Send test copy without em dashes or Kyptronix", () => {
    expect(INBOUND_EMAIL_COPY.en.sendTestTitle).toBe("Send test");
    expect(INBOUND_EMAIL_COPY.de.sendTestTitle).toBe("Test senden");
    expect(INBOUND_EMAIL_COPY.en.sendTestButton).toBe("Send test");
    expect(INBOUND_EMAIL_COPY.de.sendTestRecipient).toBe("Empfänger");
    expect(JSON.stringify(INBOUND_EMAIL_COPY)).not.toMatch(/—|Kyptronix|TODO/);

    const panel = readFileSync(resolve("components/admin/AdminOutreachTestPanel.tsx"), "utf8");
    expect(panel).toContain("rounded-md");
    expect(panel).toContain("outreach-test-recipient");
    expect(panel).toContain("outreach-test-street-for-subject");
    expect(panel).toContain("streetFromListingAddress");
    expect(INBOUND_EMAIL_COPY.en.sendTestStreetForSubject).toBe("Street for subject");
    expect(INBOUND_EMAIL_COPY.de.sendTestStreetForSubject).toBe("Straße für den Betreff");
    expect(panel).not.toMatch(/TODO|Kyptronix|—/);

    const page = readFileSync(resolve("app/admin/email/page.tsx"), "utf8");
    expect(page).toContain("outreachTestRecipients");
    expect(page).toContain("testRecipients");

    const actions = readFileSync(resolve("app/admin/email/actions.ts"), "utf8");
    expect(actions).toContain("isOutreachTestRecipient");
    expect(actions).toContain('kind: "test"');
    expect(actions).toContain("recipient_not_allowed");
  });
});

describe("every outbound send path is logged", () => {
  it("keeps Resend emails.send in the logged helper only", () => {
    const files = walkTsFiles(resolve("."));
    const sendSites: string[] = [];
    for (const file of files) {
      const source = readFileSync(file, "utf8");
      if (source.includes("emails.send") || source.includes("api.resend.com") || /nodemailer/.test(source)) {
        sendSites.push(file.replace(`${resolve(".")}/`, ""));
      }
    }
    expect(sendSites).toEqual(["lib/email.ts"]);

    const inbound = readFileSync(resolve("lib/inbound-email.ts"), "utf8");
    expect(inbound).toContain("sendSiteEmail");
    expect(inbound).toContain('kind: "transactional"');
    expect(inbound).not.toContain("emails.send");

    const email = readFileSync(resolve("lib/email.ts"), "utf8");
    expect(email).toContain("export async function sendSiteEmail");
    expect(email).toContain("sendNiceListingOutreach");
    expect(email).toContain('kind: "transactional"');
  });
});

describe("test send logging", () => {
  it("logs a test send and still succeeds when logging fails", async () => {
    const send = vi.fn(async () => ({ data: { id: "msg_test_outreach" }, error: null }));
    vi.resetModules();
    vi.doMock("resend", () => ({
      Resend: class {
        emails = { send };
      },
    }));
    const rows: LogSentEmailInput[] = [];
    vi.doMock("@/lib/sent-email", async () => {
      const actual = await vi.importActual<typeof import("@/lib/sent-email")>("@/lib/sent-email");
      return {
        ...actual,
        logSentEmail: async (input: LogSentEmailInput) => {
          rows.push(input);
          return null;
        },
      };
    });

    process.env.RESEND_API_KEY = "re_test_key";
    const { sendNiceListingOutreach } = await import("@/lib/email");
    const result = await sendNiceListingOutreach({
      to: "just.inumailed@gmail.com",
      firstName: "Ralf",
      listingAddress: "12 King Street, Timmins",
      kind: "test",
    });
    expect(result.sent).toBe(true);
    expect(send).toHaveBeenCalledTimes(1);
    expect(rows[0]?.kind).toBe("test");
    expect(rows[0]?.toEmails).toEqual(["just.inumailed@gmail.com"]);
    const firstCall = send.mock.calls.at(0) as unknown as
      | [
          {
            subject: string;
            html: string;
            text: string;
            headers: Record<string, string>;
          },
        ]
      | undefined;
    const payload = firstCall?.[0];
    expect(payload).toBeTruthy();
    if (!payload) throw new Error("missing send payload");
    expect(payload.subject).toBe("Nice Listing… 12 King Street");
    expect(payload.html).toContain("Aisha for Tsplits Inc.");
    expect(payload.text).toContain("Aisha for Tsplits Inc.");
    expect(payload.headers["List-Unsubscribe"]).toContain("mailto:welcome@tsplits.com?subject=Unsubscribe");
  });

  it("records kind test through the shared logger", async () => {
    const storeRows: SentEmailRecord[] = [];
    const store: SentEmailStore = {
      async insert(input) {
        const record: SentEmailRecord = {
          id: "sent-test-1",
          resendEmailId: input.resendEmailId ?? null,
          fromEmail: input.fromEmail,
          toEmails: input.toEmails,
          ccEmails: [],
          bccEmails: [],
          replyTo: [],
          subject: input.subject ?? null,
          textBody: input.textBody ?? null,
          htmlBody: input.htmlBody ?? null,
          kind: input.kind,
          inReplyToInboundId: null,
          status: input.status ?? "sent",
          error: input.error ?? null,
          sentAt: new Date().toISOString(),
        };
        storeRows.push(record);
        return record;
      },
      async list() {
        return storeRows;
      },
      async getById() {
        return storeRows[0] ?? null;
      },
      async listRepliesForInbound() {
        return [];
      },
    };
    const logged = await logSentEmail(
      {
        fromEmail: "Tsplits™ <welcome@tsplits.com>",
        toEmails: ["remecom@mac.com"],
        subject: "Nice Listing… 41 Sunset Drive",
        kind: "test",
      },
      store,
    );
    expect(logged?.kind).toBe("test");
  });
});
