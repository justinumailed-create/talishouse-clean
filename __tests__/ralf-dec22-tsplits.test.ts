import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { en } from "@/lib/i18n/dictionaries/en";
import { de } from "@/lib/i18n/dictionaries/de";
import { TALISU_US_MARKETS } from "@/lib/talisu/us-markets-pins";
import { pinInquiryOwnerFastCode } from "@/lib/talispros/pin-inquiry-owner";
import { pinPresentationPath } from "@/lib/talispros/mapsite-pin-presentation";
import { REGISTER_ACCOUNT_WRITEUP, REGISTER_PIN_WRITEUP } from "@/lib/talisu/register-checkout-writeups";

const read = (file: string) => readFileSync(resolve(file), "utf8");

describe("Ralf Dec 22 Tsplits change list", () => {
  it("closes TalisBOT on navigation and places it top right on /mapsites", () => {
    const shell = read("components/RootShell.tsx");
    const bot = read("components/TalisBotChat.tsx");
    expect(shell).toContain('pathname === "/" || pathname === "/mapsites" ? "top-right" : "left"');
    expect(bot).toContain("setOpen(false)");
    expect(bot).toContain("[pathname]");
    expect(bot).toContain('href="/mapsites"');
  });

  it("uses the Dec 22 hover labels and available FAST Code line", () => {
    expect(en.talisu.register.pinForm.levelHover).toEqual({
      broker: "Broker or Team Leader; Business Owner",
      agent: "Real Estate Professional, licensed or not; Associate",
      fsbo: "For Sale By Owner; Private Seller or Representative",
      adpro: "In-House Advertiser; Referral Partner or Co-Promoter",
    });
    expect(en.talisu.register.pinForm.assigned).toBe("Available. Your FAST Code: {code}");
    expect(en.talisu.register.pinForm.takenAssigned).toBe("{requested} is taken. Your FAST Code: {code}");
    expect(read("components/talisu/RegisterActions.tsx")).toContain('"fsbo", "adpro"');
  });

  it("moves M04 and M29 in the USA markets constants, not the database", () => {
    const m04 = TALISU_US_MARKETS.find((market) => market.code === "M04");
    const m29 = TALISU_US_MARKETS.find((market) => market.code === "M29");
    expect(m04).toMatchObject({ latitude: 41.331388, longitude: -74.709869 });
    expect(m29).toMatchObject({ latitude: 35.331338, longitude: -119.278969 });
  });

  it("moves and renames M03 to Long Island & New York City", () => {
    const m03 = TALISU_US_MARKETS.find((market) => market.code === "M03");
    expect(m03).toMatchObject({
      name: "Long Island & New York City",
      latitude: 40.840763,
      longitude: -72.751556,
    });
  });

  it("reuses Home Market zoom controls and always opens the closer Markets fit", () => {
    const map = read("components/talisu/TalisUMarketsMapApp.tsx");
    expect(map).toContain("HomeMarketZoomControls");
    expect(map).toContain("scrollZoom");
    expect(map).toContain("resetPadding={TALISU_MKTS_FIT_PADDING}");
    expect(map).toContain("onReset={resetCloserView}");
    expect(map).not.toContain("tsplits-markets-viewport");
    expect(map).not.toContain("scrollZoom={false}");
  });

  it("puts the four PIN options in one line and Vital Data left of Express an Interest", () => {
    const popup = read("components/talispros/mapsite/MapSitePropertyPopup.tsx");
    expect(popup).toContain("grid-cols-4");
    expect(popup).toContain("pin-vital-data");
    expect(popup).toContain("pin-express-interest");
    expect(popup).toContain("bg-emerald-600");
    expect(popup).toContain("tsplits-btn-green");
    expect(popup.indexOf("pin-vital-data")).toBeLessThan(popup.indexOf("pin-express-interest"));
    const claimCard = read("components/talispros/demo-mapsite/DemoHeroMap.tsx");
    expect(claimCard).toContain("bg-emerald-600");
    expect(claimCard).toContain("tsplits-btn-green");
    expect(en.mapsite.presentation.vitalData).toBe("Vital Data");
    expect(en.mapsite.presentation.expressInterest).toBe("Express an Interest");
    expect(pinPresentationPath("RM22", "pin-1", true)).toBe("/mapsite/rm22/pin/pin-1?inquire=1");
  });

  it("routes PIN inquiries to the Derivative, or to the Root for assigned FSBO and Adpro PINs", () => {
    expect(
      pinInquiryOwnerFastCode({
        pinOwnerFastCode: "AG01",
        pinOwnerAccountType: "derivative",
        assignedFastCode: "RM22",
      }),
    ).toBe("ag01");
    expect(
      pinInquiryOwnerFastCode({
        pinOwnerFastCode: "FS01",
        pinOwnerAccountType: "fsbo",
        assignedFastCode: "RM22",
      }),
    ).toBe("rm22");
    expect(
      pinInquiryOwnerFastCode({
        pinOwnerFastCode: "AD01",
        pinOwnerAccountType: "adpro",
        assignedFastCode: "RM22",
      }),
    ).toBe("rm22");
  });

  it("keeps account write-up pricing off and PIN left-side prices off", () => {
    const account = REGISTER_ACCOUNT_WRITEUP.flatMap((block) =>
      block.kind === "list" ? block.items : [block.text],
    ).join("\n");
    const pin = REGISTER_PIN_WRITEUP.flatMap((block) =>
      block.kind === "list" ? block.items : [block.text],
    ).join("\n");
    expect(account).toContain("TOS Summary");
    expect(account).toContain("ACCOUNT POLICIES");
    expect(account).toContain("Weekly PIN commitment to ensure sold inventory is removed promptly.");
    expect(account).not.toMatch(/\$\d/);
    expect(pin).toBe(account);
    expect(pin).toContain("DELIVERABLES");
    expect(pin).not.toMatch(/\$\d/);
    expect(de.talisu.register.actions.checkouts.find((item) => item.id === "root")?.sidebar).toBeTruthy();
  });
});
