import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseAdmin, isSupabaseAdminConfigured } from "@/lib/supabaseAdmin";
import { isFastCodeAuthSampleMode } from "./sample-mode";
import {
  getSampleCredential,
  getSampleRateLimit,
  getSampleSession,
  getSampleToken,
  markSampleTokenUsed,
  putSampleRateLimit,
  putSampleSession,
  putSampleToken,
  revokeSampleSession,
  revokeSampleSessions,
  upsertSampleCredential,
  type SampleCredential,
} from "./sample-store";

export type CredentialRow = {
  fast_code: string;
  password_hash: string | null;
  password_set_at: string | null;
  must_change_password: boolean;
  failed_login_attempts: number;
  locked_until: string | null;
};

export type SessionRow = {
  token_hash: string;
  fast_code: string;
  expires_at: string;
  revoked_at: string | null;
};

export type TokenRow = {
  token_hash: string;
  fast_code: string;
  purpose: "set" | "reset";
  expires_at: string;
  used_at: string | null;
};

function db(): SupabaseClient {
  return getSupabaseAdmin() as unknown as SupabaseClient;
}

function missingRelation(error: { message?: string; code?: string } | null): boolean {
  const message = error?.message || "";
  return (
    error?.code === "42P01" ||
    error?.code === "PGRST205" ||
    /does not exist|schema cache/i.test(message)
  );
}

export async function authTablesReady(): Promise<boolean> {
  if (isFastCodeAuthSampleMode()) return true;
  if (!isSupabaseAdminConfigured()) return false;
  const { error } = await db()
    .from("fast_code_account_credentials")
    .select("fast_code")
    .limit(1);
  if (!error) return true;
  if (missingRelation(error)) return false;
  return false;
}

function fromSampleCredential(row: SampleCredential): CredentialRow {
  return {
    fast_code: row.fastCode,
    password_hash: row.passwordHash,
    password_set_at: row.passwordSetAt,
    must_change_password: row.mustChangePassword,
    failed_login_attempts: row.failedLoginAttempts,
    locked_until: row.lockedUntil,
  };
}

export async function getCredential(fastCode: string): Promise<CredentialRow | null> {
  if (isFastCodeAuthSampleMode()) {
    const row = getSampleCredential(fastCode);
    return row ? fromSampleCredential(row) : null;
  }
  if (!isSupabaseAdminConfigured()) return null;
  const { data, error } = await db()
    .from("fast_code_account_credentials")
    .select(
      "fast_code, password_hash, password_set_at, must_change_password, failed_login_attempts, locked_until",
    )
    .eq("fast_code", fastCode)
    .maybeSingle();
  if (error) {
    if (missingRelation(error)) return null;
    throw new Error(error.message);
  }
  return (data as CredentialRow | null) ?? null;
}

