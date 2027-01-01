import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import {
  BCRYPT_COST,
  FAST_CODE_PASSWORD_MAX_LENGTH,
  FAST_CODE_PASSWORD_MIN_LENGTH,
  FAST_CODE_PASSWORD_TOKEN_TTL_MS,
} from "./constants";

export function normalizeAccountFastCode(value: string | null | undefined): string {
  return (value || "").trim().toLowerCase().replace(/^\/+|\/+$/g, "");
}

export function isAccountFastCodeShape(value: string): boolean {
  return /^[a-z0-9-]{2,64}$/.test(value);
}

export async function hashAccountPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_COST);
}

export async function verifyAccountPassword(
  password: string,
  passwordHash: string,
): Promise<boolean> {
  if (!password || !passwordHash) return false;
  return bcrypt.compare(password, passwordHash);
}

export function passwordPolicyError(password: string): string | null {
  if (password.length < FAST_CODE_PASSWORD_MIN_LENGTH) {
    return `Password must be at least ${FAST_CODE_PASSWORD_MIN_LENGTH} characters.`;
  }
  if (password.length > FAST_CODE_PASSWORD_MAX_LENGTH) {
    return "Password is too long.";
  }
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return "Password needs at least one letter and one number.";
  }
  return null;
}

export function generateAccountToken(): string {
  return randomBytes(32).toString("base64url");
}

export function isAccountTokenShape(value: string | null | undefined): value is string {
  return Boolean(value && /^[A-Za-z0-9_-]{43}$/.test(value));
}

export function hashAccountToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function passwordTokenExpiryIso(nowMs: number = Date.now()): string {
  return new Date(nowMs + FAST_CODE_PASSWORD_TOKEN_TTL_MS).toISOString();
}

export function isPasswordTokenExpired(
  expiresAt: string | null | undefined,
  nowMs: number = Date.now(),
): boolean {
  const expires = Date.parse(expiresAt || "");
  return !Number.isFinite(expires) || expires <= nowMs;
}

export function isPasswordTokenUsable(input: {
  expiresAt: string | null | undefined;
  usedAt: string | null | undefined;
  nowMs?: number;
}): boolean {
  if (input.usedAt) return false;
  return !isPasswordTokenExpired(input.expiresAt, input.nowMs ?? Date.now());
}

/** Mask an email for a hint: first character, then the domain. */
export function maskAccountEmail(email: string | null | undefined): string | null {
  const value = (email || "").trim().toLowerCase();
  const at = value.indexOf("@");
  if (at < 1 || at === value.length - 1) return null;
  const local = value.slice(0, at);
  const domain = value.slice(at + 1);
  const visible = local.slice(0, 1);
  return `${visible}***@${domain}`;
}

export function sessionExpiryIso(
  ttlSeconds: number,
  nowMs: number = Date.now(),
): string {
  return new Date(nowMs + ttlSeconds * 1000).toISOString();
}

export function isSessionExpired(
  expiresAt: string | null | undefined,
  revokedAt: string | null | undefined,
  nowMs: number = Date.now(),
): boolean {
  if (revokedAt) return true;
  const expires = Date.parse(expiresAt || "");
  return !Number.isFinite(expires) || expires <= nowMs;
}
