import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { de } from "../lib/i18n/dictionaries/de";
import { en } from "../lib/i18n/dictionaries/en";
import { indexablePageRoutes } from "../lib/seo/indexable-routes";
import { AISHA_HOMEPAGE_AGENT_ID, AISHA_MAPSITE_AGENT_ID } from "../lib/talispros/aisha-mapsite-agent";
import {
  ASSISTANT_PERSONAS,
  THORSTEN_GUIDE_AGENT_ID,
  WEBSTER_GUIDE_AGENT_ID,
} from "../lib/talispros/assistant-personas";
import {
  GUIDE_CONVERSATION_PATHS,
  isStandaloneGuidePath,
} from "../lib/talispros/guide-pages";

const read = (path: string) => readFileSync(resolve(path), "utf8");

describe("unlisted Webster and Thorsten guide pages", () => {
  it("uses their own agents and the shared conversation layout", () => {
    expect(WEBSTER_GUIDE_AGENT_ID).toBe("agent_0701m7kv74mnf12btd49nv64t3cg");
    expect(THORSTEN_GUIDE_AGENT_ID).toBe("agent_6201m7kv77zrebbvf0zj11cnrwt0");
    expect(ASSISTANT_PERSONAS.webster.agentId).toBe(WEBSTER_GUIDE_AGENT_ID);
    expect(ASSISTANT_PERSONAS.thorsten.agentId).toBe(THORSTEN_GUIDE_AGENT_ID);
    expect(ASSISTANT_PERSONAS.webster.portraitSrc).toBe("/talisu/webster-banker-v4-light.jpg");
    expect(ASSISTANT_PERSONAS.webster.portraitSrcSmall).toBe("/talisu/webster-banker-v4-dark.jpg");
    expect(ASSISTANT_PERSONAS.thorsten.portraitSrc).toBe("/talisu/thorsten-p-v4.jpg");
    expect(ASSISTANT_PERSONAS.aisha.agentId).toBe(AISHA_HOMEPAGE_AGENT_ID);

    const layout = read("components/talispros/GuideConversationPage.tsx");
    expect(layout).toContain("<GuideConversationPanel");
    expect(layout).toContain("talkLabel={talkLabel}");
    expect(layout).not.toContain("autoStart");
    expect(layout).not.toContain('embed="inline"');
    expect(layout).not.toContain("placement=");

    for (const [id, agentId] of [
      ["webster", WEBSTER_GUIDE_AGENT_ID],
      ["thorsten", THORSTEN_GUIDE_AGENT_ID],
    ] as const) {
      const page = read(`app/${id}/page.tsx`);
      expect(page).toContain("<GuideConversationPage");
      expect(page).toContain(`ASSISTANT_PERSONAS.${id}`);
      if (id === "thorsten") {
        expect(page).toContain('imagePosition="center center"');
        expect(page).not.toContain('imageFit="contain"');
      }
      expect(page).toContain("guideDynamicVariables(query.code)");
      expect(page).toContain("noindex: true");
      expect(page).not.toContain("<AishaConvaiWidget");
      expect(page).not.toContain(AISHA_HOMEPAGE_AGENT_ID);
      expect(page).not.toContain(AISHA_MAPSITE_AGENT_ID);
      expect(page).not.toContain(agentId === WEBSTER_GUIDE_AGENT_ID ? THORSTEN_GUIDE_AGENT_ID : WEBSTER_GUIDE_AGENT_ID);
    }
  });

  it("stays out of the nav, footer, and sitemap", () => {
    const linked = [
      "components/Header.tsx",
      "components/Footer.tsx",
      "components/talisu/TalisUMktsHeader.tsx",
      "components/talispros/TalisprosFooter.tsx",
    ].map(read).join("\n");
    expect(linked).not.toContain("/webster");
    expect(linked).not.toContain("/thorsten");
    const routes = indexablePageRoutes();
    expect(routes).not.toContain("/webster");
    expect(routes).not.toContain("/thorsten");
    expect(routes).not.toContain("/talispros/webster");
    expect(routes).not.toContain("/talispros/thorsten");
    expect(GUIDE_CONVERSATION_PATHS).toContain("/webster");
    expect(GUIDE_CONVERSATION_PATHS).toContain("/webster/project");
    expect(GUIDE_CONVERSATION_PATHS).toContain("/thorsten");
    const project = read("app/webster/project/page.tsx");
    expect(project).toContain("WEBSTER_PROJECT_AGENT_ID");
    expect(project).toContain("guideDynamicVariables(query.code)");
    expect(project).toContain("noindex: true");
    expect(project).not.toContain("agent_0701m7kv74mnf12btd49nv64t3cg");
    const redirects = read("next.config.ts");
    expect(redirects).toContain('source: "/talispros/webster"');
    expect(redirects).toContain('destination: "/webster"');
    expect(redirects).toContain('source: "/talispros/thorsten"');
    expect(redirects).toContain('destination: "/thorsten"');
    expect(redirects).toContain("statusCode: 301");
    expect(read("components/talispros/TalisprosLayoutClient.tsx")).toContain("isGuideConversationPath");
  });

  it("keeps the one-tap bot pages standalone, with no links back into the site", () => {
    expect(isStandaloneGuidePath("/aisha")).toBe(true);
    expect(isStandaloneGuidePath("/webster")).toBe(true);
    expect(isStandaloneGuidePath("/webster/project")).toBe(true);
    expect(isStandaloneGuidePath("/thorsten")).toBe(true);
    expect(isStandaloneGuidePath("/")).toBe(false);
    const layout = read("components/talispros/GuideConversationPage.tsx");
    expect(layout).toContain('data-testid="guide-brand"');
    expect(layout).toContain("<LanguageSwitch englishOnly />");
    expect(layout).toContain('<LocaleProvider locale="en">');
    expect(layout).not.toContain("<Link");
    expect(layout).not.toContain("LegalLinks");
    expect(layout).not.toContain("/terms");
    expect(layout).not.toContain("/privacy");
    expect(layout).toContain("linkSite={false}");
    for (const page of [
      "app/aisha/page.tsx",
      "app/webster/page.tsx",
      "app/webster/project/page.tsx",
      "app/thorsten/page.tsx",
    ]) {
      expect(read(page)).toContain('getDictionary("en")');
    }
    expect(en.nav.tagline).toBe("Industry Adjacent Mapsites and Markets");
    expect(de.nav.tagline).toBe("Branchennahe Mapsites und Märkte");
    expect(en.nav.tagline).not.toMatch(/—|Kyptronix|TODO/);
    expect(de.nav.tagline).not.toMatch(/—|Kyptronix|TODO/);
  });

  it("uses short English and German headings without a trademark on the guide name", () => {
    expect(en.home.assistants.webster.title).toBe("Webster, Tsplits Guide");
    expect(de.home.assistants.webster.title).toBe("Webster, Tsplits-Guide");
    expect(en.home.assistants.webster.panelTitle).toBe("Webster, Fulfilment Advisor");
    expect(de.home.assistants.webster.panelTitle).toBe("Webster, Fulfilment-Berater");
    expect(en.home.assistants.aisha.panelTitle).toBe("Aisha C., AMBA");
    expect(en.home.assistants.thorsten.title).toBe("Thorsten, Tsplits Guide");
    expect(de.home.assistants.thorsten.title).toBe("Thorsten, Tsplits-Guide");
    for (const copy of [
      en.home.assistants.webster,
      en.home.assistants.thorsten,
      de.home.assistants.webster,
      de.home.assistants.thorsten,
    ]) {
      const text = Object.values(copy).join(" ");
      expect(text).not.toMatch(/—|Mapsite™|FAST Code™/);
    }
    expect(read("lib/talispros/guide-mapsite.ts")).toContain("aishaMapsiteDynamicVariables");
    expect(read("lib/talispros/guide-mapsite.ts")).toContain("if (!fast) return undefined");
  });
});
