import {
  SAMPLE_ACCOUNT_EMAIL,
  SAMPLE_FAST_CODE,
  SAMPLE_SET_PASSWORD_TOKEN,
} from "./constants";
import { hashAccountPassword, hashAccountToken } from "./crypto";

export type SampleCredential = {
  fastCode: string;
  passwordHash: string | null;
  passwordSetAt: string | null;
  mustChangePassword: boolean;
  failedLoginAttempts: number;
  lockedUntil: string | null;
};

export type SampleSession = {
  tokenHash: string;
  fastCode: string;
  expiresAt: string;
  revokedAt: string | null;
};

export type SampleToken = {
  tokenHash: string;
  fastCode: string;
  purpose: "set" | "reset";
  expiresAt: string;
  usedAt: string | null;
};

export type SampleRateLimit = {
  windowStartedAt: number;
  attemptCount: number;
  lockedUntil: number | null;
};

type SampleState = {
  credentials: Map<string, SampleCredential>;
  sessions: Map<string, SampleSession>;
  tokens: Map<string, SampleToken>;
  rateLimits: Map<string, SampleRateLimit>;
  emails: Array<{ to: string; subject: string; href: string }>;
};

const globalKey = "__tsplitsFastCodeAuthSample";

function emptyState(): SampleState {
  return {
    credentials: new Map(),
    sessions: new Map(),
    tokens: new Map(),
    rateLimits: new Map(),
    emails: [],
  };
}

function state(): SampleState {
  const g = globalThis as typeof globalThis & { [globalKey]?: SampleState };
  if (!g[globalKey]) {
    g[globalKey] = emptyState();
    seedSampleAccount(g[globalKey]);
  }
  return g[globalKey]!;
}

function seedSampleAccount(target: SampleState) {
  target.credentials.set(SAMPLE_FAST_CODE, {
    fastCode: SAMPLE_FAST_CODE,
    passwordHash: null,
    passwordSetAt: null,
    mustChangePassword: false,
    failedLoginAttempts: 0,
    lockedUntil: null,
  });
  const expires = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  target.tokens.set(hashAccountToken(SAMPLE_SET_PASSWORD_TOKEN), {
    tokenHash: hashAccountToken(SAMPLE_SET_PASSWORD_TOKEN),
    fastCode: SAMPLE_FAST_CODE,
    purpose: "set",
    expiresAt: expires,
    usedAt: null,
  });
}

export function resetSampleAuthStore() {
  const g = globalThis as typeof globalThis & { [globalKey]?: SampleState };
  g[globalKey] = emptyState();
  seedSampleAccount(g[globalKey]!);
}

export function sampleAccountEmail(fastCode: string): string | null {
  return fastCode === SAMPLE_FAST_CODE ? SAMPLE_ACCOUNT_EMAIL : null;
}

export function sampleAccountExists(fastCode: string): boolean {
  return fastCode === SAMPLE_FAST_CODE;
}

export function getSampleCredential(fastCode: string): SampleCredential | null {
  return state().credentials.get(fastCode) ?? null;
}

export function upsertSampleCredential(row: SampleCredential) {
  state().credentials.set(row.fastCode, row);
}

export function putSampleSession(row: SampleSession) {
  state().sessions.set(row.tokenHash, row);
}

export function getSampleSession(tokenHash: string): SampleSession | null {
  return state().sessions.get(tokenHash) ?? null;
}

export function revokeSampleSessions(fastCode: string) {
  for (const row of state().sessions.values()) {
    if (row.fastCode === fastCode) row.revokedAt = new Date().toISOString();
  }
}

export function revokeSampleSession(tokenHash: string) {
  const row = state().sessions.get(tokenHash);
  if (row) row.revokedAt = new Date().toISOString();
}

export function putSampleToken(row: SampleToken) {
  state().tokens.set(row.tokenHash, row);
}

export function getSampleToken(tokenHash: string): SampleToken | null {
  return state().tokens.get(tokenHash) ?? null;
}

export function markSampleTokenUsed(tokenHash: string) {
  const row = state().tokens.get(tokenHash);
  if (row) row.usedAt = new Date().toISOString();
}

export function invalidateSampleTokens(fastCode: string) {
  const now = new Date().toISOString();
  for (const row of state().tokens.values()) {
    if (row.fastCode === fastCode && !row.usedAt) row.usedAt = now;
  }
}

export function getSampleRateLimit(key: string): SampleRateLimit | null {
  return state().rateLimits.get(key) ?? null;
}

export function putSampleRateLimit(key: string, row: SampleRateLimit) {
  state().rateLimits.set(key, row);
}

export function recordSampleEmail(entry: { to: string; subject: string; href: string }) {
  state().emails.push(entry);
}

export function listSampleEmails() {
  return [...state().emails];
}

export async function seedSamplePassword(
  password: string,
  mustChangePassword = false,
) {
  const hash = await hashAccountPassword(password);
  upsertSampleCredential({
    fastCode: SAMPLE_FAST_CODE,
    passwordHash: hash,
    passwordSetAt: new Date().toISOString(),
    mustChangePassword,
    failedLoginAttempts: 0,
    lockedUntil: null,
  });
}
