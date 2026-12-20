/** Client-safe Register checkout routes. Account SamCart URLs stay server-only. */

export const REGISTER_CHECKOUT_IDS = [
  "broker",
  "agent",
  "fsbo",
  "adpro",
  "pin",
  "teb",
  "tva",
  "ttv",
] as const;

/** Second Register row: PIN plus the TEB, TVA and TTV upgrades. */
export const REGISTER_UPGRADE_IDS = ["pin", "teb", "tva", "ttv"] as const;

export type RegisterCheckoutId = (typeof REGISTER_CHECKOUT_IDS)[number];

/**
 * PIN and TEB share one SamCart checkout (Ralf, Dec 20). The old PIN
 * product returns 404, and buyers can add TVA and TTV on this page.
 */
export const REGISTER_TEBPIN_PRODUCT = "tebpin";
export const REGISTER_TEBPIN_CHECKOUT_URL = "https://talispros.mysamcart.com/checkout/tebpin";

/** TVA and TTV keep their own SamCart products. */
export const REGISTER_TVAPIN_PRODUCT = "tvapin";
export const REGISTER_TTVPIN_PRODUCT = "ttvpin";
export const REGISTER_TVAPIN_CHECKOUT_URL = "https://talispros.mysamcart.com/checkout/tvapin";
export const REGISTER_TTVPIN_CHECKOUT_URL = "https://talispros.mysamcart.com/checkout/ttvpin";

export function isRegisterCheckoutId(value: string | null | undefined): value is RegisterCheckoutId {
  return REGISTER_CHECKOUT_IDS.includes(value as RegisterCheckoutId);
}

/** PIN and TEB open the shared tebpin checkout with no registration-code gate. */
export function isPublicPinTebCheckout(id: string | null | undefined): boolean {
  return id === "pin" || id === "teb";
}

/** First-party page that embeds the product checkout. */
export function registerCheckoutPath(id: RegisterCheckoutId): string {
  return `/register/${id}`;
}

/**
 * Where a Register choice continues. PIN and TEB go to the shared tebpin
 * checkout. Other products stay on their first-party pages.
 */
export function registerChoiceHref(id: string | null | undefined): string | null {
  if (isPublicPinTebCheckout(id)) return REGISTER_TEBPIN_CHECKOUT_URL;
  if (id === REGISTER_FAST_CODE_PRODUCT) return REGISTER_FAST_CODE_PATH;
  if (isRegisterCheckoutId(id)) return registerCheckoutPath(id);
  return null;
}

/** FAST Code entry at the bottom of /register (Arun and Ralf, Dec 7). */
export const REGISTER_FAST_CODE_PRODUCT = "fast-code";
export const REGISTER_FAST_CODE_PATH = "/register/fast-code";

/** Where the Register agent-code panel continues to for a product id. */
export function registerEntryTargetPath(id: string | null | undefined): string | null {
  return registerChoiceHref(id);
}
