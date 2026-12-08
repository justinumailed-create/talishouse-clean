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
