import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { en } from "../lib/i18n/dictionaries/en";
import { de } from "../lib/i18n/dictionaries/de";
import {
  FLAG_MESSAGE_LINE_COUNT,
  FLAG_MESSAGE_POPOVER_WIDTH_CLASS,
  FLAG_MESSAGE_TEXT_CLASS,
  FLAG_MESSAGE_WRAP_CHARS,
  RALF_FLAG_MESSAGES,
  countWrappedLines,
} from "../lib/talispros/mapsite-flag-messages";

const read = (p: string) => readFileSync(resolve(p), "utf8");

const FLAG_KEYS = ["url", "teb", "tva", "ttv"] as const;

describe("Mapsite Flag messages", () => {
  it("matches Ralf's updated copy for URL, TEB™, TVA, and TTV", () => {
    for (const key of FLAG_KEYS) {
      expect(en.mapsite.pinActions[key]).toBe(RALF_FLAG_MESSAGES[key]);
    }
    expect(en.mapsite.pinActions.url).toBe(
      "An outside link for this PIN, such as a website or listing.",
    );
    expect(en.mapsite.pinActions.teb).toBe(
      "Digital lead magnets that attract prospects in competitive markets.",
    );
    expect(en.mapsite.pinActions.tva).toBe(
      "Tsplits™ Value Added: up to 10 eBook scenes you narrate. Avatar required.",
    );
    expect(en.mapsite.pinActions.ttv).toBe(
      "Tsplits™ Television: TVA infomercial on your own TV Channel. Extra cost.",
    );
    expect(en.mapsite.pinActions.vital).toBe(
      "Optional. Summary of vital PIN facts, unless already linked under URL.",
    );
    expect(en.mapsite.pinActions.interest).toBe(
      "Communicate with your prospects about this Listing.",
    );
  });

  it("uses the same Flag copy for all four account levels", () => {
    const explainer = read("components/talispros/mapsite/PinActionExplainer.tsx");
    const popup = read("components/talispros/mapsite/MapSitePropertyPopup.tsx");
    expect(explainer).toContain("copy[action]");
    expect(explainer).not.toMatch(/accountType|account_type|broker|fsbo|adpro|agent/i);
    expect(popup).toContain("PinActionExplainer");
    expect(popup).toContain('mls: "tva"');
    expect(popup).not.toMatch(/pinActionsByAccount|accountType.*pinActions/);
  });

  it("keeps URL and TEB Flag messages on the shared short layout", () => {
    expect(countWrappedLines(en.mapsite.pinActions.url, FLAG_MESSAGE_WRAP_CHARS)).toBeLessThanOrEqual(FLAG_MESSAGE_LINE_COUNT);
    expect(countWrappedLines(en.mapsite.pinActions.teb, FLAG_MESSAGE_WRAP_CHARS)).toBeLessThanOrEqual(FLAG_MESSAGE_LINE_COUNT);
    expect(countWrappedLines(en.mapsite.pinActions.tva, FLAG_MESSAGE_WRAP_CHARS)).toBeLessThanOrEqual(FLAG_MESSAGE_LINE_COUNT);
    expect(countWrappedLines(en.mapsite.pinActions.ttv, FLAG_MESSAGE_WRAP_CHARS)).toBeLessThanOrEqual(FLAG_MESSAGE_LINE_COUNT);
    expect(countWrappedLines(de.mapsite.pinActions.url, FLAG_MESSAGE_WRAP_CHARS)).toBeGreaterThan(0);
    expect(countWrappedLines(de.mapsite.pinActions.teb, FLAG_MESSAGE_WRAP_CHARS)).toBeGreaterThan(0);
    expect(countWrappedLines(de.mapsite.pinActions.tva, FLAG_MESSAGE_WRAP_CHARS)).toBeLessThanOrEqual(FLAG_MESSAGE_LINE_COUNT);
    expect(countWrappedLines(de.mapsite.pinActions.ttv, FLAG_MESSAGE_WRAP_CHARS)).toBeLessThanOrEqual(FLAG_MESSAGE_LINE_COUNT);

    const explainer = read("components/talispros/mapsite/PinActionExplainer.tsx");
    expect(explainer).toContain("bg-neutral-950");
    expect(explainer).toContain("max-w-[16rem]");
    expect(explainer).toContain("maxWidth: maxWidthPx");
    expect(explainer).toContain("text-[12px]");
    expect(explainer).toContain('color: "#ffffff"');
    expect(explainer).toContain("font-semibold");
    expect(explainer).toContain("shadow-lg");
    expect(explainer).toContain('placement = "above"');
    expect(explainer).toContain("trigger.top - height - gap");
    expect(FLAG_MESSAGE_TEXT_CLASS).toContain("min-h-[3lh]");
    expect(FLAG_MESSAGE_TEXT_CLASS).toContain("text-[16px]");
    expect(FLAG_MESSAGE_TEXT_CLASS).toContain("leading-relaxed");
    expect(FLAG_MESSAGE_POPOVER_WIDTH_CLASS).toContain("36ch");
  });

  it("does not render a Learn more link on the TTV Flag message", () => {
    const explainer = read("components/talispros/mapsite/PinActionExplainer.tsx");
    expect(explainer).not.toContain("learn-more");
    expect(explainer).not.toContain("learnMore");
    expect(explainer).not.toContain("Learn more");
    expect(explainer).not.toContain("copy.learnMore");
    expect(explainer).not.toMatch(/from "next\/link"/);
    expect(explainer).toContain('data-testid={`pin-action-explainer-${action}`}');
  });
});
