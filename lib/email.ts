import { Resend } from "resend";
import {
  buildRequestReceivedHtml,
  ebookCompletedHtml,
  fastCodeGeneratedHtml,
  mapSiteAssignedHtml,
  mapSiteCompletedHtml,
  weeklyMarketingReportHtml,
} from "./email-templates";
import { logSentEmail, type SentEmailKind } from "./sent-email";
import { buildNiceListingEmail } from "./outreach/nice-listing";

const DEFAULT_EMAIL_FROM = "Tsplits™ <welcome@tsplits.com>";

function getResendApiKey(): string | undefined {
  return process.env.RESEND_API_KEY;
}

export function getEmailFrom(): string {
  return process.env.EMAIL_FROM || DEFAULT_EMAIL_FROM;
}

function getClient(): Resend | null {
  const resendApiKey = getResendApiKey();
  if (!resendApiKey) {
    console.warn("[email] RESEND_API_KEY is not set — emails will not be sent");
    return null;
  }
  return new Resend(resendApiKey);
}

export interface SendResult {
  sent: boolean;
  id?: string;
  error?: string;
}

export type SiteEmailInput = {
  to: string | readonly string[];
  subject: string;
  html?: string;
  text?: string;
  from?: string;
  replyTo?: string | readonly string[];
  headers?: Record<string, string>;
  kind?: SentEmailKind;
  inReplyToInboundId?: string | null;
  outreachContactId?: string | null;
  rawMetadata?: Record<string, unknown>;
};

function asAddressList(value: string | readonly string[] | undefined): string[] {
  if (!value) return [];
  return (Array.isArray(value) ? value : [value]).map((item) => item.trim()).filter(Boolean);
}

async function logSend(input: {
  resendEmailId?: string | null;
  fromEmail: string;
  toEmails: string[];
  replyTo?: string[];
  subject: string;
  html?: string;
  text?: string;
  kind: SentEmailKind;
  inReplyToInboundId?: string | null;
  outreachContactId?: string | null;
  status?: "sent" | "failed";
  error?: string | null;
  rawMetadata?: Record<string, unknown>;
}): Promise<void> {
  await logSentEmail({
    resendEmailId: input.resendEmailId,
    fromEmail: input.fromEmail,
    toEmails: input.toEmails,
    replyTo: input.replyTo,
    subject: input.subject,
    htmlBody: input.html ?? null,
    textBody: input.text ?? null,
    kind: input.kind,
    inReplyToInboundId: input.inReplyToInboundId,
    outreachContactId: input.outreachContactId,
    status: input.status,
    error: input.error,
    rawMetadata: input.rawMetadata,
  });
}

/** Single logged Resend send used by every outbound path on the site. */
export async function sendSiteEmail(input: SiteEmailInput): Promise<SendResult> {
  const toEmails = asAddressList(input.to);
  const replyTo = asAddressList(input.replyTo);
  const fromEmail = input.from?.trim() || getEmailFrom();
  const kind = input.kind ?? "transactional";
  const html = input.html?.trim() ? input.html : undefined;
  const text = input.text?.trim() ? input.text : undefined;
  const client = getClient();
  if (!client) {
    return { sent: false, error: "RESEND_API_KEY not configured" };
  }
  if (toEmails.length === 0) {
    return { sent: false, error: "Missing recipient" };
  }

  try {
    const payload = {
      from: fromEmail,
      to: toEmails,
      subject: input.subject,
      ...(html ? { html } : { text: text || "" }),
      ...(html && text ? { text } : {}),
      ...(replyTo.length === 1 ? { replyTo: replyTo[0] } : replyTo.length > 1 ? { replyTo } : {}),
      ...(input.headers ? { headers: input.headers } : {}),
    };
    const { data, error } = await client.emails.send(payload);

    if (error) {
      console.error("[email] Send error:", error);
      await logSend({
        fromEmail,
        toEmails,
        replyTo,
        subject: input.subject,
        html,
        text,
        kind,
        inReplyToInboundId: input.inReplyToInboundId,
        outreachContactId: input.outreachContactId,
        status: "failed",
        error: error.message,
        rawMetadata: input.rawMetadata,
      });
      return { sent: false, error: error.message };
    }

    await logSend({
      resendEmailId: data?.id,
      fromEmail,
      toEmails,
      replyTo,
      subject: input.subject,
      html,
      text,
      kind,
      inReplyToInboundId: input.inReplyToInboundId,
      outreachContactId: input.outreachContactId,
      rawMetadata: input.rawMetadata,
    });
    return { sent: true, id: data?.id };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    console.error("[email] Exception:", msg);
    await logSend({
      fromEmail,
      toEmails,
      replyTo,
      subject: input.subject,
      html,
      text,
      kind,
      inReplyToInboundId: input.inReplyToInboundId,
      outreachContactId: input.outreachContactId,
      status: "failed",
      error: msg,
      rawMetadata: input.rawMetadata,
    });
    return { sent: false, error: msg };
  }
}

