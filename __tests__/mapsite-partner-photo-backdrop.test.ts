import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("Mapsite PIN page partner photo backdrop (TAL-5)", () => {
  it("sits transparent portraits on dark grey, like the personal homepage left side", () => {
    const card = readFileSync(
      resolve("components/talispros/mapsite/MapSiteMarketPartnerCard.tsx"),
      "utf8",
    );
    expect(card).toContain("mapsite-manager-strip__photo relative z-0 h-16 w-[7.1rem] shrink-0 overflow-hidden rounded-xl bg-[#2a2a2a]");
    expect(card).toContain("mapsite-manager-photo-frame relative mx-auto mt-4 w-full max-w-[600px] overflow-hidden rounded-xl bg-[#2a2a2a]");
    expect(card).toContain("object-contain object-center");
    expect(card).not.toContain("aspect-[3/2]");
    expect(card).not.toContain("rounded-xl bg-neutral-200");
  });
});
