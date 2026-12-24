import { NextResponse } from "next/server";
import {
  getAdminNotification,
  updateAdminNotificationMetadata,
} from "@/lib/talispros/admin-notifications";
import { autoTebClaimTokenMatches } from "@/lib/talispros/auto-teb-claim";
import { buildAutoTebSavedPlacements } from "@/lib/talispros/auto-teb-placements";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const missing = () =>
  NextResponse.json({ ok: false, error: "Request not found." }, { status: 404 });

/** Saves the visitor's finished listing placements on the existing Auto TEB request. */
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

  const placements = buildAutoTebSavedPlacements({
    placements: body.placements,
    listings: body.listings,
  });
  if (!placements) {
    return NextResponse.json(
      { ok: false, error: "Choose a placement for each listing." },
      { status: 400 },
    );
  }

  const loaded = await getAdminNotification(requestId);
  if (!loaded.ok) {
    return NextResponse.json(
      { ok: false, error: "Could not save the placements. Please try again." },
      { status: 503 },
    );
  }
  const notification = loaded.notification;
  if (!notification || notification.type !== "auto_teb_request") return missing();
  if (!autoTebClaimTokenMatches(claimToken, notification.metadata.claimHash)) {
    return missing();
  }

  const saved = await updateAdminNotificationMetadata(requestId, {
    ...notification.metadata,
    placements,
    placementsSavedAt: new Date().toISOString(),
  });
  if (!saved.success) {
    console.error("[auto-teb-request] placements failed:", saved.error);
    return NextResponse.json(
      { ok: false, error: "Could not save the placements. Please try again." },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true, count: placements.length });
}
