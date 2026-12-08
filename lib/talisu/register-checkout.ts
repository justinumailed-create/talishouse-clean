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
] as const;

/** Second Register row: PIN plus the TEB, TVA and TTV upgrades. */
export const REGISTER_UPGRADE_IDS = ["pin", "teb", "tva", "ttv"] as const;

export type RegisterCheckoutId = (typeof REGISTER_CHECKOUT_IDS)[number];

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
