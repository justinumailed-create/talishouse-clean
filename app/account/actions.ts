"use server";

import { redirect } from "next/navigation";
import { getLocale } from "@/lib/i18n/server";
import {
  ACCOUNT_CHANGE_PASSWORD_PATH,
  ACCOUNT_LOGIN_PATH,
} from "@/lib/fast-code-account-auth/constants";
import {
  changeSignedInPassword,
  completePasswordSetup,
  loginFastCodeAccount,
  logoutFastCodeAccount,
  sendSetPasswordLink,
} from "@/lib/fast-code-account-auth/service";
import { personalHomePath } from "@/lib/talispros/personal-home";

function safeNextPath(value: string | null | undefined): string | null {
  const path = (value || "").trim();
  if (!path.startsWith("/") || path.startsWith("//")) return null;
  if (path.startsWith("/admin")) return null;
  return path;
}

export async function loginAccountAction(input: {
  fastCode: string;
  password: string;
  nextPath?: string | null;
}): Promise<{
  ok: boolean;
  error?: string;
  needsPassword?: boolean;
  maskedEmail?: string | null;
  href?: string;
}> {
  const result = await loginFastCodeAccount(input.fastCode, input.password);
  if (!result.ok) {
    return {
      ok: false,
      error: result.error,
      needsPassword: result.needsPassword,
      maskedEmail: result.maskedEmail,
    };
  }
  if (result.mustChangePassword) {
    return { ok: true, href: ACCOUNT_CHANGE_PASSWORD_PATH };
  }
  return {
    ok: true,
    href: safeNextPath(input.nextPath) || personalHomePath(result.fastCode),
  };
}

export async function changeAccountPasswordAction(input: {
  password: string;
}): Promise<{ ok: boolean; error?: string; href?: string }> {
  const result = await changeSignedInPassword({ password: input.password });
  if (!result.ok) return result;
  return { ok: true, href: personalHomePath(result.fastCode) };
}

function passwordEmailError(
  error: string | undefined,
  locale: "en" | "de",
): string {
  if (error === "rateLimited") {
    return locale === "de"
      ? "Zu viele Passwort-E-Mails. Bitte versuchen Sie es in einer Stunde erneut."
      : "Too many password emails. Try again in an hour.";
  }
  if (error === "sendFailed") {
    return locale === "de"
      ? "Die Passwort-E-Mail konnte nicht gesendet werden. Bitte versuchen Sie es erneut."
      : "The password email could not be sent. Please try again.";
  }
  return error || (locale === "de" ? "Etwas ist schiefgelaufen. Bitte versuchen Sie es erneut." : "Something went wrong. Please try again.");
}

export async function requestSetPasswordAction(fastCode: string): Promise<{
  ok: boolean;
  error?: string;
  maskedEmail?: string | null;
}> {
  const locale = await getLocale();
  const result = await sendSetPasswordLink({ rawCode: fastCode, locale, purpose: "set" });
  if (!result.ok) return { ok: false, error: passwordEmailError(result.error, locale) };
  return result;
}

export async function requestForgotPasswordAction(fastCode: string): Promise<{
  ok: boolean;
  error?: string;
}> {
  const locale = await getLocale();
  const result = await sendSetPasswordLink({ rawCode: fastCode, locale, purpose: "reset" });
  if (!result.ok) return { ok: false, error: passwordEmailError(result.error, locale) };
  return { ok: true };
}

export async function completeSetPasswordAction(input: {
  token: string;
  password: string;
}): Promise<{ ok: boolean; error?: string; href?: string }> {
  const result = await completePasswordSetup({
    rawToken: input.token,
    password: input.password,
  });
  if (!result.ok) return result;
  return { ok: true, href: personalHomePath(result.fastCode) };
}

export async function logoutAccountAction(): Promise<void> {
  await logoutFastCodeAccount();
  redirect(ACCOUNT_LOGIN_PATH);
}
