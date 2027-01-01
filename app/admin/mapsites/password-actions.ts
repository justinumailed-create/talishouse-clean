"use server";

import { getAdminSessionAccount } from "@/lib/admin-auth";
import { isGlobalAdmin } from "@/lib/admin-constants";
import { getLocale } from "@/lib/i18n/server";
import { isFastCodeAuthSampleMode } from "@/lib/fast-code-account-auth/sample-mode";
import {
  adminSetTemporaryPassword,
  sendSetPasswordLink,
} from "@/lib/fast-code-account-auth/service";
import { lookupFastCodeAccount } from "@/lib/fast-code-account-auth/lookup";
import { getSupabaseAdmin, isSupabaseAdminConfigured } from "@/lib/supabaseAdmin";
import { normalizeAccountFastCode } from "@/lib/fast-code-account-auth/crypto";

async function requireGlobalAdminActor(sampleMode: boolean): Promise<string> {
  if (sampleMode && isFastCodeAuthSampleMode()) return "Arun Rachuri";
  const account = await getAdminSessionAccount();
  if (!isGlobalAdmin(account) || !account) {
    throw new Error("Unauthorized");
  }
  return account.name;
}

async function writeChangelog(input: {
  fastCode: string;
  action: string;
  actor: string;
  details: Record<string, unknown>;
}) {
  if (!isSupabaseAdminConfigured()) return;
  const account = await lookupFastCodeAccount(input.fastCode);
  const supabase = getSupabaseAdmin();
  const { data } = await supabase
    .from("mapsites")
    .select("id")
    .ilike("fast_code", input.fastCode)
    .maybeSingle();
  const recordId = data?.id;
  if (!recordId) return;
  await supabase.from("activity_logs").insert({
    table_name: "mapsites",
    record_id: recordId,
    action: input.action,
    performed_by: input.actor,
    details: {
      ...input.details,
      fast_code: input.fastCode,
      account_name: account?.displayName ?? null,
    },
  });
}

export async function adminSendPasswordLinkAction(
  fastCode: string,
  sampleMode = false,
): Promise<{ ok: boolean; error?: string }> {
  try {
    const actor = await requireGlobalAdminActor(sampleMode);
    const locale = await getLocale();
    const result = await sendSetPasswordLink({
      rawCode: fastCode,
      locale,
      purpose: "reset",
    });
    if (!result.ok) return result;
    await writeChangelog({
      fastCode: normalizeAccountFastCode(fastCode),
      action: "fast_code.password.link_sent",
      actor,
      details: { purpose: "reset" },
    });
    return { ok: true };
  } catch {
    return { ok: false, error: "Unauthorized" };
  }
}

export async function adminSetTemporaryPasswordAction(
  fastCode: string,
  password: string,
  sampleMode = false,
): Promise<{ ok: boolean; error?: string }> {
  try {
    const actor = await requireGlobalAdminActor(sampleMode);
    const result = await adminSetTemporaryPassword({ rawCode: fastCode, password });
    if (!result.ok) return result;
    await writeChangelog({
      fastCode: normalizeAccountFastCode(fastCode),
      action: "fast_code.password.temporary_set",
      actor,
      details: { temporary: true },
    });
    return { ok: true };
  } catch {
    return { ok: false, error: "Unauthorized" };
  }
}
