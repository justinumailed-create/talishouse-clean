/**
 * Register page PIN form (Ralf, Dec 8). The chosen account level, the
 * assigned FAST Code and an optional Root Account are carried from /register
 * to the account checkout and on to the PIN registration in one browser
 * cookie. Nothing is written to the database here; the normal registration
 * (checkout) stays the only place an account is created.
 */
import {
  registerCheckoutPath,
  type RegisterCheckoutId,
} from "@/lib/talisu/register-checkout";

/** Root, Derivative, FSBO, Adpro (routes stay broker, agent, fsbo, adpro). */
export const REGISTER_ACCOUNT_LEVELS = ["broker", "agent", "fsbo", "adpro"] as const;
export type RegisterAccountLevel = (typeof REGISTER_ACCOUNT_LEVELS)[number];

/** "Assign to which Root Account" left blank: own Root, FSBO or Adpro account, one PIN. */
export const REGISTER_OWN_LEVELS = ["broker", "fsbo", "adpro"] as const;

/** A Root Account entered: Derivative under that Root Account. */
export const REGISTER_DERIVATIVE_LEVEL = "agent" as const;

/** Visitor who already has a FAST Code: no account checkout, straight to the PIN. */
export const REGISTER_EXISTING_LEVEL = "existing" as const;

export const REGISTER_PLAN_COOKIE = "tsplits_register_plan";
export const REGISTER_PLAN_MAX_AGE = 60 * 60 * 12; // 12 hours, like the agent-code entry

/** Second step after "Register the Account". */
export const REGISTER_PIN_PATH = registerCheckoutPath("pin");

export type RegisterPlan = {
  level: RegisterAccountLevel | typeof REGISTER_EXISTING_LEVEL;
  /** Lowercase, e.g. ns01. */
  fastCode: string;
  /** Lowercase Root Account FAST Code (or Mapsite address), only for a Derivative. */
  rootAccount: string | null;
};

const FAST_CODE_SHAPE = /^[a-z]{2,3}\d{2}$/;
const ROOT_ACCOUNT_SHAPE = /^[a-z0-9][a-z0-9-]{1,39}$/;

export function isRegisterAccountLevel(value: unknown): value is RegisterAccountLevel {
  return REGISTER_ACCOUNT_LEVELS.includes(value as RegisterAccountLevel);
}

/** "NS01", " tsplits.com/ns01/ " and "https://tsplits.com/NS01" all give "ns01". */
export function normalizeRootAccountInput(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^(www\.)?tsplits\.com(\/|$)/, "")
    .replace(/^\/+|\/+$/g, "");
}

export function isValidRootAccount(value: string): boolean {
  return ROOT_ACCOUNT_SHAPE.test(value);
}

/** The level the form registers: Derivative with a Root Account, otherwise the chosen own level. */
export function registerLevelFor(
  rootAccount: string,
  chosen: RegisterAccountLevel | null,
): RegisterAccountLevel | null {
  if (rootAccount) return REGISTER_DERIVATIVE_LEVEL;
  return chosen && chosen !== REGISTER_DERIVATIVE_LEVEL ? chosen : null;
}

export function serializeRegisterPlan(plan: RegisterPlan): string {
  return [plan.level, plan.fastCode.toLowerCase(), plan.rootAccount ?? ""].join(".");
}

export function parseRegisterPlan(raw: unknown): RegisterPlan | null {
  if (typeof raw !== "string" || !raw || raw.length > 120) return null;
  let value: string;
  try {
    value = decodeURIComponent(raw);
  } catch {
    return null;
  }
  const parts = value.split(".");
  if (parts.length !== 3) return null;
  const [level, fastCode, root] = parts;
  if (!FAST_CODE_SHAPE.test(fastCode)) return null;
  const rootAccount = root || null;
  if (rootAccount && !ROOT_ACCOUNT_SHAPE.test(rootAccount)) return null;
  // An existing FAST Code only goes on to the PIN and names no Root Account.
  if (level === REGISTER_EXISTING_LEVEL) return rootAccount ? null : { level, fastCode, rootAccount };
  if (!isRegisterAccountLevel(level)) return null;
  // A Derivative always names its Root Account; an own account never does.
  if ((level === REGISTER_DERIVATIVE_LEVEL) !== Boolean(rootAccount)) return null;
  return { level, fastCode, rootAccount };
}

/** document.cookie value for the plan (browser only, not httpOnly, no database write). */
export function registerPlanCookieString(plan: RegisterPlan, secure: boolean): string {
  return `${REGISTER_PLAN_COOKIE}=${encodeURIComponent(serializeRegisterPlan(plan))}; Path=/; Max-Age=${REGISTER_PLAN_MAX_AGE}; SameSite=Lax${secure ? "; Secure" : ""}`;
}

/** Browser only: stores the plan for the checkout and the PIN step. */
export function writeRegisterPlanCookie(plan: RegisterPlan): void {
  if (typeof document === "undefined") return;
  document.cookie = registerPlanCookieString(plan, window.location.protocol === "https:");
}

export function registerAccountCheckoutPath(level: RegisterAccountLevel): string {
  return registerCheckoutPath(level);
}

/** The plan a checkout page shows: on its own account level, and on the PIN step. */
export function registerPlanForCheckout(
  plan: RegisterPlan | null,
  product: RegisterCheckoutId,
): RegisterPlan | null {
  if (!plan) return null;
  return product === "pin" || product === plan.level ? plan : null;
}

/** FAST Codes are shown in capitals (NS01). */
export function displayRegisterCode(code: string): string {
  return code.trim().toUpperCase();
}
