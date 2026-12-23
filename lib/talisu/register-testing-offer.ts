/**
 * Temporary free registration on /register/root (Arun).
 *
 * The offer stays open until REGISTER_TESTING_OFFER_ENDS_AT. That end is
 * fixed, so a later production or preview build does not start a new window.
 *
 * REGISTER_TESTING_OFFER_ENDS_AT is 31 December 2026, 23:59:59 India
 * Standard Time. After that instant the offer is closed and the SamCart
 * checkout is the only path on /register/root.
 */

export const REGISTER_TESTING_OFFER_DURATION_MS = 4 * 60 * 60 * 1000;

/**
 * ISO-8601 end time. Pinned so the window does not follow TSPLITS_BUILD_AT.
 * 2026-12-31T23:59:59+05:30 is 31 December 2026, 23:59:59 IST.
 */
export const REGISTER_TESTING_OFFER_ENDS_AT = "2026-12-31T23:59:59+05:30";

export const REGISTER_TESTING_OFFER_PROVIDER = "testing-offer";

export const REGISTER_TESTING_OFFER_ACCOUNTS = [
  "root",
  "derivative",
  "fsbo",
  "adpro",
] as const;

export type RegisterTestingOfferAccount =
  (typeof REGISTER_TESTING_OFFER_ACCOUNTS)[number];

export const REGISTER_TESTING_OFFER_FREE_PATH = "/register/root/free";

export type RegisterTestingOfferWindow = {
  active: boolean;
  startsAt: number;
  endsAt: number;
  source: "override" | "production" | "review";
};

export function isRegisterTestingOfferAccount(
  value: string | null | undefined,
): value is RegisterTestingOfferAccount {
  return REGISTER_TESTING_OFFER_ACCOUNTS.includes(
    value as RegisterTestingOfferAccount,
  );
}

export function registerTestingOfferFreePath(
  account: RegisterTestingOfferAccount,
): string {
  return `${REGISTER_TESTING_OFFER_FREE_PATH}?account=${account}`;
}

export function registerTestingOfferOrderKey(id: string): string {
  const trimmed = id.trim();
  if (!trimmed) return "";
  return trimmed.toLowerCase().startsWith("testing-offer:")
    ? trimmed
    : `testing-offer:${trimmed}`;
}

export function mapsiteAccountTypeForOffer(
  account: RegisterTestingOfferAccount,
): string {
  return account;
}

export function planTypeForOfferAccount(
  account: RegisterTestingOfferAccount,
): string {
  if (account === "derivative") return "DERIVATIVE_ACCOUNT";
  if (account === "adpro") return "ADPRO_SINGLE";
  return "ROOT_ACCOUNT";
}

export function userRoleForOfferAccount(
  account: RegisterTestingOfferAccount,
): string {
  return account === "root" || account === "fsbo" ? "root" : "user";
}

function parseEndsAt(raw: string | null | undefined): number | null {
  const value = raw?.trim() ?? "";
  if (!value) return null;
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : null;
}

function buildAtMs(now: number): number {
  const raw = process.env.TSPLITS_BUILD_AT?.trim() ?? "";
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : now;
}

function deployEnv(): string {
  return (
    process.env.TSPLITS_DEPLOY_ENV?.trim() ||
    process.env.VERCEL_ENV?.trim() ||
    ""
  );
}

function overrideEndsAt(): number | null {
  return (
    parseEndsAt(process.env.REGISTER_TESTING_OFFER_ENDS_AT) ??
    parseEndsAt(REGISTER_TESTING_OFFER_ENDS_AT)
  );
}

/** Current offer window. Safe to call on the server for UI and writes. */
export function registerTestingOfferWindow(
  now: number = Date.now(),
): RegisterTestingOfferWindow {
  const override = overrideEndsAt();
  if (override != null) {
    return {
      active: now < override,
      startsAt: override - REGISTER_TESTING_OFFER_DURATION_MS,
      endsAt: override,
      source: "override",
    };
  }

  const startsAt = buildAtMs(now);
  const endsAt = startsAt + REGISTER_TESTING_OFFER_DURATION_MS;
  const production = deployEnv() === "production";
  return {
    active: now < endsAt,
    startsAt,
    endsAt,
    source: production ? "production" : "review",
  };
}

export function isRegisterTestingOfferActive(now: number = Date.now()): boolean {
  return registerTestingOfferWindow(now).active;
}
