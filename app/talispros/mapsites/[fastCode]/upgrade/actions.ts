"use server";

import { isMapSiteAdmin, isOwnMapSite } from "@/lib/mapsite-edit-auth";
import {
  upgradeCheckoutHref,
  validateDerivativeUpgradeInput,
  type DerivativeUpgradeErrorKey,
  type DerivativeUpgradeInput,
} from "@/lib/talispros/derivative-upgrade";
import {
  loadDerivativeUpgradeView,
  reserveDerivativeUpgrade,
  type DerivativeUpgradeView,
} from "@/lib/talispros/derivative-upgrade-server";

export type StartDerivativeUpgradeResult =
  | { ok: true; newFastCode: string; checkoutHref: string }
  | {
      ok: false;
      error: DerivativeUpgradeErrorKey | "notAllowed" | "notDerivative" | "generic";
    };

/** Owner session for this FAST Code, or a Mapsite admin acting for the owner. */
export async function canUpgradeMapSite(fastCode: string): Promise<boolean> {
  if (!fastCode.trim()) return false;
  if (await isOwnMapSite(fastCode)) return true;
  return isMapSiteAdmin();
}

export async function loadDerivativeUpgradeForOwner(
  fastCode: string,
): Promise<DerivativeUpgradeView | null> {
  if (!(await canUpgradeMapSite(fastCode))) return null;
  return loadDerivativeUpgradeView(fastCode);
}

export async function startDerivativeRootUpgrade(
  fastCode: string,
  input: DerivativeUpgradeInput,
): Promise<StartDerivativeUpgradeResult> {
  if (!(await canUpgradeMapSite(fastCode))) return { ok: false, error: "notAllowed" };
  const checked = validateDerivativeUpgradeInput(input);
  if (!checked.ok) return { ok: false, error: checked.error };
  try {
    const result = await reserveDerivativeUpgrade({ fastCode, choice: checked.value });
    if (!result.ok) return { ok: false, error: result.error };
    return {
      ok: true,
      newFastCode: result.newFastCode,
      checkoutHref: upgradeCheckoutHref(checked.value.accountType),
    };
  } catch (error) {
    console.error("[derivative-upgrade] start failed:", error);
    return { ok: false, error: "generic" };
  }
}
