import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { de } from "../lib/i18n/dictionaries/de";
import { en } from "../lib/i18n/dictionaries/en";

const read = (path: string) => readFileSync(resolve(path), "utf8");

describe("homepage Aisha and Webster", () => {
  it("uses the short bubbles and opens the guide pages without a call", () => {
    expect(en.home.assistants.aisha.homeBubble).toBe(
      "New here? I'm Aisha. I can help make in-house advertising revenue producing. Ask me how.",
    );
    expect(de.home.assistants.aisha.homeBubble).toBe(
      "Neu hier? Ich bin Aisha. Ich kann helfen, hauseigene Werbung umsatzbringend zu machen. Fragen Sie mich, wie.",
    );
    expect(en.home.assistants.webster.projectIntro).toBe(
      "Considering a project? Talk to me. I'm Webster,\nyour free-of-charge Fulfilment Advisor.",
    );
    expect(de.home.assistants.webster.projectIntro).toBe(
      "Planen Sie ein Projekt? Sprechen Sie mit mir. Ich bin Webster,\nIhr kostenloser Fulfilment-Berater.",
    );
    const pair = read("components/talispros/HomeAgentPair.tsx");
    expect(pair).toContain('href="/aisha"');
    expect(pair).not.toContain('href="/webster/project"');
    expect(pair).toContain('channel="webster-callback"');
    expect(pair).toContain("webster.requestCallback");
    expect(pair).toContain("TALISU_DISCUSS_PATH");
    expect(pair).toContain("${testId}-learn-more");
    expect(pair).toContain("t.home.learnMore");
    expect(pair).toContain('callHref="/aisha?call=1"');
    expect(pair).not.toContain("/webster/project?call=1");
    expect(pair).toContain("aisha.homeBubble");
    expect(pair).toContain("webster.projectIntro");
    expect(`${en.home.assistants.aisha.homeBubble} ${de.home.assistants.aisha.homeBubble}`).not.toMatch(
      /[—–]/,
    );
    const gate = read("components/talispros/TalisprosGatePage.tsx");
    expect(gate).not.toContain("readOwnerSessionFastCodes");
    expect(gate).not.toContain("AishaConvaiWidget");
    expect(read("components/talispros/TalisprosHomeGate.tsx")).toContain("<HomeAgentPair");
    expect(read("components/talispros/TalisprosHomeShowcase.tsx")).not.toContain("HomeAgentPair");
    const aisha = read("app/aisha/page.tsx");
    expect(aisha).not.toContain("aisha-registrar-pitch");
    expect(aisha).not.toContain("intro=");
  });
});

describe("Webster call back and Home Market Contact Us (Ralf, launch checklist)", () => {
  it("shows a request-a-call-back button for Webster and a Contact Us box on Home Market", () => {
    expect(en.home.assistants.webster.requestCallback).toBe("Request a call back");
    expect(de.home.assistants.webster.requestCallback).toBeTruthy();
    expect(en.homeMarket.contactUs).toBe("Contact Us");
    const market = read("components/talispros/home-market/HomeMarketPage.tsx");
    expect(market).toContain('href="/contact"');
    expect(market).not.toContain('channel="contact-us"');
    expect(market).not.toContain("RequestContactForm");
    const api = read("app/api/ownership-contact/route.ts");
    expect(api).toContain("requestContactChannel");
  });
});

describe("Home Market: Build Mapsite (Ralf, Dec 3)", () => {
  it("is titled Build Mapsite with the start lines above the map", () => {
    expect(en.homeMarket.title).toBe("Build Mapsite");
    expect(en.homeMarket.enterAddress).toBe("enter address top of map to get started");
    expect(en.homeMarket.proposeWithoutRegistering).toBe("Propose a project without registering first");
    const page = read("components/talispros/home-market/HomeMarketPage.tsx");
    expect(page.indexOf("t.enterAddress")).toBeLessThan(page.indexOf("t.proposeWithoutRegistering"));
    expect(read("lib/seo/pages.json")).toContain('"title": "Build Mapsite | Tsplits™"');
  });
});

describe("Contact Us page", () => {
  it("renders the contact form on /contact and redirects /contact-us there", () => {
    expect(en.contactPage.title).toBe("Contact Us");
    expect(de.contactPage.title).toBe("Kontakt");
    const page = read("app/contact/page.tsx");
    expect(page).toContain('pageMetadata("/contact")');
    expect(page).toContain('channel="contact-us"');
    expect(page).toContain("RequestContactForm");
    expect(read("app/contact-us/page.tsx")).toContain('redirect("/contact")');
  });

  it("uses Tsplits chrome only: TalisUChrome, no Talishouse storefront header or footer", () => {
    expect(read("app/contact/layout.tsx")).toContain("TalisUChrome");
    expect(read("app/contact/page.tsx")).toContain("RequestContactForm");
    const shell = read("components/RootShell.tsx");
    expect(shell).toMatch(/isEmbed[\s\S]*pathname === "\/contact"/);
    expect(shell).toMatch(/isEmbed[\s\S]*pathname === "\/contact-us"/);
  });
});
