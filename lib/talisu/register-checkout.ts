/** Client-safe Register checkout routes. SamCart URLs stay server-only. */

export const REGISTER_CHECKOUT_IDS = [
  "broker",
  "agent",
  "fsbo",
  "adpro",
  "pin",
  "teb",
  "tva",
  "ttv",
  "root",
] as const;

/** Second Register row: PIN plus the TEB, TVA and TTV upgrades. */
export const REGISTER_UPGRADE_IDS = ["pin", "teb", "tva", "ttv"] as const;

export type RegisterCheckoutId = (typeof REGISTER_CHECKOUT_IDS)[number];

/**
 * PIN uses its own SamCart checkout (Ralf, Dec 21). TEB keeps `tebpin`.
 * Buyers can still add TVA and TTV on those pages.
 */
export const REGISTER_PINPIN_PRODUCT = "pinpin";
export const REGISTER_TEBPIN_PRODUCT = "tebpin";

/** TVA and TTV keep their own SamCart products. */
export const REGISTER_TVAPIN_PRODUCT = "tvapin";
export const REGISTER_TTVPIN_PRODUCT = "ttvpin";

/** Root Account uses the CheckoutOS `accounts` product on /register/root. */
export const REGISTER_ROOT_PRODUCT = "accounts";

export function isRegisterCheckoutId(value: string | null | undefined): value is RegisterCheckoutId {
  return REGISTER_CHECKOUT_IDS.includes(value as RegisterCheckoutId);
}

/** First-party page that embeds the product checkout after the agent-code gate. */
export function registerCheckoutPath(id: RegisterCheckoutId): string {
  return `/register/${id}`;
}

/** FAST Code entry at the bottom of /register (Arun and Ralf, Dec 7). */
export const REGISTER_FAST_CODE_PRODUCT = "fast-code";
export const REGISTER_FAST_CODE_PATH = "/register/fast-code";

/** Where the Register agent-code panel continues to for a product id. */
export function registerEntryTargetPath(id: string | null | undefined): string | null {
  if (id === REGISTER_FAST_CODE_PRODUCT) return REGISTER_FAST_CODE_PATH;
  if (isRegisterCheckoutId(id)) return registerCheckoutPath(id);
  return null;
}
