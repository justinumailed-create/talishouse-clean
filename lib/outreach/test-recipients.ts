import { extractEmailAddress } from "@/lib/inbound-email-address";

export const DEFAULT_OUTREACH_TEST_RECIPIENTS = [
  "just.inumailed@gmail.com",
  "remecom@mac.com",
] as const;

function parseRecipientList(raw: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of raw.split(",")) {
    const email = extractEmailAddress(part);
    if (!email || !email.includes("@") || seen.has(email)) continue;
    seen.add(email);
    out.push(email);
  }
  return out;
}

/** Allowlist for admin outreach test sends. Env OUTREACH_TEST_RECIPIENTS overrides the default pair. */
export function outreachTestRecipients(
  raw: string | null | undefined = process.env.OUTREACH_TEST_RECIPIENTS,
): string[] {
  const parsed = parseRecipientList(raw || "");
  return parsed.length > 0 ? parsed : [...DEFAULT_OUTREACH_TEST_RECIPIENTS];
}

export function isOutreachTestRecipient(
  email: string,
  raw: string | null | undefined = process.env.OUTREACH_TEST_RECIPIENTS,
): boolean {
  const normalized = extractEmailAddress(email);
  if (!normalized) return false;
  return outreachTestRecipients(raw).includes(normalized);
}
