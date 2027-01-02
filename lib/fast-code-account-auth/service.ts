import type { Locale } from "@/lib/i18n/config";
import {
  FAST_CODE_EMAIL_MAX_PER_WINDOW,
  FAST_CODE_EMAIL_WINDOW_MS,
  FAST_CODE_LOGIN_LOCK_MS,
  FAST_CODE_LOGIN_MAX_FAILURES,
} from "./constants";
import {
  generateAccountToken,
  hashAccountPassword,
  hashAccountToken,
  isAccountFastCodeShape,
  isPasswordTokenUsable,
  maskAccountEmail,
  normalizeAccountFastCode,
  passwordPolicyError,
  passwordTokenExpiryIso,
  verifyAccountPassword,
} from "./crypto";
import { sendPasswordLinkEmail } from "./email";
import { lookupFastCodeAccount } from "./lookup";
import {
  clearFastCodeAccountSession,
  createFastCodeAccountSession,
  writeFastCodeAccountSessionCookie,
} from "./session";
import {
  authTablesReady,
  getCredential,
  getPasswordToken,
  insertPasswordToken,
  invalidateUnusedPasswordTokens,
  markPasswordTokenUsed,
  readRateLimit,
  revokeSessionsForCode,
  upsertCredential,
  writeRateLimit,
  type CredentialRow,
} from "./store";

export type LoginResult =
  | { ok: true; fastCode: string; mustChangePassword: boolean }
  | {
      ok: false;
      error: string;
      needsPassword?: boolean;
      maskedEmail?: string | null;
      locked?: boolean;
    };

function emptyCredential(fastCode: string): CredentialRow {
  return {
    fast_code: fastCode,
    password_hash: null,
    password_set_at: null,
    must_change_password: false,
    failed_login_attempts: 0,
    locked_until: null,
  };
}

async function bumpRateLimit(bucketKey: string, max: number, windowMs: number): Promise<boolean> {
  const now = Date.now();
  const current = await readRateLimit(bucketKey);
  if (current?.lockedUntil && current.lockedUntil > now) return false;
  const windowStart =
    current && now - current.windowStartedAt < windowMs ? current.windowStartedAt : now;
  const count = current && windowStart === current.windowStartedAt ? current.attemptCount + 1 : 1;
  const lockedUntil = count > max ? now + windowMs : null;
  await writeRateLimit(bucketKey, {
    windowStartedAt: windowStart,
    attemptCount: count,
    lockedUntil,
  });
  return count <= max;
}

export async function loginFastCodeAccount(
  rawCode: string,
  password: string,
): Promise<LoginResult> {
  const generic = { ok: false as const, error: "Invalid FAST Code or password." };
  if (!(await authTablesReady())) {
    return { ok: false, error: "Account login is not available until the password tables are applied." };
  }

  const fastCode = normalizeAccountFastCode(rawCode);
  if (!isAccountFastCodeShape(fastCode) || !password) return generic;

  const allowed = await bumpRateLimit(`login:${fastCode}`, FAST_CODE_LOGIN_MAX_FAILURES + 3, FAST_CODE_LOGIN_LOCK_MS);
  if (!allowed) {
    return { ok: false, error: "Too many attempts. Try again in 15 minutes.", locked: true };
  }

  const account = await lookupFastCodeAccount(fastCode);
  if (!account) return generic;

  const credential = (await getCredential(account.fastCode)) ?? emptyCredential(account.fastCode);
  if (credential.locked_until && Date.parse(credential.locked_until) > Date.now()) {
    return { ok: false, error: "Too many attempts. Try again in 15 minutes.", locked: true };
  }

  if (!credential.password_hash) {
    return {
      ok: false,
      error: "Set your password",
      needsPassword: true,
      maskedEmail: maskAccountEmail(account.email),
    };
  }

  const valid = await verifyAccountPassword(password, credential.password_hash);
  if (!valid) {
    const attempts = (credential.failed_login_attempts ?? 0) + 1;
    const lock = attempts >= FAST_CODE_LOGIN_MAX_FAILURES;
    await upsertCredential({
      ...credential,
      failed_login_attempts: lock ? 0 : attempts,
      locked_until: lock ? new Date(Date.now() + FAST_CODE_LOGIN_LOCK_MS).toISOString() : null,
    });
    return generic;
  }

  await upsertCredential({
    ...credential,
    failed_login_attempts: 0,
    locked_until: null,
  });
  const token = await createFastCodeAccountSession(account.fastCode);
  await writeFastCodeAccountSessionCookie(token);
  return {
    ok: true,
    fastCode: account.fastCode,
    mustChangePassword: credential.must_change_password,
  };
}

