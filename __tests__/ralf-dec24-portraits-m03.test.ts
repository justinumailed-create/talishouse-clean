import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { TALISU_ENGAGE } from "@/lib/talisu/content";
import { TALISU_US_MARKETS, TALISU_US_MKTS_PINS } from "@/lib/talisu/us-markets-pins";
import { AUTO_TEB_MARKETS, autoTebMarketByCode } from "@/lib/talispros/auto-teb-markets";
import {
  ASSISTANT_PERSONAS,
  THORSTEN_PORTRAIT,
  WEBSTER_PORTRAIT_LARGE,
  WEBSTER_PORTRAIT_SMALL,
} from "@/lib/talispros/assistant-personas";
import { WEBSTER_AVATAR_SRC } from "@/components/talispros/WorkingPageCtaLink";

const read = (path: string) => readFileSync(resolve(path), "utf8");

describe("Ralf Dec 24 portraits and M03", () => {
  it("keeps the new portrait files and leaves Aisha unchanged", () => {
    expect(existsSync(resolve("public/talisu/webster-banker-v4-light.jpg"))).toBe(true);
    expect(existsSync(resolve("public/talisu/webster-banker-v4-dark.jpg"))).toBe(true);
    expect(existsSync(resolve("public/talisu/thorsten-p-v4.jpg"))).toBe(true);
    expect(ASSISTANT_PERSONAS.aisha.portraitSrc).toBe("/images/mapsites/aisha-c.webp");
    expect(ASSISTANT_PERSONAS.aisha.portraitSrcSmall).toBe("/images/mapsites/aisha-c.webp");
  });

  it("uses the light Webster photo on large panels and the dark photo on small placements", () => {
    expect(WEBSTER_PORTRAIT_LARGE).toBe("/talisu/webster-banker-v4-light.jpg");
    expect(WEBSTER_PORTRAIT_SMALL).toBe("/talisu/webster-banker-v4-dark.jpg");
    expect(ASSISTANT_PERSONAS.webster.portraitSrc).toBe(WEBSTER_PORTRAIT_LARGE);
    expect(ASSISTANT_PERSONAS.webster.portraitSrcSmall).toBe(WEBSTER_PORTRAIT_SMALL);

    expect(read("app/contact/page.tsx")).toContain("ContactSplitPhoto");
    expect(read("components/talispros/ContactSplitPhoto.tsx")).toContain(
      "ASSISTANT_PERSONAS.webster.portraitSrc",
    );
    expect(read("app/webster/page.tsx")).toContain("ASSISTANT_PERSONAS.webster");
    expect(read("app/webster/project/page.tsx")).toContain("ASSISTANT_PERSONAS.webster");
    expect(read("app/talisu/value-added/page.tsx")).toContain("WEBSTER_PORTRAIT_LARGE");

    const guide = read("components/talispros/GuideConversationPage.tsx");
    expect(guide).toContain("persona.portraitSrcSmall");
    expect(guide).toContain("persona.portraitSrc");
    expect(read("components/talispros/HomeAgentPair.tsx")).toContain(
      "ASSISTANT_PERSONAS.webster.portraitSrcSmall",
    );
    expect(read("components/talispros/webster-book/WebsterBook.tsx")).toContain(
      "ASSISTANT_PERSONAS.webster.portraitSrcSmall",
    );
  });

  it("replaces Thorsten P everywhere, including the catalogue button whose constant is named for Webster", () => {
    expect(THORSTEN_PORTRAIT).toBe("/talisu/thorsten-p-v4.jpg");
    expect(ASSISTANT_PERSONAS.thorsten.portraitSrc).toBe(THORSTEN_PORTRAIT);
    expect(TALISU_ENGAGE.partnerImage).toBe(THORSTEN_PORTRAIT);
    expect(WEBSTER_AVATAR_SRC).toBe(THORSTEN_PORTRAIT);
    expect(read("components/talispros/WorkingPageCtaLink.tsx")).toContain("Thorsten P");
    expect(read("app/catalogue/page.tsx")).toContain('avatarAlt="Thorsten P"');
  });

  it("renames and moves M03, including the Auto TEB preferred-market list", () => {
    const m03 = TALISU_US_MARKETS.find((market) => market.code === "M03");
    expect(m03).toMatchObject({
      name: "Long Island & New York City",
      latitude: 40.840763,
      longitude: -72.751556,
    });
    const pin = TALISU_US_MKTS_PINS.find((item) => item.id === "m03");
    expect(pin?.label).toBe("M03 Long Island & New York City");
    expect(pin).toMatchObject({ latitude: 40.840763, longitude: -72.751556 });
    expect(autoTebMarketByCode("M03")).toMatchObject({
      name: "Long Island & New York City",
      latitude: 40.840763,
      longitude: -72.751556,
    });
    expect(AUTO_TEB_MARKETS.some((market) => market.name === "New York City Metro")).toBe(false);
    expect(read("lib/talisu/us-markets-pins.ts")).not.toContain("New York City Metro");
  });
});
