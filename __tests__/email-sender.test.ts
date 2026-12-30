import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  buildRequestReceivedHtml,
  ebookCompletedHtml,
  fastCodeGeneratedHtml,
  mapSiteAssignedHtml,
  mapSiteCompletedHtml,
  weeklyMarketingReportHtml,
} from "../lib/email-templates";

const send = vi.fn();

vi.mock("resend", () => ({
  Resend: class {
    emails = { send };
  },
}));

const ORIGINAL_RESEND_API_KEY = process.env.RESEND_API_KEY;
const ORIGINAL_EMAIL_FROM = process.env.EMAIL_FROM;

describe("email sender fallback", () => {
  beforeEach(() => {
    send.mockReset();
    send.mockResolvedValue({ data: { id: "msg_test" }, error: null });
    process.env.RESEND_API_KEY = "re_test_key";
    delete process.env.EMAIL_FROM;
  });

  afterEach(() => {
    if (ORIGINAL_RESEND_API_KEY === undefined) {
      delete process.env.RESEND_API_KEY;
    } else {
      process.env.RESEND_API_KEY = ORIGINAL_RESEND_API_KEY;
    }
    if (ORIGINAL_EMAIL_FROM === undefined) {
      delete process.env.EMAIL_FROM;
    } else {
      process.env.EMAIL_FROM = ORIGINAL_EMAIL_FROM;
    }
  });

  it("falls back to Tsplits™ <welcome@tsplits.com> when EMAIL_FROM is unset", async () => {
    const { sendBuildRequestReceived } = await import("../lib/email");
    await sendBuildRequestReceived({
      to: "user@example.com",
      recipientName: "Ada",
      requestId: "req_12345678",
    });

    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0][0].from).toBe("Tsplits™ <welcome@tsplits.com>");
  });

  it("uses EMAIL_FROM when it is set", async () => {
    process.env.EMAIL_FROM = "Custom <custom@example.com>";
    const { sendFastCodeGenerated } = await import("../lib/email");
    await sendFastCodeGenerated({
      to: "user@example.com",
      recipientName: "Ada",
      fastCode: "ABCD",
      mapsiteUrl: "https://example.com/ma/abcd",
    });

    expect(send.mock.calls[0][0].from).toBe("Custom <custom@example.com>");
  });

  it("does not send when RESEND_API_KEY is unset", async () => {
    delete process.env.RESEND_API_KEY;
    const { sendMapSiteCompleted } = await import("../lib/email");
    const result = await sendMapSiteCompleted({
      to: "user@example.com",
      recipientName: "Ada",
      fastCode: "ABCD",
      mapsiteUrl: "https://example.com/ma/abcd",
    });

    expect(result).toEqual({ sent: false, error: "RESEND_API_KEY not configured" });
    expect(send).not.toHaveBeenCalled();
  });

  it("uses the same from-address on inquiry and demo notification sends", async () => {
    const { sendOwnershipLearnMoreInquiry, sendDemoBuiltNotification } = await import("../lib/email");

    await sendOwnershipLearnMoreInquiry({
      recipients: ["team@example.com"],
      name: "Ada",
      email: "ada@example.com",
      topic: "Pricing",
      message: "Hello",
    });
    await sendDemoBuiltNotification({
      recipients: ["team@example.com"],
      code: "DEMO",
      propertyTitle: "Demo listing",
      streetAddress: "1 Main St",
      latitude: 1,
      longitude: 2,
      mapsiteHref: "/ma/demo",
      country: "CA",
      region: "BC",
      followUp: "Ada",
      followUpHasEmail: true,
    });

    expect(send).toHaveBeenCalledTimes(2);
    expect(send.mock.calls[0][0].from).toBe("Tsplits™ <welcome@tsplits.com>");
    expect(send.mock.calls[1][0].from).toBe("Tsplits™ <welcome@tsplits.com>");
  });
});

describe("email template brand", () => {
  const templates = [
    buildRequestReceivedHtml({ recipientName: "Ada", requestId: "req_12345678" }),
    fastCodeGeneratedHtml({
      recipientName: "Ada",
      fastCode: "ABCD",
      mapsiteUrl: "https://example.com/ma/abcd",
    }),
    mapSiteAssignedHtml({ recipientName: "Ada", clientName: "Client", fastCode: "ABCD" }),
    mapSiteCompletedHtml({
      recipientName: "Ada",
      fastCode: "ABCD",
      mapsiteUrl: "https://example.com/ma/abcd",
    }),
    ebookCompletedHtml({
      recipientName: "Ada",
      fastCode: "ABCD",
      ebookUrl: "https://example.com/ebook",
    }),
    weeklyMarketingReportHtml({
      recipientName: "Ada",
      fastCode: "ABCD",
      summaryText: "Summary",
    }),
  ];

  it("shows Tsplits™ as the sender brand and never Talishouse", () => {
    for (const html of templates) {
      expect(html).toContain("Tsplits™");
      expect(html).not.toContain("Talishouse");
    }
  });
});