export async function sendSetPasswordLink(input: {
  rawCode: string;
  locale: Locale;
  purpose?: "set" | "reset";
}): Promise<{ ok: true; maskedEmail: string | null } | { ok: false; error: string }> {
  if (!(await authTablesReady())) {
    return { ok: false, error: "Account login is not available until the password tables are applied." };
  }
  const fastCode = normalizeAccountFastCode(input.rawCode);
  const genericOk = { ok: true as const, maskedEmail: null };
  if (!isAccountFastCodeShape(fastCode)) return genericOk;

  const allowed = await bumpRateLimit(
    `email:${fastCode}`,
    FAST_CODE_EMAIL_MAX_PER_WINDOW,
    FAST_CODE_EMAIL_WINDOW_MS,
  );
  if (!allowed) {
    return { ok: false, error: "rateLimited" };
  }

  const account = await lookupFastCodeAccount(fastCode);
  if (!account?.email) return genericOk;

  const purpose = input.purpose ?? ((await getCredential(account.fastCode))?.password_hash ? "reset" : "set");
  const token = generateAccountToken();
  await invalidateUnusedPasswordTokens(account.fastCode);
  await insertPasswordToken({
    token_hash: hashAccountToken(token),
    fast_code: account.fastCode,
    purpose,
    expires_at: passwordTokenExpiryIso(),
    used_at: null,
  });
  const sent = await sendPasswordLinkEmail({
    to: account.email,
    token,
    purpose,
    locale: input.locale,
    fastCode: account.fastCode,
  });
  if (!sent.sent) {
    return { ok: false, error: "sendFailed" };
  }
  return { ok: true, maskedEmail: maskAccountEmail(account.email) };
}

export async function sendSignupPasswordLink(input: {
  fastCode: string;
  email: string;
  locale?: Locale;
}): Promise<void> {
  const fastCode = normalizeAccountFastCode(input.fastCode);
  const email = input.email.trim().toLowerCase();
  if (!isAccountFastCodeShape(fastCode) || !email.includes("@")) return;
  if (!(await authTablesReady())) return;
  try {
    const existing = await getCredential(fastCode);
    if (existing?.password_hash) return;
    const token = generateAccountToken();
    await invalidateUnusedPasswordTokens(fastCode);
    await insertPasswordToken({
      token_hash: hashAccountToken(token),
      fast_code: fastCode,
      purpose: "set",
      expires_at: passwordTokenExpiryIso(),
      used_at: null,
    });
    await sendPasswordLinkEmail({
      to: email,
      token,
      purpose: "set",
      locale: input.locale ?? "en",
      fastCode,
    });
  } catch (error) {
    console.warn("[fast-code-account-auth] signup password email failed:", error);
  }
}

export async function inspectPasswordToken(rawToken: string): Promise<{
  ok: boolean;
  fastCode?: string;
  purpose?: "set" | "reset";
}> {
  const token = (rawToken || "").trim();
  if (!token) return { ok: false };
  const row = await getPasswordToken(hashAccountToken(token));
  if (!row || !isPasswordTokenUsable({ expiresAt: row.expires_at, usedAt: row.used_at })) {
    return { ok: false };
  }
  return { ok: true, fastCode: row.fast_code, purpose: row.purpose };
}

export async function completePasswordSetup(input: {
  rawToken: string;
  password: string;
}): Promise<{ ok: true; fastCode: string } | { ok: false; error: string }> {
  const problem = passwordPolicyError(input.password);
  if (problem) return { ok: false, error: problem };
  const token = (input.rawToken || "").trim();
  if (!token) return { ok: false, error: "This password link is invalid or has expired." };
  const row = await getPasswordToken(hashAccountToken(token));
  if (!row || !isPasswordTokenUsable({ expiresAt: row.expires_at, usedAt: row.used_at })) {
    return { ok: false, error: "This password link is invalid or has expired." };
  }

  const hash = await hashAccountPassword(input.password);
  const current = (await getCredential(row.fast_code)) ?? emptyCredential(row.fast_code);
  await upsertCredential({
    ...current,
    password_hash: hash,
    password_set_at: new Date().toISOString(),
    must_change_password: false,
    failed_login_attempts: 0,
    locked_until: null,
  });
  await markPasswordTokenUsed(hashAccountToken(token));
  await revokeSessionsForCode(row.fast_code);
  const sessionToken = await createFastCodeAccountSession(row.fast_code);
  await writeFastCodeAccountSessionCookie(sessionToken);
  return { ok: true, fastCode: row.fast_code };
}

export async function adminSetTemporaryPassword(input: {
  rawCode: string;
  password: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!(await authTablesReady())) {
    return { ok: false, error: "Password tables are not applied yet." };
  }
  const problem = passwordPolicyError(input.password);
  if (problem) return { ok: false, error: problem };
  const account = await lookupFastCodeAccount(input.rawCode);
  if (!account) return { ok: false, error: "FAST Code account not found." };
  const hash = await hashAccountPassword(input.password);
  const current = (await getCredential(account.fastCode)) ?? emptyCredential(account.fastCode);
  await upsertCredential({
    ...current,
    password_hash: hash,
    password_set_at: new Date().toISOString(),
    must_change_password: true,
    failed_login_attempts: 0,
    locked_until: null,
  });
  await revokeSessionsForCode(account.fastCode);
  return { ok: true };
}

export async function changeSignedInPassword(input: {
  password: string;
}): Promise<{ ok: true; fastCode: string } | { ok: false; error: string }> {
  const { readFastCodeAccountSession } = await import("./session");
  const session = await readFastCodeAccountSession();
  if (!session) return { ok: false, error: "Sign in to set a new password." };
  const problem = passwordPolicyError(input.password);
  if (problem) return { ok: false, error: problem };
  const current = (await getCredential(session.fastCode)) ?? emptyCredential(session.fastCode);
  if (!current.password_hash) return { ok: false, error: "Set your password" };
  await upsertCredential({
    ...current,
    password_hash: await hashAccountPassword(input.password),
    password_set_at: new Date().toISOString(),
    must_change_password: false,
    failed_login_attempts: 0,
    locked_until: null,
  });
  return { ok: true, fastCode: session.fastCode };
}

export async function logoutFastCodeAccount(): Promise<void> {
  await clearFastCodeAccountSession();
}
