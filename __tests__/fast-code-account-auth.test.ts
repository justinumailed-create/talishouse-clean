import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  hashAccountPassword,
  hashAccountToken,
  isPasswordTokenExpired,
  isPasswordTokenUsable,
  isSessionExpired,
  maskAccountEmail,
  passwordPolicyError,
  passwordTokenExpiryIso,
  verifyAccountPassword,
} from "@/lib/fast-code-account-auth/crypto";
import { FAST_CODE_PASSWORD_TOKEN_TTL_MS } from "@/lib/fast-code-account-auth/constants";
import { resetSampleAuthStore, seedSamplePassword } from "@/lib/fast-code-account-auth/sample-store";
import { SAMPLE_FAST_CODE, SAMPLE_SET_PASSWORD_TOKEN } from "@/lib/fast-code-account-auth/constants";

const read = (path: string) => readFileSync(resolve(path), "utf8");

describe("FAST Code account password hashing", () => {
  it("stores a bcrypt hash and never the plain password", async () => {
    const hash = await hashAccountPassword("SamplePass1");
    expect(hash).toMatch(/^\$2[aby]\$/);
    expect(hash).not.toContain("SamplePass1");
    expect(await verifyAccountPassword("SamplePass1", hash)).toBe(true);
    expect(await verifyAccountPassword("wrong-pass", hash)).toBe(false);
  });

  it("rejects short passwords and passwords without a number", () => {
    expect(passwordPolicyError("short")).toMatch(/at least/);
    expect(passwordPolicyError("lettersonly")).toMatch(/letter and one number/);
    expect(passwordPolicyError("GoodPass12")).toBeNull();
  });
});

describe("FAST Code password token expiry", () => {
  it("expires after 24 hours and cannot be reused", () => {
    const now = Date.parse("2027-01-01T12:00:00.000Z");
    const expires = passwordTokenExpiryIso(now);
    expect(Date.parse(expires) - now).toBe(FAST_CODE_PASSWORD_TOKEN_TTL_MS);
    expect(isPasswordTokenExpired(expires, now + FAST_CODE_PASSWORD_TOKEN_TTL_MS - 1)).toBe(false);
    expect(isPasswordTokenExpired(expires, now + FAST_CODE_PASSWORD_TOKEN_TTL_MS)).toBe(true);
    expect(
      isPasswordTokenUsable({
        expiresAt: expires,
        usedAt: null,
        nowMs: now + 60_000,
      }),
    ).toBe(true);
    expect(
      isPasswordTokenUsable({
        expiresAt: expires,
        usedAt: "2027-01-01T12:05:00.000Z",
        nowMs: now + 60_000,
      }),
    ).toBe(false);
  });

  it("treats a revoked or expired session as closed", () => {
    const now = Date.now();
    expect(isSessionExpired(new Date(now + 1000).toISOString(), null, now)).toBe(false);
    expect(isSessionExpired(new Date(now - 1000).toISOString(), null, now)).toBe(true);
    expect(isSessionExpired(new Date(now + 1000).toISOString(), new Date(now).toISOString(), now)).toBe(
      true,
    );
  });

  it("hashes emailed tokens and masks the account email", () => {
    expect(hashAccountToken("abc")).toMatch(/^[0-9a-f]{64}$/);
    expect(maskAccountEmail("Ralf@Example.com")).toBe("r***@example.com");
    expect(maskAccountEmail("not-an-email")).toBeNull();
  });
});

describe("dashboard gate enforcement", () => {
  it("requires the password session for owner access and ignores FAST-Code-only cookies", () => {
    const auth = read("lib/mapsite-edit-auth.ts");
    expect(auth).toContain("readFastCodeAccountSession");
    expect(auth).toContain("const isOwner = hasPasswordSession && !publicSystem");
    expect(auth).toContain("A leftover FAST-Code-only cookie is never an owner claim");
    const login = read("app/account/login/page.tsx");
    expect(login).toContain("AccountLoginForm");
    const home = read("components/talispros/TalisprosHomeGate.tsx");
    expect(home).toContain("ACCOUNT_LOGIN_PATH");
    expect(home).not.toContain("openClaimedMapSiteFromHomeFastCode");
    const actions = read("app/talispros/mapsites/actions.ts");
    expect(actions).not.toContain("await setMapSiteOwnerSession");
    expect(actions).not.toContain("await establishPaidMapSiteBrowserSession");
    const migration = read("supabase/migrations/140_fast_code_account_passwords.sql");
    expect(migration).toContain("fast_code_account_credentials");
    expect(migration).toContain("password_hash");
    expect(migration).toContain("Never store a plain password");
    expect(migration).not.toMatch(/password text not null/i);
  });

  it("keeps public Mapsite, home, TEB, and bookshelf viewing public", () => {
    const mapPage = read("app/map/[fastCode]/page.tsx");
    expect(mapPage).toContain("isOwnMapSite");
    expect(mapPage).not.toContain("redirect(\"/account/login\")");
    const homePage = read("app/home/[fastCode]/page.tsx");
    expect(homePage).toContain("canEditPersonalHome");
    expect(homePage).not.toContain("ACCOUNT_LOGIN_PATH");
    const teb = read("app/talisbooks/teb/[fastCode]/page.tsx");
    expect(teb).not.toContain("requireClientAnalyticsSession");
    expect(teb).not.toContain("ACCOUNT_LOGIN_PATH");
    const bookshelf = read("app/talisbooks/fast/actions.ts");
    expect(bookshelf).not.toContain("setMapSiteOwnerSession");
    expect(bookshelf).toContain("connectedBookshelfPath");
    const middleware = read("middleware.ts");
    expect(middleware).not.toContain("fast_code_account_session");
  });

  it("sends a temporary password login to the change-password screen", () => {
    const actions = read("app/account/actions.ts");
    expect(actions).toContain("mustChangePassword");
    expect(actions).toContain("ACCOUNT_CHANGE_PASSWORD_PATH");
    const home = read("app/home/[fastCode]/page.tsx");
    expect(home).toContain("redirectIfPasswordChangeRequired");
    expect(home).toContain("AccountSignOutButton");
    const chrome = read("lib/tsplits-public-chrome.ts");
    expect(chrome).toContain('path === "/account"');
    const login = read("app/account/login/page.tsx");
    expect(login).toContain("accountMetadata");
    expect(login).not.toContain("adminMetadata");
  });
});

