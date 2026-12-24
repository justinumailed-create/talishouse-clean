export const AUTO_TEB_REQUEST_PATH = "/api/auto-teb-request";
export const AUTO_TEB_REQUEST_STATUS_PATH = "/api/auto-teb-request/status";
export const AUTO_TEB_REQUEST_PLACEMENTS_PATH = "/api/auto-teb-request/placements";
export const AUTO_TEB_REQUEST_STORAGE_KEY = "talis-auto-teb-request";
export const AUTO_TEB_REQUEST_MAX = 200;
export const AUTO_TEB_COOLING_OFF_HOURS = 24;

export type AutoTebRequestStatus = "pending" | "approved";

export type AutoTebRequestInput = {
  brokerage: string;
  requestedAt: string;
  marketCode: string;
  marketName: string;
  claimHash: string;
  fastCode: string;
};

export type AutoTebStoredRequest = {
  requestId: string;
  claimToken: string;
  brokerage: string;
  marketCode: string;
  requestedAt: string;
};

export function normalizeAutoTebBrokerage(value: unknown): string {
  return String(value ?? "")
    .replace(/[\u0000-\u001f\u007f]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, AUTO_TEB_REQUEST_MAX);
}

export function autoTebRequestStatus(
  metadata: Record<string, unknown> | null | undefined,
): AutoTebRequestStatus {
  return metadata?.status === "approved" ? "approved" : "pending";
}

export function readAutoTebStoredRequest(raw: string | null): AutoTebStoredRequest | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<AutoTebStoredRequest>;
    const requestId = String(value.requestId ?? "").trim();
    const claimToken = String(value.claimToken ?? "").trim();
    const brokerage = normalizeAutoTebBrokerage(value.brokerage);
    const marketCode = String(value.marketCode ?? "").trim().toUpperCase();
    const requestedAt = String(value.requestedAt ?? "").trim();
    if (!requestId || !claimToken || !brokerage || !marketCode || !requestedAt) return null;
    return { requestId, claimToken, brokerage, marketCode, requestedAt };
  } catch {
    return null;
  }
}

/** Admin notification shown to the Global Admin on /admin/notifications. */
export function autoTebRequestNotification(input: AutoTebRequestInput): {
  type: "auto_teb_request";
  title: string;
  body: string;
  metadata: {
    brokerage: string;
    requestedAt: string;
    marketCode: string;
    marketName: string;
    coolingOffHours: number;
    source: "Auto TEB";
    status: "pending";
    claimHash: string;
    fastCode: string;
  };
} {
  return {
    type: "auto_teb_request",
    title: "Auto TEB request",
    body: `${input.brokerage} asked for an Auto TEB for ${input.marketName} (${input.marketCode}) at ${input.requestedAt}. FAST Code: ${input.fastCode.toUpperCase()}. There is a 24-hour cooling-off period. The visitor can view the Sample Brokerage Listings eBook. Listing placements are saved on this request when the steps finish.`,
    metadata: {
      brokerage: input.brokerage,
      requestedAt: input.requestedAt,
      marketCode: input.marketCode,
      marketName: input.marketName,
      coolingOffHours: AUTO_TEB_COOLING_OFF_HOURS,
      source: "Auto TEB",
      status: "pending",
      claimHash: input.claimHash,
      fastCode: input.fastCode,
    },
  };
}
