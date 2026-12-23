"use server";

import { getSupabaseAdmin, isSupabaseAdminConfigured } from "@/lib/supabaseAdmin";
import {
  fastCodeAvailability,
  registerFastCodePrefix,
  type RegisterFastCodeName,
} from "@/lib/talisu/register-fast-code";
import { isValidRootAccount, normalizeRootAccountInput } from "@/lib/talisu/register-plan";
import { findFastCodesByPrefix } from "@/repositories/fast-code.repository";

export type RegisterPinCheckError =
  | "name"
  | "rootAccount"
  | "rootNotFound"
  | "noneLeft"
  | "unavailable"
  | "failed";

export type ExistingFastCodeError = "fastCode" | "fastCodeNotFound" | "unavailable" | "failed";

export type ExistingFastCodeResult =
  | { ok: true; fastCode: string }
  | { ok: false; error: ExistingFastCodeError };

export type RegisterPinCheckResult =
  | {
      ok: true;
      /** The name's first FAST Code (initials + 01). */
      requested: string;
      /** The next free FAST Code, assigned to this registration. */
      fastCode: string;
      available: boolean;
      rootAccount: string | null;
    }
  | { ok: false; error: RegisterPinCheckError };

/** Is there a Mapsite with this FAST Code (or address)? Read-only. */
async function rootAccountExists(code: string): Promise<boolean> {
  const { data, error } = await getSupabaseAdmin()
    .from("mapsites")
    .select("id")
    .or(`fast_code.eq.${code},slug.eq.${code}`)
    .limit(1);
  if (error) throw new Error(error.message);
  return (data ?? []).length > 0;
}

/**
 * Register PIN form (Ralf, Dec 8): checks the initials against existing FAST
 * Codes and returns the next free one, and checks that an entered Root
 * Account exists. Read-only: nothing is reserved or written. The FAST Code is
 * only issued when the normal registration completes.
 */
export async function checkRegisterPinAction(
  input: RegisterFastCodeName & { rootAccount?: string | null },
): Promise<RegisterPinCheckResult> {
  const name: RegisterFastCodeName = {
    firstName: String(input?.firstName ?? "").trim(),
    middleName: String(input?.middleName ?? "").trim() || null,
    lastName: String(input?.lastName ?? "").trim(),
  };
  if (!name.firstName || !name.lastName) return { ok: false, error: "name" };
  let prefix: string;
  try {
    prefix = registerFastCodePrefix(name);
  } catch {
    return { ok: false, error: "name" };
  }
  const rootAccount = normalizeRootAccountInput(input?.rootAccount ?? "");
  if (rootAccount && !isValidRootAccount(rootAccount)) return { ok: false, error: "rootAccount" };
  if (!isSupabaseAdminConfigured()) return { ok: false, error: "unavailable" };

  try {
    if (rootAccount && !(await rootAccountExists(rootAccount))) {
      return { ok: false, error: "rootNotFound" };
    }
    const result = fastCodeAvailability(prefix, await findFastCodesByPrefix(prefix), 1);
    const fastCode = result.options[0];
    if (!fastCode) return { ok: false, error: "noneLeft" };
    return {
      ok: true,
      requested: result.requested,
      fastCode,
      available: result.available,
      rootAccount: rootAccount || null,
    };
  } catch (error) {
    console.error("[register/pin-form] Check failed:", error);
    return { ok: false, error: "failed" };
  }
}

/**
 * Visitor who already has a FAST Code (Ralf, Dec 11): the code is only looked
 * up. Nothing is generated, reserved or written; the PIN registration goes on
 * to that account.
 */
export async function checkExistingFastCodeAction(input: {
  fastCode?: string | null;
}): Promise<ExistingFastCodeResult> {
  const fastCode = normalizeRootAccountInput(input?.fastCode ?? "");
  if (!/^[a-z]{2,3}\d{2}$/.test(fastCode)) return { ok: false, error: "fastCode" };
  if (!isSupabaseAdminConfigured()) return { ok: false, error: "unavailable" };
  try {
    if (await rootAccountExists(fastCode)) return { ok: true, fastCode };
    const { lookupReservedAutoTebFastCode } = await import(
      "@/lib/talispros/auto-teb-fast-code-server"
    );
    const reserved = await lookupReservedAutoTebFastCode(fastCode);
    if (!reserved) return { ok: false, error: "fastCodeNotFound" };
    return { ok: true, fastCode: reserved.code };
  } catch (error) {
    console.error("[register/pin-form] Existing FAST Code check failed:", error);
    return { ok: false, error: "failed" };
  }
}
