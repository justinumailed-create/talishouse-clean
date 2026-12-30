/** Mailbox that receives Tsplits™ brokerage outreach replies. */
export const INBOUND_MAILBOX = "welcome@tsplits.com";

/** Visible From line for inbox replies and forwarded copies. */
export const INBOUND_FROM = "Tsplits™ <welcome@tsplits.com>";

export function extractEmailAddress(value: string | null | undefined): string {
  const raw = (value || "").trim();
  if (!raw) return "";
  const angled = raw.match(/<([^>]+)>/);
  const candidate = (angled?.[1] || raw).trim().toLowerCase();
  return candidate.replace(/^mailto:/i, "");
}

export function extractDisplayName(value: string | null | undefined): string | null {
  const raw = (value || "").trim();
  if (!raw) return null;
  const angled = raw.match(/^(.*)<[^>]+>\s*$/);
  if (!angled) return null;
  const name = angled[1].trim().replace(/^["']|["']$/g, "").trim();
  return name || null;
}

export function isInboundMailbox(value: string | null | undefined): boolean {
  return extractEmailAddress(value) === INBOUND_MAILBOX;
}

export function parseForwardRecipients(raw: string | null | undefined): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of (raw || "").split(",")) {
    const email = extractEmailAddress(part);
    if (!email || !email.includes("@") || seen.has(email) || email === INBOUND_MAILBOX) continue;
    seen.add(email);
    out.push(email);
  }
  return out;
}
