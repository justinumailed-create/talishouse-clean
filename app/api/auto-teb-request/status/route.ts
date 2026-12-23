import { NextResponse } from "next/server";
import { getAdminNotification } from "@/lib/talispros/admin-notifications";
import { autoTebClaimTokenMatches } from "@/lib/talispros/auto-teb-claim";
import { autoTebRequestStatus } from "@/lib/talispros/auto-teb-request";
import { LISTINGS_EBOOK_HREF } from "@/lib/talispros/marketing-ebooks";
import { autoTebBookshelfPath } from "@/lib/talispros/auto-teb-fast-code";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const missing = () =>
  NextResponse.json({ ok: false, error: "Request not found." }, { status: 404 });

/** Returns only this visitor's request status. Other requests are never listed. */
export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  const requestId = String(body.requestId ?? "").trim();
  const claimToken = String(body.claimToken ?? "").trim();
  if (!requestId || !claimToken) return missing();

  const loaded = await getAdminNotification(requestId);
  if (!loaded.ok) {
    return NextResponse.json(
      { ok: false, error: "Could not check the request. Please try again." },
      { status: 503 },
    );
  }
  const notification = loaded.notification;
  if (!notification || notification.type !== "auto_teb_request") return missing();
  if (!autoTebClaimTokenMatches(claimToken, notification.metadata.claimHash)) {
    return missing();
  }

  const status = autoTebRequestStatus(notification.metadata);
  const fastCode =
    typeof notification.metadata.fastCode === "string"
      ? notification.metadata.fastCode.trim().toLowerCase()
      : "";
  const bookshelfHref = fastCode ? autoTebBookshelfPath(fastCode) : null;
  return NextResponse.json({
    ok: true,
    status,
    ebookHref:
      status === "approved" ? bookshelfHref || LISTINGS_EBOOK_HREF : bookshelfHref,
    bookshelfHref,
    fastCode: fastCode || null,
  });
}
