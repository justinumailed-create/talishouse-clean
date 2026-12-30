import { NextResponse } from "next/server";
import { getAdminSessionAccount } from "@/lib/admin-auth";
import { accountCanAccessAdminPath } from "@/lib/admin-route-access";
import { listSentEmails } from "@/lib/sent-email";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const account = await getAdminSessionAccount();
  if (!account || !accountCanAccessAdminPath(account, "/admin/email")) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const query = new URL(request.url).searchParams.get("q") || "";
  const { emails, error } = await listSentEmails(query);
  if (error) {
    return NextResponse.json({ error }, { status: 500 });
  }
  return NextResponse.json({ emails });
}
