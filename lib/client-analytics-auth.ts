import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  CLIENT_LOGIN_PATH,
} from "./mapsite-account-session";
import { getSupabaseAdmin } from "./supabaseAdmin";

export const CLIENT_ANALYTICS_COOKIE = "client_analytics_session";
export const CLIENT_ANALYTICS_MAX_AGE = 60 * 60 * 24 * 30;

export interface ClientAnalyticsSession {
  fastCode: string;
  email: string;
  displayName: string;
}

export async function signInClientAnalytics(
  email: string,
  fastCode: string
): Promise<{ success: boolean; error?: string; session?: ClientAnalyticsSession }> {
  void email;
  void fastCode;
  return {
    success: false,
    error: "Sign in with your FAST Code and password.",
  };
}

export async function clearClientAnalyticsSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(CLIENT_ANALYTICS_COOKIE);
  const { clearFastCodeAccountSession } = await import("./fast-code-account-auth/session");
  await clearFastCodeAccountSession();
}

export async function getClientAnalyticsSession(): Promise<ClientAnalyticsSession | null> {
  const { readFastCodeAccountSession } = await import("./fast-code-account-auth/session");
  const passwordSession = await readFastCodeAccountSession();
  const fastCode = passwordSession?.fastCode?.trim().toLowerCase();

  if (!fastCode || passwordSession?.mustChangePassword) {
    return null;
  }

  const { isFastCodeAuthSampleMode } = await import("./fast-code-account-auth/sample-mode");
  if (isFastCodeAuthSampleMode()) {
    const { lookupFastCodeAccount } = await import("./fast-code-account-auth/lookup");
    const account = await lookupFastCodeAccount(fastCode);
    if (!account) return null;
    return {
      fastCode,
      email: account.email || "",
      displayName: account.displayName,
    };
  }

  const supabase = getSupabaseAdmin();

  const { data: account } = await supabase
    .from("accounts")
    .select("first_name, last_name, email, fast_code")
    .ilike("fast_code", fastCode)
    .maybeSingle();

  if (account?.email) {
    return {
      fastCode,
      email: account.email.toLowerCase(),
      displayName: `${account.first_name} ${account.last_name}`.trim(),
    };
  }

  const { data: mapsite } = await supabase
    .from("mapsites")
    .select("owner_first_name, owner_last_name, email, fast_code")
    .ilike("fast_code", fastCode)
    .maybeSingle();

  if (mapsite?.email) {
    return {
      fastCode,
      email: mapsite.email.toLowerCase(),
      displayName: `${mapsite.owner_first_name} ${mapsite.owner_last_name}`.trim(),
    };
  }

  await clearClientAnalyticsSession();
  return null;
}

export async function requireClientAnalyticsSession(): Promise<ClientAnalyticsSession> {
  const { readFastCodeAccountSession } = await import("./fast-code-account-auth/session");
  const passwordSession = await readFastCodeAccountSession();
  if (passwordSession?.mustChangePassword) {
    redirect("/account/change-password");
  }
  const session = await getClientAnalyticsSession();
  if (!session) {
    redirect(CLIENT_LOGIN_PATH);
  }
  return session;
}

export async function finalizeRegistrationClientAccess(
  email: string,
  fastCode: string
): Promise<{ redirectUrl: string; sessionEstablished: boolean }> {
  const { sendSignupPasswordLink } = await import("./fast-code-account-auth/service");
  await sendSignupPasswordLink({ fastCode, email });
  const code = fastCode.trim().toLowerCase();
  return {
    redirectUrl: `${CLIENT_LOGIN_PATH}?code=${encodeURIComponent(code)}`,
    sessionEstablished: false,
  };
}
