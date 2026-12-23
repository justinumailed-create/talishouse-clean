import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

export function createAutoTebClaimToken(): string {
  return randomBytes(32).toString("hex");
}

export function hashAutoTebClaimToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

export function autoTebClaimTokenMatches(token: string, claimHash: unknown): boolean {
  if (typeof claimHash !== "string" || !/^[a-f0-9]{64}$/.test(claimHash)) return false;
  const given = createHash("sha256").update(token, "utf8").digest();
  const expected = Buffer.from(claimHash, "hex");
  return given.length === expected.length && timingSafeEqual(given, expected);
}
