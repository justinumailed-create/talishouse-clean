"use server";

import { requireAdminScope } from "@/lib/admin-auth";
import {
  buildReplyHeaders,
  createResendReceivingClient,
  createSupabaseInboundEmailStore,
  replySubject,
  type InboundEmailRecord,
} from "@/lib/inbound-email";
import { INBOUND_FROM } from "@/lib/inbound-email-address";
import { logSentEmail } from "@/lib/sent-email";
import { isSupabaseAdminConfigured } from "@/lib/supabaseAdmin";

async function storeOrThrow() {
  await requireAdminScope("dashboard");
  if (!isSupabaseAdminConfigured()) {
    throw new Error("Inbox storage is not configured.");
  }
  return createSupabaseInboundEmailStore();
}

export async function markInboundEmailReadAction(
  id: string,
  read: boolean,
): Promise<{ ok: true; email: InboundEmailRecord } | { ok: false; error: string }> {
  try {
    const store = await storeOrThrow();
    const email = await store.setReadAt(id, read ? new Date().toISOString() : null);
    if (!email) return { ok: false, error: "Message not found." };
    return { ok: true, email };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Could not update the message." };
  }
}

export async function replyToInboundEmailAction(
  id: string,
  body: string,
): Promise<{ ok: true; email: InboundEmailRecord } | { ok: false; error: string }> {
  try {
    const store = await storeOrThrow();
    const text = body.trim();
    if (!text) return { ok: false, error: "Write a reply first." };
    const email = await store.getById(id);
    if (!email) return { ok: false, error: "Message not found." };

    const client = createResendReceivingClient();
    const subject = replySubject(email.subject);
    const html = `<p>${text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\n/g, "<br>")}</p>`;
    const headers = buildReplyHeaders(email);
    const sent = await client.sendEmail({
      from: INBOUND_FROM,
      to: [email.fromEmail],
      subject,
      text,
      html,
      headers,
    });

    await logSentEmail({
      resendEmailId: sent.id,
      fromEmail: INBOUND_FROM,
      toEmails: [email.fromEmail],
      subject,
      textBody: text,
      htmlBody: html,
      kind: "reply",
      inReplyToInboundId: email.id,
      rawMetadata: { headers },
    });

    const updated = await store.setRepliedAt(id, new Date().toISOString());
    if (!updated) return { ok: false, error: "Reply sent, but the message could not be updated." };
    return { ok: true, email: updated };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "The reply could not be sent." };
  }
}
