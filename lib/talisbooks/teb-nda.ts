/**
 * Per-TEB NDA gate. Off unless talisbooks_books.settings.requireNda is true.
 * The English agreement text is stored and shown exactly as written.
 */

export const TEB_NDA_SETTING_KEY = "requireNda";
export const TEB_NDA_DOCUMENT = "nda";
export const TEB_NDA_COOKIE = "talis_teb_nda";
export const TEB_NDA_COOKIE_SCOPE = "teb-nda";
export const TEB_NDA_COOKIE_MAX_AGE = 60 * 60 * 24 * 90;
export const TEB_NDA_VERSION = "2026-12-28";

export const TEB_NDA_TITLE = "Tsplits Inc. Non-Disclosure Agreement";

export const TEB_NDA_TEXT = `Tsplits Inc. Non-Disclosure Agreement

This Agreement is between Tsplits Inc., 342 Eskasoni Road, Northside East Bay, Nova Scotia, Canada, B1J 1K8 ("Tsplits Inc."), and the person signing below ("Recipient").

1. Purpose
Tsplits Inc. is sharing information about its Tsplits™ platform so the Recipient can learn about it and consider working with Tsplits Inc.

2. Confidential Information
Confidential Information means all non-public information Tsplits Inc. shares with the Recipient, in any form. This includes the Tsplits™ platform and its features, Mapsite structure, PINs, TEBs, pricing and commercial models, business and marketing plans, processes, software, AI tools, partners and customers.

3. Recipient's Obligations
The Recipient agrees to:
- Keep Confidential Information private and not share it with anyone without written permission from Tsplits Inc.
- Use it only for the purpose above.
- Not copy, reproduce, forward or publish it, including screenshots, recordings or downloads.
- Not use it to build, copy or help anyone else build a competing product or service.

4. Exceptions
These obligations do not apply to information that is already public through no fault of the Recipient, that the Recipient already lawfully had, or that the Recipient lawfully receives from someone else without a duty of confidence. The Recipient may disclose information if the law requires it, after telling Tsplits Inc. where allowed.

5. Ownership
All Confidential Information remains the property of Tsplits Inc. Signing this Agreement gives the Recipient no licence or ownership rights.

6. Return of Information
When Tsplits Inc. asks, the Recipient will return or delete any Confidential Information in their possession.

7. Term
This Agreement starts on the date it is signed. The Recipient's obligations continue for five years from that date, and for trade secrets for as long as they remain trade secrets.

8. No Other Commitment
This Agreement does not create an employment, partnership or agency relationship, and does not require either party to enter into any further agreement.

9. Remedies
A breach of this Agreement may cause Tsplits Inc. harm that money alone cannot fix, so Tsplits Inc. may seek a court order to stop the breach, along with any other remedy available by law.

10. Governing Law
This Agreement is governed by the laws of Nova Scotia, Canada, and the parties submit to the jurisdiction of the courts located in Nova Scotia, Canada.

11. Electronic Signature
The Recipient agrees that signing electronically has the same effect as signing by hand.`;

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

/** True only when settings.requireNda is boolean true. Missing or false stays off. */
export function bookRequiresNda(settings: unknown): boolean {
  return record(settings)[TEB_NDA_SETTING_KEY] === true;
}

export function withRequireNda(
  settings: unknown,
  requireNda: boolean,
): Record<string, unknown> {
  return { ...record(settings), [TEB_NDA_SETTING_KEY]: requireNda };
}

export function tebNdaPlainText(input: {
  bookSlug: string;
  bookTitle?: string | null;
  fastCode?: string | null;
}): string {
  const slug = input.bookSlug.trim();
  const title = input.bookTitle?.trim() || "";
  const code = input.fastCode?.trim().toUpperCase() || "";
  return [
    TEB_NDA_TEXT,
    "",
    `TEB: ${slug}`,
    title ? `TEB title: ${title}` : "",
    code ? `FAST Code: ${code}` : "",
    `Agreement version: ${TEB_NDA_VERSION}`,
  ]
    .filter((line, index, lines) => line !== "" || lines[index - 1] !== "")
    .join("\n");
}

export function isSafeTebReturnPath(path: string | null | undefined): boolean {
  const value = path?.trim() || "";
  if (!value.startsWith("/") || value.startsWith("//")) return false;
  if (value.includes("\\") || value.includes("://")) return false;
  return (
    /^\/talisbooks\/viewer\/[^/?#]+/.test(value) ||
    /^\/[a-z0-9]+\/teb\/?$/i.test(value)
  );
}