async function send(to: string, subject: string, html: string): Promise<SendResult> {
  return sendSiteEmail({
    to,
    subject,
    html,
    kind: "transactional",
    rawMetadata: { helper: "send" },
  });
}

export async function sendBuildRequestReceived(params: {
  to: string;
  recipientName: string;
  requestId: string;
}): Promise<SendResult> {
  return send(
    params.to,
    "Your Mapsite Build Request Has Been Received",
    buildRequestReceivedHtml({
      recipientName: params.recipientName,
      requestId: params.requestId,
    }),
  );
}

export async function sendFastCodeGenerated(params: {
  to: string;
  recipientName: string;
  fastCode: string;
  mapsiteUrl: string;
}): Promise<SendResult> {
  return send(
    params.to,
    "Your Mapsite FAST Code is Ready",
    fastCodeGeneratedHtml({
      recipientName: params.recipientName,
      fastCode: params.fastCode,
      mapsiteUrl: params.mapsiteUrl,
    }),
  );
}

export async function sendMapSiteAssigned(params: {
  to: string;
  recipientName: string;
  clientName: string;
  fastCode: string;
}): Promise<SendResult> {
  return send(
    params.to,
    "New Mapsite Assigned to You",
    mapSiteAssignedHtml({
      recipientName: params.recipientName,
      clientName: params.clientName,
      fastCode: params.fastCode,
    }),
  );
}

export async function sendMapSiteCompleted(params: {
  to: string;
  recipientName: string;
  fastCode: string;
  mapsiteUrl: string;
}): Promise<SendResult> {
  return send(
    params.to,
    "Your Mapsite is Complete",
    mapSiteCompletedHtml({
      recipientName: params.recipientName,
      fastCode: params.fastCode,
      mapsiteUrl: params.mapsiteUrl,
    }),
  );
}

export async function sendEbookCompleted(params: {
  to: string;
  recipientName: string;
  fastCode: string;
  ebookUrl: string;
}): Promise<SendResult> {
  return send(
    params.to,
    "Your Talisbook™ is Ready",
    ebookCompletedHtml({
      recipientName: params.recipientName,
      fastCode: params.fastCode,
      ebookUrl: params.ebookUrl,
    }),
  );
}

export async function sendWeeklyMarketingReport(params: {
  to: string;
  recipientName: string;
  fastCode: string;
  summaryText: string;
}): Promise<SendResult> {
  return send(
    params.to,
    `Weekly Marketing Summary — ${params.fastCode.toUpperCase()}`,
    weeklyMarketingReportHtml({
      recipientName: params.recipientName,
      fastCode: params.fastCode,
      summaryText: params.summaryText,
    }),
  );
}

