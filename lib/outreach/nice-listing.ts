import {
  TSPLITS_INC_CONTACT_LINE,
  TSPLITS_INC_EMAIL,
  TSPLITS_INC_MAILING_LINE,
} from "./company";

export const NICE_LISTING_SUBJECT_PREFIX = "Nice Listing…";
export const NICE_LISTING_STAGE_ONE_URL = "https://www.tsplits.com/aisha";
export const NICE_LISTING_UNSUBSCRIBE_MAILTO = `mailto:${TSPLITS_INC_EMAIL}?subject=Unsubscribe`;

export const NICE_LISTING_HEADERS = {
  "List-Unsubscribe": `<${NICE_LISTING_UNSUBSCRIBE_MAILTO}>`,
  "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
} as const;

export type NiceListingInput = {
  firstName: string;
  listingAddress: string;
  streetForSubject?: string;
};

/** Street used in the subject: the listing address up to the first comma. */
export function streetFromListingAddress(listingAddress: string): string {
  const trimmed = listingAddress.trim();
  if (!trimmed) return "";
  return (trimmed.split(",")[0] || trimmed).trim();
}

export function niceListingSubject(streetForSubject: string): string {
  const street = streetForSubject.trim();
  return street ? `${NICE_LISTING_SUBJECT_PREFIX} ${street}` : NICE_LISTING_SUBJECT_PREFIX;
}

export function resolveStreetForSubject(input: NiceListingInput): string {
  return (input.streetForSubject || "").trim() || streetFromListingAddress(input.listingAddress);
}

export const NICE_LISTING_FOOTER_REASON =
  'You are receiving this because your business contact details are publicly listed and this relates to your brokerage. If you would prefer not to hear from us, unsubscribe here (mailto:welcome@tsplits.com?subject=Unsubscribe) or reply with "Unsubscribe" and we will remove you within 10 business days.';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function niceListingGreeting(firstName: string, listingAddress: string): string {
  return `Hi ${firstName.trim()}. Recently I came across your Listing at ${listingAddress.trim()}.  I think it would be perfect for you to explore, if you could make your in-house advertising revenue producing. We hereby invite you to do just that.`;
}

export function niceListingParagraphs(input: NiceListingInput): string[] {
  return [
    niceListingGreeting(input.firstName, input.listingAddress),
    "We are seeking real estate brokerages with high end or otherwise special listings to help develop and functionally utilize an innovative new in-house advertising platform that can become revenue producing, if desired.",
    "There is a modest setup cost associated with participation. However, to make this development phase more attractive, we are prepared to give you a second year at that same cost, even if by then standard retail pricing will have been instituted.",
    "Please follow this link to have Customer Service explain stage one.",
    "If this opportunity is of interest, please contact us. We'd be pleased to help initiate next steps.",
    "Aisha for Tsplits Inc.",
  ];
}

export function buildNiceListingText(input: NiceListingInput): string {
  const paragraphs = niceListingParagraphs(input).map((paragraph, index) =>
    index === 3
      ? `Please follow this link (${NICE_LISTING_STAGE_ONE_URL}) to have Customer Service explain stage one.`
      : paragraph,
  );
  return [...paragraphs, "", TSPLITS_INC_CONTACT_LINE, TSPLITS_INC_MAILING_LINE, NICE_LISTING_FOOTER_REASON].join(
    "\n\n",
  );
}

export function buildNiceListingHtml(input: NiceListingInput): string {
  const paragraphs = niceListingParagraphs(input).map((paragraph, index) => {
    if (index === 3) {
      return `<p>Please follow <a href="${NICE_LISTING_STAGE_ONE_URL}">this link</a> to have Customer Service explain stage one.</p>`;
    }
    return `<p>${escapeHtml(paragraph)}</p>`;
  });
  const footerReason = escapeHtml(NICE_LISTING_FOOTER_REASON).replace(
    "mailto:welcome@tsplits.com?subject=Unsubscribe",
    `<a href="${NICE_LISTING_UNSUBSCRIBE_MAILTO}">mailto:welcome@tsplits.com?subject=Unsubscribe</a>`,
  );
  return [
    ...paragraphs,
    '<hr style="border:none;border-top:1px solid #ddd;margin:24px 0 12px">',
    `<p style="font-size:12px;color:#666;line-height:1.5">${TSPLITS_INC_CONTACT_LINE}<br>${TSPLITS_INC_MAILING_LINE}<br>${footerReason}</p>`,
  ].join("");
}

export function buildNiceListingEmail(input: NiceListingInput): {
  subject: string;
  html: string;
  text: string;
  headers: Record<string, string>;
} {
  return {
    subject: niceListingSubject(resolveStreetForSubject(input)),
    html: buildNiceListingHtml(input),
    text: buildNiceListingText(input),
    headers: { ...NICE_LISTING_HEADERS },
  };
}
