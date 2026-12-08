import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseAdmin, isSupabaseAdminConfigured } from "@/lib/supabaseAdmin";
import { generateFastCode } from "@/services/fast-code.service";
import {
  loadRootOfDerivative,
  resolveMapSitePlanRole,
} from "@/lib/talispros/mapsite-root-partners-service";
import {
  canOfferDerivativeUpgrade,
  derivativeUpgradeCompletionSteps,
  isDerivativeUpgradeMode,
  type DerivativeUpgradeChoice,
} from "@/lib/talispros/derivative-upgrade";

/** What the upgrade page and Dashboard tab show. No secrets: the owner already sees all of it. */
export type DerivativeUpgradeView = {
  fastCode: string;
  mapsiteId: string | null;
  rootFastCode: string | null;
  homeMarket: string | null;
  /** Next free FAST Code for the owner's initials, computed read only. */
  previewFastCode: string | null;
  isDerivative: boolean;
};

type MapSiteOwnerRow = {
  id: string;
  fast_code: string;
  account_type: string | null;
  owner_first_name: string | null;
  owner_last_name: string | null;
  email: string | null;
  property_address: string | null;
};

const UPGRADES = "derivative_root_upgrades";

function db(): SupabaseClient {
  return getSupabaseAdmin() as unknown as SupabaseClient;
}

function norm(code: string | null | undefined): string {
  return (code || "").trim().toLowerCase();
}

async function readOwnerMapSite(fastCode: string): Promise<MapSiteOwnerRow | null> {
  const { data } = await db()
    .from("mapsites")
    .select("id, fast_code, account_type, owner_first_name, owner_last_name, email, property_address")
    .ilike("fast_code", norm(fastCode))
    .limit(1)
    .maybeSingle();
  return (data as MapSiteOwnerRow | null) ?? null;
}

async function nextFastCodeFor(row: MapSiteOwnerRow | null): Promise<string | null> {
  const firstName = row?.owner_first_name?.trim() || "";
  const lastName = row?.owner_last_name?.trim() || "";
  if (!firstName || !lastName) return null;
  try {
    return await generateFastCode({ firstName, lastName });
  } catch {
    return null;
  }
}

/** Read only: loads the Mapsite, its Root Account and a preview of the next FAST Code. */
export async function loadDerivativeUpgradeView(fastCode: string): Promise<DerivativeUpgradeView> {
  const code = norm(fastCode);
  const empty: DerivativeUpgradeView = {
    fastCode: code,
    mapsiteId: null,
    rootFastCode: null,
    homeMarket: null,
    previewFastCode: null,
    isDerivative: false,
  };
  if (!code || !isSupabaseAdminConfigured()) return empty;
  const row = await readOwnerMapSite(code).catch(() => null);
  if (!row) return empty;
  const [rootFastCode, role, previewFastCode] = await Promise.all([
    loadRootOfDerivative(code).catch(() => null),
    resolveMapSitePlanRole({ fastCode: code, mapsiteId: row.id, accountType: row.account_type }),
    nextFastCodeFor(row),
  ]);
  return {
    fastCode: code,
    mapsiteId: row.id,
    rootFastCode,
    homeMarket: row.property_address?.trim() || null,
    previewFastCode,
    isDerivative: canOfferDerivativeUpgrade({ role, rootFastCode }),
  };
}

export type ReserveDerivativeUpgradeResult =
  | { ok: true; upgradeId: string; newFastCode: string }
  | { ok: false; error: "notDerivative" | "generic" };

/**
 * Reserves the second (or replacement) FAST Code and records the request.
 * Writes: one fast_codes row and one derivative_root_upgrades row
 * (migration 133). The Derivative itself is not changed until payment.
 */
export async function reserveDerivativeUpgrade(input: {
  fastCode: string;
  choice: DerivativeUpgradeChoice;
}): Promise<ReserveDerivativeUpgradeResult> {
  const code = norm(input.fastCode);
  const row = await readOwnerMapSite(code);
  if (!row) return { ok: false, error: "notDerivative" };
  const rootFastCode = await loadRootOfDerivative(code);
  const role = await resolveMapSitePlanRole({ fastCode: code, mapsiteId: row.id, accountType: row.account_type });
  if (!canOfferDerivativeUpgrade({ role, rootFastCode })) return { ok: false, error: "notDerivative" };

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const newFastCode = await nextFastCodeFor(row);
    if (!newFastCode) return { ok: false, error: "generic" };
    const { error: reserveError } = await db().from("fast_codes").insert({
      code: newFastCode,
      type: "mapsite",
      account_type: input.choice.accountType,
    });
    if (reserveError) {
      // Someone took this code a moment ago: compute the next one and retry.
      if (/duplicate|unique/i.test(reserveError.message)) continue;
      console.error("[derivative-upgrade] FAST Code reserve failed:", reserveError.message);
      return { ok: false, error: "generic" };
    }
    const { data, error } = await db()
      .from(UPGRADES)
      .insert({
        derivative_fast_code: code,
        derivative_mapsite_id: row.id,
        root_fast_code: rootFastCode,
        mode: input.choice.mode,
        new_account_type: input.choice.accountType,
        new_fast_code: newFastCode,
        new_market: input.choice.market,
        new_country: input.choice.country,
        email: row.email?.trim().toLowerCase() || null,
      })
      .select("id")
      .single();
    if (error || !data) {
      console.error("[derivative-upgrade] request insert failed:", error?.message);
      // Release the code we reserved above so it is not lost.
      await db().from("fast_codes").delete().eq("code", newFastCode).is("mapsite_id", null);
      return { ok: false, error: "generic" };
    }
    return { ok: true, upgradeId: (data as { id: string }).id, newFastCode };
  }
  return { ok: false, error: "generic" };
}

/**
 * Runs after the new account is paid. keep: only marks the request done.
 * give-up: removes the Derivative from its Root Account and archives the
 * Derivative Mapsite, so only the new FAST Code stays active.
 */
export async function completeDerivativeRootUpgrade(upgradeId: string): Promise<{ ok: boolean; error?: string }> {
  const { data, error } = await db()
    .from(UPGRADES)
    .select("id, derivative_fast_code, root_fast_code, mode, status")
    .eq("id", upgradeId)
    .maybeSingle();
  if (error || !data) return { ok: false, error: error?.message || "Upgrade not found." };
  const row = data as { derivative_fast_code: string; root_fast_code: string | null; mode: string; status: string };
  if (row.status === "completed") return { ok: true };
  if (!isDerivativeUpgradeMode(row.mode)) return { ok: false, error: "Unknown upgrade mode." };

  for (const step of derivativeUpgradeCompletionSteps({
    mode: row.mode,
    derivativeFastCode: row.derivative_fast_code,
    rootFastCode: row.root_fast_code,
  })) {
    if (step.kind === "release-from-root") {
      const { error: linkError } = await db()
        .from("mapsite_partner_links")
        .delete()
        .eq("root_fast_code", step.rootFastCode)
        .eq("derivative_fast_code", step.derivativeFastCode);
      if (linkError) return { ok: false, error: linkError.message };
    } else if (step.kind === "retire-fast-code") {
      const { error: retireError } = await db()
        .from("mapsites")
        .update({ status: "archived" })
        .ilike("fast_code", step.fastCode);
      if (retireError) return { ok: false, error: retireError.message };
    } else {
      const { error: doneError } = await db()
        .from(UPGRADES)
        .update({ status: "completed", completed_at: new Date().toISOString() })
        .eq("id", upgradeId);
      if (doneError) return { ok: false, error: doneError.message };
    }
  }
  return { ok: true };
}