export async function sendOwnershipLearnMoreInquiry(params: {
  recipients: readonly string[];
  name: string;
  email: string;
  phone?: string;
  topic: string;
  message: string;
  /** Discuss a Project page: project location (Google formatted address). */
  location?: string;
  locationVerified?: boolean;
  channel?: string | null;
}): Promise<SendResult> {
  const phoneLine = params.phone?.trim()
    ? `<p><strong>Phone:</strong> ${escapeHtml(params.phone.trim())}</p>`
    : "";
  const locationLine = params.location?.trim()
    ? `<p><strong>Location:</strong> ${escapeHtml(params.location.trim())}${
        params.locationVerified ? " (Google-recognized)" : ""
      }</p>`
    : "";
  const discuss = params.channel === "discuss-page";
  const requestForm = params.channel === "webster-callback" || params.channel === "contact-us";
  const heading = requestForm
    ? params.channel === "webster-callback"
      ? "Call back request (Webster)"
      : "Contact Us (Home Market)"
    : discuss
      ? "Share a Project Vision"
      : "Ownership Learn More inquiry";
  const html = `
    <div style="font-family:system-ui,sans-serif;line-height:1.5;color:#111">
      <h2 style="margin:0 0 12px">${heading}</h2>
      <p><strong>Topic:</strong> ${escapeHtml(params.topic)}</p>
      <p><strong>Name:</strong> ${escapeHtml(params.name)}</p>
      <p><strong>Email:</strong> ${escapeHtml(params.email)}</p>
      ${phoneLine}
      ${locationLine}
      <p><strong>Message:</strong></p>
      <p style="white-space:pre-wrap">${escapeHtml(params.message)}</p>
    </div>
  `;
  const subject = requestForm
    ? `${heading} — ${params.name}`
    : `${discuss ? "Share a Project Vision" : "Learn More"} — ${params.topic} — ${params.name}`;
  return sendSiteEmail({
    to: params.recipients,
    subject,
    html,
    replyTo: params.email,
    kind: "transactional",
    rawMetadata: { helper: "sendOwnershipLearnMoreInquiry" },
  });
}

/** Build Demo created → team notification (where + who follows up). */
export async function sendDemoBuiltNotification(params: {
  recipients: readonly string[];
  code: string;
  propertyTitle: string;
  streetAddress: string;
  latitude: number;
  longitude: number;
  mapsiteHref: string;
  country: string | null;
  region: string | null;
  followUp: string | null;
  followUpHasEmail: boolean;
}): Promise<SendResult> {
  const { canonicalSiteOrigin } = await import("./site-origin");
  const site = canonicalSiteOrigin();
  const where = [params.region, params.country].filter(Boolean).join(", ") || "Unknown location";
  const mapsUrl = `https://www.google.com/maps?q=${params.latitude},${params.longitude}`;
  const link = params.mapsiteHref.startsWith("http") ? params.mapsiteHref : `${site}${params.mapsiteHref}`;
  const followUpLine = params.followUp
    ? `<p><strong>Follow-up:</strong> ${escapeHtml(params.followUp)} (${escapeHtml(params.country || "")})${
        params.followUpHasEmail ? "" : " — no email on file for this agent yet; please forward."
      }</p>`
    : `<p><strong>Follow-up:</strong> country not recognized — please assign.</p>`;
  const html = `
    <div style="font-family:system-ui,sans-serif;line-height:1.5;color:#111">
      <h2 style="margin:0 0 12px">New Build Demo — ${escapeHtml(where)}</h2>
      <p><strong>Where:</strong> ${escapeHtml(where)}</p>
      <p><strong>Address:</strong> ${escapeHtml(params.streetAddress || "—")}</p>
      <p><strong>Coordinates:</strong> <a href="${mapsUrl}">${params.latitude.toFixed(5)}, ${params.longitude.toFixed(5)}</a></p>
      <p><strong>Listing title:</strong> ${escapeHtml(params.propertyTitle || "—")}</p>
      <p><strong>Demo code:</strong> ${escapeHtml(params.code)}</p>
      ${followUpLine}
      <p><a href="${link}">Open the demo Mapsite</a></p>
    </div>
  `;
  return sendSiteEmail({
    to: params.recipients,
    subject: `Build Demo created — ${where}`,
    html,
    kind: "transactional",
    rawMetadata: { helper: "sendDemoBuiltNotification" },
  });
}

export async function sendNiceListingOutreach(params: {
  to: string;
  firstName: string;
  listingAddress: string;
  streetForSubject?: string;
  kind: "test" | "outreach";
  outreachContactId?: string | null;
}): Promise<SendResult> {
  const email = buildNiceListingEmail({
    firstName: params.firstName,
    listingAddress: params.listingAddress,
    streetForSubject: params.streetForSubject,
  });
  return sendSiteEmail({
    to: params.to,
    subject: email.subject,
    html: email.html,
    text: email.text,
    headers: email.headers,
    kind: params.kind,
    outreachContactId: params.outreachContactId ?? null,
    rawMetadata: {
      helper: "sendNiceListingOutreach",
      outreachContactId: params.outreachContactId ?? null,
    },
  });
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
