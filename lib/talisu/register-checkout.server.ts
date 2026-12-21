import "server-only";
import {
  isRegisterCheckoutId,
  REGISTER_PINPIN_PRODUCT,
  REGISTER_ROOT_PRODUCT,
  REGISTER_TEBPIN_PRODUCT,
  REGISTER_TTVPIN_PRODUCT,
  REGISTER_TVAPIN_PRODUCT,
  type RegisterCheckoutId,
} from "@/lib/talisu/register-checkout";

/** SamCart marketplace subdomain for the official sc-checkout embed. */
export const SAMCART_CHECKOUT_SUBDOMAIN = "talispros";

/**
 * SamCart product slugs. PIN uses `pinpin` (Ralf, Dec 21). TEB keeps
 * `tebpin`. TVA and TTV keep `tvapin` and `ttvpin`. Root Account uses
 * `accounts` on CheckoutOS. Resolved only after the agent-code gate, so the
 * embed is not in the HTML before verification. A raw checkout link on
 * SamCart stays public for anyone who already has it.
 */
const REGISTER_CHECKOUT_PRODUCTS: Record<RegisterCheckoutId, string> = {
  broker: "broker",
  agent: "agent",
  fsbo: "fsbo",
  adpro: "adpro",
  pin: REGISTER_PINPIN_PRODUCT,
  teb: REGISTER_TEBPIN_PRODUCT,
  tva: REGISTER_TVAPIN_PRODUCT,
  ttv: REGISTER_TTVPIN_PRODUCT,
  root: REGISTER_ROOT_PRODUCT,
};

export function registerCheckoutProduct(id: string | null | undefined): string | null {
  if (!isRegisterCheckoutId(id)) return null;
  return REGISTER_CHECKOUT_PRODUCTS[id];
}

/** Public SamCart URL for a Register product, or null when the id is unknown. */
export function registerCheckoutUrl(id: string | null | undefined): string | null {
  const product = registerCheckoutProduct(id);
  return product ? `https://${SAMCART_CHECKOUT_SUBDOMAIN}.mysamcart.com/checkout/${product}` : null;
}
