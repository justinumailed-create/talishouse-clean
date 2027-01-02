import { cookies } from "next/headers";
import {
  FAST_CODE_ACCOUNT_SESSION_COOKIE,
  FAST_CODE_ACCOUNT_SESSION_TTL_SECONDS,
} from "./constants";
import {
  generateAccountToken,
  hashAccountToken,
  isAccountTokenShape,
  isSessionExpired,
  sessionExpiryIso,
} from "./crypto";
import {
  getCredential,
  getSessionByHash,
  insertSession,
  revokeSessionHash,
  revokeSessionsForCode,
} from "./store";

export type FastCodeAccountSession = {
  fastCode: string;
  mustChangePassword: boolean;
};

function cookieOptions(maxAge: number) {
  return {
    path: "/",
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    maxAge,
  };
}

export async function createFastCodeAccountSession(fastCode: string): Promise<string> {
  const token = generateAccountToken();
  await insertSession({
    token_hash: hashAccountToken(token),
    fast_code: fastCode,
    expires_at: sessionExpiryIso(FAST_CODE_ACCOUNT_SESSION_TTL_SECONDS),
    revoked_at: null,
  });
  return token;
}

export async function writeFastCodeAccountSessionCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(
    FAST_CODE_ACCOUNT_SESSION_COOKIE,
    token,
    cookieOptions(FAST_CODE_ACCOUNT_SESSION_TTL_SECONDS),
  );
}

export async function readFastCodeAccountSession(): Promise<FastCodeAccountSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(FAST_CODE_ACCOUNT_SESSION_COOKIE)?.value;
  if (!isAccountTokenShape(token)) return null;
  const row = await getSessionByHash(hashAccountToken(token));
  if (!row || isSessionExpired(row.expires_at, row.revoked_at)) {
    if (row) await revokeSessionHash(hashAccountToken(token)).catch(() => undefined);
    return null;
  }
  const credential = await getCredential(row.fast_code);
  return {
    fastCode: row.fast_code,
    mustChangePassword: Boolean(credential?.must_change_password),
  };
}

export async function readReadyFastCodeAccountSession(): Promise<FastCodeAccountSession | null> {
  const session = await readFastCodeAccountSession();
  if (!session || session.mustChangePassword) return null;
  return session;
}

export async function clearFastCodeAccountSession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(FAST_CODE_ACCOUNT_SESSION_COOKIE)?.value;
  if (isAccountTokenShape(token)) {
    await revokeSessionHash(hashAccountToken(token)).catch(() => undefined);
  }
  cookieStore.set(FAST_CODE_ACCOUNT_SESSION_COOKIE, "", cookieOptions(0));
  cookieStore.delete(FAST_CODE_ACCOUNT_SESSION_COOKIE);
}

export async function clearFastCodeAccountSessionsForCode(fastCode: string): Promise<void> {
  await revokeSessionsForCode(fastCode);
}

export async function sessionOwnsFastCode(fastCode: string): Promise<boolean> {
  const session = await readReadyFastCodeAccountSession();
  return Boolean(session && session.fastCode === fastCode.trim().toLowerCase());
}