export async function upsertCredential(row: CredentialRow): Promise<void> {
  if (isFastCodeAuthSampleMode()) {
    upsertSampleCredential({
      fastCode: row.fast_code,
      passwordHash: row.password_hash,
      passwordSetAt: row.password_set_at,
      mustChangePassword: row.must_change_password,
      failedLoginAttempts: row.failed_login_attempts,
      lockedUntil: row.locked_until,
    });
    return;
  }
  const { error } = await db().from("fast_code_account_credentials").upsert({
    ...row,
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(error.message);
}

export async function insertSession(row: SessionRow): Promise<void> {
  if (isFastCodeAuthSampleMode()) {
    putSampleSession({
      tokenHash: row.token_hash,
      fastCode: row.fast_code,
      expiresAt: row.expires_at,
      revokedAt: row.revoked_at,
    });
    return;
  }
  const { error } = await db().from("fast_code_account_sessions").insert(row);
  if (error) throw new Error(error.message);
}

export async function getSessionByHash(tokenHash: string): Promise<SessionRow | null> {
  if (isFastCodeAuthSampleMode()) {
    const row = getSampleSession(tokenHash);
    if (!row) return null;
    return {
      token_hash: row.tokenHash,
      fast_code: row.fastCode,
      expires_at: row.expiresAt,
      revoked_at: row.revokedAt,
    };
  }
  if (!isSupabaseAdminConfigured()) return null;
  const { data, error } = await db()
    .from("fast_code_account_sessions")
    .select("token_hash, fast_code, expires_at, revoked_at")
    .eq("token_hash", tokenHash)
    .maybeSingle();
  if (error) {
    if (missingRelation(error)) return null;
    throw new Error(error.message);
  }
  return (data as SessionRow | null) ?? null;
}

export async function revokeSessionHash(tokenHash: string): Promise<void> {
  if (isFastCodeAuthSampleMode()) {
    revokeSampleSession(tokenHash);
    return;
  }
  if (!isSupabaseAdminConfigured()) return;
  await db()
    .from("fast_code_account_sessions")
    .update({ revoked_at: new Date().toISOString() })
    .eq("token_hash", tokenHash);
}

export async function revokeSessionsForCode(fastCode: string): Promise<void> {
  if (isFastCodeAuthSampleMode()) {
    revokeSampleSessions(fastCode);
    return;
  }
  if (!isSupabaseAdminConfigured()) return;
  await db()
    .from("fast_code_account_sessions")
    .update({ revoked_at: new Date().toISOString() })
    .eq("fast_code", fastCode)
    .is("revoked_at", null);
}

export async function insertPasswordToken(row: TokenRow): Promise<void> {
  if (isFastCodeAuthSampleMode()) {
    putSampleToken({
      tokenHash: row.token_hash,
      fastCode: row.fast_code,
      purpose: row.purpose,
      expiresAt: row.expires_at,
      usedAt: row.used_at,
    });
    return;
  }
  const { error } = await db().from("fast_code_password_tokens").insert(row);
  if (error) throw new Error(error.message);
}

export async function getPasswordToken(tokenHash: string): Promise<TokenRow | null> {
  if (isFastCodeAuthSampleMode()) {
    const row = getSampleToken(tokenHash);
    if (!row) return null;
    return {
      token_hash: row.tokenHash,
      fast_code: row.fastCode,
      purpose: row.purpose,
      expires_at: row.expiresAt,
      used_at: row.usedAt,
    };
  }
  if (!isSupabaseAdminConfigured()) return null;
  const { data, error } = await db()
    .from("fast_code_password_tokens")
    .select("token_hash, fast_code, purpose, expires_at, used_at")
    .eq("token_hash", tokenHash)
    .maybeSingle();
  if (error) {
    if (missingRelation(error)) return null;
    throw new Error(error.message);
  }
  return (data as TokenRow | null) ?? null;
}

export async function invalidateUnusedPasswordTokens(fastCode: string): Promise<void> {
  if (isFastCodeAuthSampleMode()) {
    const { invalidateSampleTokens } = await import("./sample-store");
    invalidateSampleTokens(fastCode);
    return;
  }
  if (!isSupabaseAdminConfigured()) return;
  await db()
    .from("fast_code_password_tokens")
    .update({ used_at: new Date().toISOString() })
    .eq("fast_code", fastCode)
    .is("used_at", null);
}

export async function markPasswordTokenUsed(tokenHash: string): Promise<void> {
  if (isFastCodeAuthSampleMode()) {
    markSampleTokenUsed(tokenHash);
    return;
  }
  await db()
    .from("fast_code_password_tokens")
    .update({ used_at: new Date().toISOString() })
    .eq("token_hash", tokenHash);
}

export async function readRateLimit(bucketKey: string): Promise<{
  windowStartedAt: number;
  attemptCount: number;
  lockedUntil: number | null;
} | null> {
  if (isFastCodeAuthSampleMode()) {
    return getSampleRateLimit(bucketKey);
  }
  if (!isSupabaseAdminConfigured()) return null;
  const { data, error } = await db()
    .from("fast_code_auth_rate_limits")
    .select("window_started_at, attempt_count, locked_until")
    .eq("bucket_key", bucketKey)
    .maybeSingle();
  if (error || !data) return null;
  const row = data as {
    window_started_at: string;
    attempt_count: number;
    locked_until: string | null;
  };
  return {
    windowStartedAt: Date.parse(row.window_started_at),
    attemptCount: row.attempt_count,
    lockedUntil: row.locked_until ? Date.parse(row.locked_until) : null,
  };
}

export async function writeRateLimit(
  bucketKey: string,
  row: { windowStartedAt: number; attemptCount: number; lockedUntil: number | null },
): Promise<void> {
  if (isFastCodeAuthSampleMode()) {
    putSampleRateLimit(bucketKey, row);
    return;
  }
  if (!isSupabaseAdminConfigured()) return;
  await db().from("fast_code_auth_rate_limits").upsert({
    bucket_key: bucketKey,
    window_started_at: new Date(row.windowStartedAt).toISOString(),
    attempt_count: row.attemptCount,
    locked_until: row.lockedUntil ? new Date(row.lockedUntil).toISOString() : null,
    updated_at: new Date().toISOString(),
  });
}
