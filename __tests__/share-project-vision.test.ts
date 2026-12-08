import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { en } from "../lib/i18n/dictionaries/en";
import { de } from "../lib/i18n/dictionaries/de";

describe("Share a Project Vision (/talisu/discuss) redesign", () => {
  const ui = readFileSync(resolve("components/talisu/DiscussProjectClient.tsx"), "utf8");

  it("is a split layout like Aisha's /register: photo left, form right, stacked on phones", () => {
    expect(ui).toContain('className="grid w-full lg:grid-cols-2"');
    const photo = ui.indexOf('data-testid="talisu-discuss-photo"');
    const form = ui.indexOf("<form");
    expect(photo).toBeGreaterThan(0);
    expect(photo).toBeLessThan(form);
    expect(ui).toContain('DISCUSS_VISION_IMAGE = "/talisu/discuss-project-vision.webp"');
    expect(existsSync(resolve("public/talisu/discuss-project-vision.webp"))).toBe(true);
    expect(ui).toContain("alt={c.pageImageAlt}");
    expect(en.contactForm.pageImageAlt).not.toMatch(/talispros|tsplits/i);
    expect(de.contactForm.pageImageAlt.length).toBeGreaterThan(20);
    expect(ui).toContain("lg:sticky");
    expect(readFileSync(resolve("app/globals.css"), "utf8")).toContain(".talis-discuss-surface {");
  });

  it("keeps a large headline and a single primary button", () => {
    expect(ui).toContain("max-w-[560px]");
    expect(ui).toMatch(/text-\[52px\]/);
    expect(ui.match(/type="submit"/g)).toHaveLength(1);
    expect(ui).not.toContain("WorkingPageShell");
    // Arun (Nov 1): beige no longer required; warm ivory surface, Aisha's metal buttons.
    expect(ui).toContain("talis-discuss-surface");
    expect(ui).toContain("${METAL_TAB}");
    expect(ui).toContain("backgroundImage: ADVISER_METAL_BG");
    expect(ui).not.toContain("bg-[#0071e3]");
    expect(ui).not.toMatch(/console\.|TODO|lorem/i);
    expect(ui).not.toMatch(/placeholder=\{c\./);
  });

  it("keeps the saving path: same API, discuss-page channel, all required fields", () => {
    expect(ui).toContain('fetch("/api/ownership-contact"');
    expect(ui).toContain('channel: "discuss-page"');
    for (const f of ["name,", "email,", "phone,", "message,", "topic,", "locationVerified,"]) {
      expect(ui).toContain(f);
    }
    expect(ui).toContain("isValidNanpPhone");
    expect(ui).toContain("MapSitePlaceSearch");
    expect(ui).toContain('data-testid="discuss-topic"');
    expect(ui).toContain('data-testid="discuss-structures-open"');
    expect(ui).toContain('data-testid="discuss-webster"');
    expect(ui).toContain("/webster/vision");
    expect(ui).not.toContain("call=1");
    expect(readFileSync(resolve("app/vision/page.tsx"), "utf8")).toContain('pageMetadata("/vision")');
  });

  it("has EN/DE copy in CAD with no dev text", () => {
    expect(en.contactForm.pageSubmit).toBe("Share Your Vision");
    expect(de.contactForm.pageSubmit).toBe("Vision teilen");
    expect(en.contactForm.pageLead).toBe(
      "Tell us where your project is and what you imagine. An advisor will contact you.",
    );
    expect(en.contactForm.pageLead).not.toMatch(/no registration|FAST Code/i);
    expect(de.contactForm.pageLead).not.toMatch(/ohne Registrierung|FAST Code/i);
    expect(en.contactForm.topic).toBe("Preferred Transaction Structure");
    expect(de.contactForm.topic).toBe("Bevorzugte Transaktionsstruktur");
    expect(de.home.ownershipSections[3].body).toContain("Interesse, ganz oder anteilig,");
    expect(
      de.home.ownershipSections.map((section) => `${section.body} ${section.result}`).join("\n"),
    ).not.toMatch(/[—–]/);
    expect(en.contactForm.pageNote).toContain("CAD");
    expect(de.contactForm.pageNote).toContain("CAD");
    const all = JSON.stringify([en.contactForm, de.contactForm]);
    expect(all).not.toMatch(/TODO|TBD|USD|lorem/i);
  });

  it("Aisha's Propose Project button and Value-Added link point here", () => {
    const reg = readFileSync(resolve("app/register/page.tsx"), "utf8");
    expect(reg).toContain("propose: talisuHref(TALISU_DISCUSS_PATH)");
    const va = readFileSync(resolve("app/talisu/value-added/page.tsx"), "utf8");
    expect(va).toContain("talisuHref(TALISU_DISCUSS_PATH)");
  });

  it("/webster/vision is the Project Vision page with Webster's portrait and no call", () => {
    const read = (f: string) => readFileSync(resolve(f), "utf8");
    const page = read("app/webster/vision/page.tsx");
    expect(page).toContain('pageMetadata("/webster/vision")');
    expect(page).toContain('variant="webster"');
    expect(page).toContain("DiscussProjectClient");
    expect(read("app/webster/vision/layout.tsx")).toContain("TalisUChrome");
    expect(ui).toContain('DISCUSS_WEBSTER_IMAGE = "/talisu/webster-banker-v3.jpg"');
    expect(existsSync(resolve("public/talisu/webster-banker-v3.jpg"))).toBe(true);
    expect(ui).toContain("alt={c.websterImageAlt}");
    expect(en.contactForm.websterImageAlt).toMatch(/Webster/);
    expect(de.contactForm.websterImageAlt).toMatch(/Webster/);
    expect(en.contactForm.websterImageAlt + de.contactForm.websterImageAlt).not.toMatch(/—|–/);
    // Arun (Dec 8): /webster/vision shows Webster's write-up where the button was, and no Talk to Webster button.
    expect(ui).not.toContain("`#${DISCUSS_FORM_ID}`");
    expect(ui).toContain('data-testid="webster-vision-writeup"');
    expect(ui).toContain("{t.home.assistants.webster.projectTitle}");
    expect(ui).toContain("{t.home.assistants.webster.projectIntro}");
    const start = ui.indexOf("{isWebster ? (\n                  <div className=\"mt-8 border-l-2");
    expect(start).toBeGreaterThan(0);
    const branch = ui.slice(start, ui.indexOf(") : (", start));
    expect(branch).toContain("webster-vision-writeup");
    expect(branch).not.toMatch(/<Link|<button|rounded-full/);
    // The other Project Vision pages keep the button, which opens /webster/vision.
    expect(ui).toContain("const websterHref = websterVisionHref(websterCode);");
    expect(ui).toContain('data-testid="discuss-webster"');
    expect(en.home.assistants.webster.projectIntro).toBe(
      "Considering a project? Talk to me. I'm Webster,\nyour free-of-charge Fulfilment Advisor.",
    );
    expect(de.home.assistants.webster.projectIntro).toBe(
      "Planen Sie ein Projekt? Sprechen Sie mit mir. Ich bin Webster,\nIhr kostenloser Fulfilment-Berater.",
    );
    expect(ui).not.toMatch(/\/webster\?call|WEBSTER_CALL_HREF|websterOneHref|websterProjectHref/);
    // The two pages stay in sync: one client, one form.
    expect(read("app/vision/page.tsx")).not.toContain('variant="webster"');
    expect(read("app/talisu/discuss/page.tsx")).not.toContain('variant="webster"');
    // The bot pages stay in place for later.
    expect(existsSync(resolve("app/webster/page.tsx"))).toBe(true);
    expect(existsSync(resolve("app/webster/project/page.tsx"))).toBe(true);
  });

  it("websterVisionHref keeps the FAST Code and the page has its own SEO card", async () => {
    const { websterVisionHref } = await import("../components/talisu/DiscussProjectClient");
    expect(websterVisionHref()).toBe("/webster/vision");
    expect(websterVisionHref("  ")).toBe("/webster/vision");
    expect(websterVisionHref("NS01")).toBe("/webster/vision?code=NS01");
    const seo = JSON.parse(read2("lib/seo/pages.json")).pages?.["/webster/vision"] ?? JSON.parse(read2("lib/seo/pages.json"))["/webster/vision"];
    expect(seo.noindex).toBe(true);
    expect(seo.image).toBe("/og/pages/webster-vision");
    for (const lang of ["en", "de"] as const) {
      expect(existsSync(resolve(`public/og/pages/webster-vision-${lang}.jpg`))).toBe(true);
      expect(seo[lang].title.length).toBeGreaterThan(10);
      expect(seo[lang].title + seo[lang].description).not.toMatch(/—|–/);
    }
  });
});

function read2(f: string) {
  return readFileSync(resolve(f), "utf8");
}
