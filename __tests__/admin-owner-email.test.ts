import { describe, expect, it } from "vitest";
import { GLOBAL_ADMIN_ACCOUNT, getAdminAccountByEmail } from "@/lib/admin-constants";
import { AISHA_INTERNAL_TESTERS } from "@/lib/aisha-internal-testers";
import { DEMO_BUILT_TEAM_EMAILS } from "@/lib/talispros/demo-built-notify";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("Global Admin personal email", () => {
  it("uses the owner's personal address for admin identity and team notices", () => {
    expect(GLOBAL_ADMIN_ACCOUNT.email).toBe("just.inumailed@gmail.com");
    expect(getAdminAccountByEmail("just.inumailed@gmail.com")?.fastCode).toBe("ARUN");
    expect(DEMO_BUILT_TEAM_EMAILS).toEqual(["just.inumailed@gmail.com"]);
    expect(AISHA_INTERNAL_TESTERS.find((tester) => tester.id === "arun")?.emails).toEqual([
      "just.inumailed@gmail.com",
    ]);
  });

  it("records the Global Admin email on free PIN grant changelog rows", () => {
    const actions = readFileSync(resolve("lib/talispros/mapsite-free-pin-admin-actions.ts"), "utf8");
    expect(actions).toContain("account.email ? ` <${account.email}>` : \"\"");
    expect(actions).toContain("`${account.name} (${account.fastCode})${email}`");
  });
});
