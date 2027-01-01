import { getSupabaseAdmin, isSupabaseAdminConfigured } from "@/lib/supabaseAdmin";
import { isAccountFastCodeShape, normalizeAccountFastCode } from "./crypto";
import { isFastCodeAuthSampleMode } from "./sample-mode";
import { sampleAccountEmail, sampleAccountExists } from "./sample-store";

export type FastCodeAccountRecord = {
  fastCode: string;
  email: string | null;
  displayName: string;
};

export async function lookupFastCodeAccount(
  rawCode: string,
): Promise<FastCodeAccountRecord | null> {
  const fastCode = normalizeAccountFastCode(rawCode);
  if (!isAccountFastCodeShape(fastCode)) return null;

  if (isFastCodeAuthSampleMode() && sampleAccountExists(fastCode)) {
    return {
      fastCode,
      email: sampleAccountEmail(fastCode),
      displayName: "Sample RM22",
    };
  }

  if (!isSupabaseAdminConfigured()) return null;
  const supabase = getSupabaseAdmin();

  const { data: account } = await supabase
    .from("accounts")
    .select("first_name, last_name, email, fast_code")
    .ilike("fast_code", fastCode)
    .maybeSingle();

  if (account?.fast_code) {
    return {
      fastCode: normalizeAccountFastCode(account.fast_code),
      email: account.email?.trim().toLowerCase() || null,
      displayName: `${account.first_name ?? ""} ${account.last_name ?? ""}`.trim() || fastCode.toUpperCase(),
    };
  }

  const { data: mapsite } = await supabase
    .from("mapsites")
    .select("owner_first_name, owner_last_name, email, fast_code")
    .ilike("fast_code", fastCode)
    .maybeSingle();

  if (mapsite?.fast_code) {
    return {
      fastCode: normalizeAccountFastCode(mapsite.fast_code),
      email: mapsite.email?.trim().toLowerCase() || null,
      displayName:
        `${mapsite.owner_first_name ?? ""} ${mapsite.owner_last_name ?? ""}`.trim() ||
        fastCode.toUpperCase(),
    };
  }

  const { data: codeRow } = await supabase
    .from("fast_codes")
    .select("code")
    .ilike("code", fastCode)
    .maybeSingle();

  if (codeRow?.code) {
    return {
      fastCode: normalizeAccountFastCode(codeRow.code),
      email: null,
      displayName: fastCode.toUpperCase(),
    };
  }

  return null;
}
