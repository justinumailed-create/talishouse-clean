import { outreachTestRecipients } from "@/lib/outreach/test-recipients";

/** Testing window ends on this UTC date (inclusive). */
export const OUTREACH_TESTING_ENDS_ON = "2026-12-31";

export function outreachLiveSendEnabled(
  raw: string | null | undefined = process.env.OUTREACH_LIVE_SEND,
): boolean {
  const value = (raw || "").trim().toLowerCase();
  return value === "1" || value === "true" || value === "yes" || value === "on";
}

export function outreachTestingActive(now: Date = new Date()): boolean {
  return now.toISOString().slice(0, 10) <= OUTREACH_TESTING_ENDS_ON;
}

/**
 * Until testing ends, and whenever OUTREACH_LIVE_SEND is off, CRM sends go
 * only to the test allowlist.
 */
export function shouldRouteOutreachToTestRecipients(
  options: { now?: Date; liveSend?: boolean } = {},
): boolean {
  const now = options.now ?? new Date();
  if (outreachTestingActive(now)) return true;
  const live = options.liveSend ?? outreachLiveSendEnabled();
  return !live;
}

export type OutreachSendRoute = {
  testRouted: boolean;
  recipients: string[];
  intendedRecipient: string | null;
  kind: "test" | "outreach";
};

export function resolveOutreachSendRoute(input: {
  contactEmail: string | null | undefined;
  now?: Date;
  liveSend?: boolean;
  testRecipientsRaw?: string | null;
}): OutreachSendRoute {
  const intended = (input.contactEmail || "").trim() || null;
  const testRouted = shouldRouteOutreachToTestRecipients({
    now: input.now,
    liveSend: input.liveSend,
  });
  if (testRouted) {
    return {
      testRouted: true,
      recipients: outreachTestRecipients(input.testRecipientsRaw ?? process.env.OUTREACH_TEST_RECIPIENTS),
      intendedRecipient: intended,
      kind: "test",
    };
  }
  return {
    testRouted: false,
    recipients: intended ? [intended] : [],
    intendedRecipient: intended,
    kind: "outreach",
  };
}
