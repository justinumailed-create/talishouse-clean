export const AUTO_TEB_REQUEST_PATH = "/api/auto-teb-request";
export const AUTO_TEB_REQUEST_MAX = 200;
export const AUTO_TEB_COOLING_OFF_HOURS = 24;

export type AutoTebRequestInput = {
  brokerage: string;
  requestedAt: string;
  marketCode: string;
  marketName: string;
};

export function normalizeAutoTebBrokerage(value: unknown): string {
  return String(value ?? "")
    .replace(/[\u0000-\u001f\u007f]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, AUTO_TEB_REQUEST_MAX);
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
  };
} {
  return {
    type: "auto_teb_request",
    title: "Auto TEB request",
    body: `${input.brokerage} asked for an Auto TEB for ${input.marketName} (${input.marketCode}) at ${input.requestedAt}. There is a 24-hour cooling-off period. Ask them to check back after 24 hours.`,
    metadata: {
      brokerage: input.brokerage,
      requestedAt: input.requestedAt,
      marketCode: input.marketCode,
      marketName: input.marketName,
      coolingOffHours: AUTO_TEB_COOLING_OFF_HOURS,
      source: "Auto TEB",
    },
  };
}
