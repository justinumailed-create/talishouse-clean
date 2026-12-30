import { NextResponse } from "next/server";
import { getAdminSessionAccount } from "@/lib/admin-auth";
import { accountCanAccessAdminPath } from "@/lib/admin-route-access";
import { listInboundEmails } from "@/lib/inbound-email";
import { handleInboundEmailWebhook } from "@/lib/inbound-email-webhook";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const account = await getAdminSessionAccount();
  if (!account || !accountCanAccessAdminPath(account, "/admin/email")) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const query = new URL(request.url).searchParams.get("q") || "";
  const { emails, error } = await listInboundEmails(query);
  if (error) {
    return NextResponse.json({ error }, { status: 500 });
  }
  return NextResponse.json({ emails });
}

export async function POST(request: Request) {
  const payload = await request.text();
  const result = await handleInboundEmailWebhook({
    payload,
    headers: request.headers,
  });
  return NextResponse.json(result.body, { status: result.status });
}