describe("sample store login setup", () => {
  const original = process.env.FAST_CODE_AUTH_SAMPLE;

  beforeEach(() => {
    process.env.FAST_CODE_AUTH_SAMPLE = "1";
    resetSampleAuthStore();
  });

  afterEach(() => {
    if (original === undefined) delete process.env.FAST_CODE_AUTH_SAMPLE;
    else process.env.FAST_CODE_AUTH_SAMPLE = original;
  });

  it("accepts the sample set-password token shape used for local screenshots", () => {
    expect(SAMPLE_FAST_CODE).toBe("rm22");
    expect(SAMPLE_SET_PASSWORD_TOKEN.length).toBeGreaterThan(20);
  });

  it("can seed a sample password hash for RM22", async () => {
    await seedSamplePassword("SamplePass1");
    const { getSampleCredential } = await import("@/lib/fast-code-account-auth/sample-store");
    const row = getSampleCredential("rm22");
    expect(row?.passwordHash).toMatch(/^\$2[aby]\$/);
    expect(row?.passwordHash).not.toContain("SamplePass1");
  });

  it("sends a fresh password link on a repeat request and retires the older token", async () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://www.tsplits.com";
    const { sendSetPasswordLink, inspectPasswordToken } = await import(
      "@/lib/fast-code-account-auth/service"
    );
    const { listSampleEmails } = await import("@/lib/fast-code-account-auth/sample-store");
    const first = await sendSetPasswordLink({ rawCode: "RM22", locale: "en", purpose: "set" });
    const second = await sendSetPasswordLink({ rawCode: "rm22", locale: "en", purpose: "set" });
    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    const emails = listSampleEmails();
    expect(emails).toHaveLength(2);
    expect(emails[0]?.href).toContain("https://www.tsplits.com/account/set-password");
    expect(emails[1]?.href).toContain("https://www.tsplits.com/account/set-password");
    const firstToken = new URL(emails[0]!.href).searchParams.get("token") || "";
    const secondToken = new URL(emails[1]!.href).searchParams.get("token") || "";
    expect(firstToken).not.toBe(secondToken);
    expect((await inspectPasswordToken(firstToken)).ok).toBe(false);
    expect((await inspectPasswordToken(secondToken)).ok).toBe(true);
  });
});

describe("canonical password email origin", () => {
  const originalSite = process.env.NEXT_PUBLIC_SITE_URL;
  const originalVercel = process.env.VERCEL_URL;
  const originalNodeEnv = process.env.NODE_ENV;
  const originalVercelFlag = process.env.VERCEL;

  afterEach(() => {
    if (originalSite === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
    else process.env.NEXT_PUBLIC_SITE_URL = originalSite;
    if (originalVercel === undefined) delete process.env.VERCEL_URL;
    else process.env.VERCEL_URL = originalVercel;
    process.env.NODE_ENV = originalNodeEnv;
    if (originalVercelFlag === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = originalVercelFlag;
  });

  it("never builds password links from a Vercel deployment host", async () => {
    process.env.NODE_ENV = "production";
    process.env.VERCEL = "1";
    process.env.VERCEL_URL = "talishouse-clean-ekroc41bh-justinumailed-creates-projects.vercel.app";
    delete process.env.NEXT_PUBLIC_SITE_URL;
    const { passwordSetUrl } = await import("@/lib/fast-code-account-auth/email");
    const href = passwordSetUrl("abc", "en");
    expect(href.startsWith("https://www.tsplits.com/account/set-password?")).toBe(true);
    expect(href).not.toContain("vercel.app");
  });

  it("ignores a NEXT_PUBLIC_SITE_URL that points at a Vercel deployment", async () => {
    process.env.NODE_ENV = "production";
    process.env.VERCEL = "1";
    process.env.NEXT_PUBLIC_SITE_URL =
      "https://talishouse-clean-ekroc41bh-justinumailed-creates-projects.vercel.app";
    const { canonicalSiteOrigin } = await import("@/lib/site-origin");
    expect(canonicalSiteOrigin()).toBe("https://www.tsplits.com");
  });
});
