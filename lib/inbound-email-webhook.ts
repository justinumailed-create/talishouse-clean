import { Resend } from "resend";
import {
  createResendReceivingClient,
  createSupabaseInboundEmailStore,
  ingestReceivedEmail,
  type InboundEmailStore,
  type ResendReceivingClient,
} from "@/lib/inbound-email";
import { isSupabaseAdminConfigured } from "@/lib/supabaseAdmin";

export type WebhookHeaderBag = {
  get(name: string): string | null;
};

export type InboundWebhookResult = {
  status: number;
  body: Record<string, unknown>;
};

function readWebhookHeaders(headers: WebhookHeaderBag): { id: string; timestamp: string; signature: string } | null {
  const id = headers.get("svix-id") || headers.get("webhook-id");
  const timestamp = headers.get("svix-timestamp") || headers.get("webhook-timestamp");
  const signature = headers.get("svix-signature") || headers.get("webhook-signature");
  if (!id || !timestamp || !signature) return null;
  return { id, timestamp, signature };
}

export function verifyResendWebhookPayload(params: {
  payload: string;
  headers: WebhookHeaderBag;
  secret: string;
}): unknown {
  const signed = readWebhookHeaders(params.headers);
  if (!signed) {
    throw new Error("Missing webhook signature headers");
  }
  const resend = new Resend(process.env.RESEND_API_KEY || "re_webhook_verify");
  return resend.webhooks.verify({
    payload: params.payload,
    headers: signed,
    webhookSecret: params.secret,
  });
}

function asEvent(value: unknown): { type?: string; data?: Record<string, unknown> } {
  if (value && typeof value === "object") return value as { type?: string; data?: Record<string, unknown> };
  return {};
}

export async function handleInboundEmailWebhook(params: {
  payload: string;
  headers: WebhookHeaderBag;
  secret?: string | null;
  store?: InboundEmailStore;
  client?: ResendReceivingClient;
  forwardTo?: string | null;
}): Promise<InboundWebhookResult> {
  const secret = (params.secret ?? process.env.RESEND_WEBHOOK_SECRET ?? "").trim();
  if (!secret) {
    return { status: 503, body: { error: "Webhook secret is not configured." } };
  }

  let verified: unknown;
  try {
    verified = verifyResendWebhookPayload({
      payload: params.payload,
      headers: params.headers,
      secret,
    });
  } catch {
    return { status: 400, body: { error: "Invalid webhook signature." } };
  }

  const event = asEvent(verified);
  if (event.type !== "email.received") {
    return { status: 200, body: { received: true, ignored: true } };
  }

  const emailId = typeof event.data?.email_id === "string" ? event.data.email_id.trim() : "";
  if (!emailId) {
    return { status: 400, body: { error: "Missing email id." } };
  }

  if (!params.store && !isSupabaseAdminConfigured()) {
    return { status: 503, body: { error: "Inbox storage is not configured." } };
  }

  try {
    const result = await ingestReceivedEmail({
      emailId,
      webhookMeta: {
        type: event.type,
        ...(event.data || {}),
      },
      store: params.store ?? createSupabaseInboundEmailStore(),
      client: params.client ?? createResendReceivingClient(),
      forwardTo: params.forwardTo,
    });
    return {
      status: 200,
      body: {
        received: true,
        stored: result.stored,
        duplicate: result.duplicate,
        ignored: result.ignored,
        forwarded: result.forwarded,
      },
    };
  } catch (error) {
    console.error("[inbound-email] webhook ingest failed", error);
    return { status: 500, body: { error: "Could not store the inbound email." } };
  }
}
