import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { en } from "@/lib/i18n/dictionaries/en";
import { de } from "@/lib/i18n/dictionaries/de";

const read = (file: string) => readFileSync(path.resolve(__dirname, "..", file), "utf8");

describe("Register Account copy and Aisha GEB note", () => {
  it("renames Register Root Account and keeps /register/root", () => {
    expect(en.talisu.register.actions.rootRegister).toBe("Register Account");
    expect(de.talisu.register.actions.rootRegister).toBe("Konto registrieren");
    expect(read("app/register/root/page.tsx")).toContain('pageMetadata("/register/root")');
    expect(read("lib/seo/pages.json")).toContain('"title": "Register Account | Tsplits™"');
  });

  it("keeps GEB on register, moves the footnote to the register footer, and cleans home-market", () => {
    expect(en.talisu.register.leaderLine).toBe("Aisha C., GEB*");
    expect(read("app/register/page.tsx")).not.toContain("leaderFootnote");
    expect(read("components/talisu/TalisUChrome.tsx")).toContain("t.talisu.register.leaderFootnote");
    expect(read("components/talispros/home-market/HomeMarketPersonalize.tsx")).toContain("{h.aishaName}");
    expect(read("components/talispros/HomeAgentPair.tsx")).not.toContain("GEB");
    expect(read("app/page.tsx")).not.toContain("GEB");
  });
});
