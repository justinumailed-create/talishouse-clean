import { NextResponse } from "next/server";
import { handleInboundEmailWebhook } from "@/lib/inbound-email-webhook";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const payload = await request.text();
  const result = await handleInboundEmailWebhook({
    payload,
    headers: request.headers,
  });
  return NextResponse.json(result.body, { status: result.status });
}
