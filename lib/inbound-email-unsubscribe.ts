const UNSUBSCRIBE_PATTERNS: readonly RegExp[] = [
  /\bunsubscribe\b/i,
  /\bremove me\b/i,
  /\bopt[\s-]?out\b/i,
  /\btake me off\b/i,
  /\bstop (emailing|mailing|contacting)\b/i,
  /\bdo not (email|contact|mail)\b/i,
  /\bdon't (email|contact|mail)\b/i,
  /\bplease stop\b/i,
  /^\s*stop\s*[.!]?\s*$/im,
  /\babmelden\b/i,
  /\babbestellen\b/i,
  /\baustragen\b/i,
  /\bbitte entfernen\b/i,
  /\bentfernen sie mich\b/i,
  /\bkeine (weiteren )?(e-?mails?|nachrichten)\b/i,
  /\bnicht mehr (kontaktieren|anschreiben|mailen)\b/i,
  /\bstopp\b/i,
];

function openingLines(body: string | null | undefined, maxLines = 8, maxChars = 800): string {
  const text = (body || "").replace(/\r\n/g, "\n").trim();
  if (!text) return "";
  return text.split("\n").slice(0, maxLines).join("\n").slice(0, maxChars);
}

/** True when the subject or the first lines of the body ask to unsubscribe (EN or DE). */
export function detectUnsubscribe(subject: string | null | undefined, body: string | null | undefined): boolean {
  const haystack = `${subject || ""}\n${openingLines(body)}`;
  return UNSUBSCRIBE_PATTERNS.some((pattern) => pattern.test(haystack));
}
