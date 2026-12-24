import { NextResponse } from "next/server";
import { getMapSiteOwnerSession } from "@/lib/mapsite-edit-auth";
import { createAdminNotification } from "@/lib/talispros/admin-notifications";
import {
  createAutoTebClaimToken,
  hashAutoTebClaimToken,
} from "@/lib/talispros/auto-teb-claim";
import { resolveAutoTebRequestFastCode } from "@/lib/talispros/auto-teb-fast-code-server";
import {
  autoTebRequestNotification,
  normalizeAutoTebBrokerage,
} from "@/lib/talispros/auto-teb-request";
import { autoTebMarketByCode } from "@/lib/talispros/auto-teb-markets";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  const brokerage = normalizeAutoTebBrokerage(body.brokerage);
  if (!brokerage) {
    return NextResponse.json(
      { ok: false, error: "Enter a brokerage name or website." },
      { status: 400 },
    );
  }

  const market = autoTebMarketByCode(String(body.marketCode ?? ""));
  if (!market) {
    return NextResponse.json(
      { ok: false, error: "Choose a preferred market." },
      { status: 400 },
    );
  }

  const requestedCode = String(body.fastCode ?? "")
    .trim()
    .toLowerCase();
  if (!requestedCode) {
    return NextResponse.json(
      { ok: false, error: "Assign your FAST Code before requesting an Auto TEB." },
      { status: 400 },
    );
  }

  const fastCode = await resolveAutoTebRequestFastCode(requestedCode);
  if (!fastCode) {
    return NextResponse.json(
      { ok: false, error: "We could not find that FAST Code. Check it and try again." },
      { status: 400 },
    );
  }

  const ownerSession = await getMapSiteOwnerSession();
  if (ownerSession !== fastCode) {
    return NextResponse.json(
      { ok: false, error: "Assign your FAST Code before requesting an Auto TEB." },
      { status: 403 },
    );
  }

  const requestedAt = new Date().toISOString();
  const claimToken = createAutoTebClaimToken();
  const notification = autoTebRequestNotification({
    brokerage,
    requestedAt,
    marketCode: market.code,
    marketName: market.name,
    claimHash: hashAutoTebClaimToken(claimToken),
    fastCode,
  });
  const saved = await createAdminNotification(notification);
  if (!saved.success) {
    console.error("[auto-teb-request] notification failed:", saved.error);
    return NextResponse.json(
      { ok: false, error: "Could not save the request. Please try again." },
      { status: 500 },
    );
  }

  return NextResponse.json({
    ok: true,
    requestedAt,
    requestId: saved.id,
    claimToken,
    fastCode,
  });
}
