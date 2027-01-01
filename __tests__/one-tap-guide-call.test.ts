import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { de } from "../lib/i18n/dictionaries/de";
import { en } from "../lib/i18n/dictionaries/en";
import { parseGuideCallPreview } from "../lib/talispros/guide-call-preview";
import { AISHA_HOMEPAGE_AGENT_ID } from "../lib/talispros/aisha-mapsite-agent";
import {
  ASSISTANT_PERSONAS,
  THORSTEN_GUIDE_AGENT_ID,
  WEBSTER_GUIDE_AGENT_ID,
} from "../lib/talispros/assistant-personas";
import { WEBSTER_PROJECT_AGENT_ID } from "../lib/talispros/webster-project";

const read = (path: string) => readFileSync(resolve(path), "utf8");

describe("one-tap guide call pages", () => {
  it("shows Talk to Aisha, Webster, and Thorsten in English and German", () => {
    expect(en.home.conversation.talkToAisha).toBe("Talk to Aisha");
    expect(en.home.conversation.talkToWebster).toBe("Talk to Webster");
    expect(en.home.conversation.talkToThorsten).toBe("Talk to Thorsten");
    expect(de.home.conversation.talkToAisha).toBe("Mit Aisha sprechen");
    expect(de.home.conversation.talkToWebster).toBe("Mit Webster sprechen");
    expect(de.home.conversation.talkToThorsten).toBe("Mit Thorsten sprechen");
    expect(en.home.conversation.tryAgain).toBe("Try again");
    expect(de.home.conversation.tryAgain).toBe("Erneut versuchen");
    const copy = [
      en.home.conversation.talkToAisha,
      en.home.conversation.talkToWebster,
      en.home.conversation.talkToThorsten,
      en.home.conversation.micBlocked,
      en.home.conversation.tryAgain,
      en.home.conversation.connecting,
      en.home.conversation.endCall,
      de.home.conversation.talkToAisha,
      de.home.conversation.talkToWebster,
      de.home.conversation.talkToThorsten,
      de.home.conversation.micBlocked,
      de.home.conversation.tryAgain,
      de.home.conversation.connecting,
      de.home.conversation.endCall,
    ].join(" ");
    expect(copy).not.toMatch(/[—–]/);
    expect(copy).not.toMatch(/TODO|FIXME|lorem|placeholder|Start a call/i);
  });

  it("reuses the existing agents and starts only from the tap", () => {
    expect(ASSISTANT_PERSONAS.aisha.agentId).toBe(AISHA_HOMEPAGE_AGENT_ID);
    expect(ASSISTANT_PERSONAS.webster.agentId).toBe(WEBSTER_GUIDE_AGENT_ID);
    expect(ASSISTANT_PERSONAS.thorsten.agentId).toBe(THORSTEN_GUIDE_AGENT_ID);

    const aisha = read("app/aisha/page.tsx");
    const webster = read("app/webster/page.tsx");
    const thorsten = read("app/thorsten/page.tsx");
    const project = read("app/webster/project/page.tsx");
    expect(aisha).toContain("talkToAisha");
    expect(aisha).toContain("ASSISTANT_PERSONAS.aisha");
    expect(aisha).toContain("generateMetadata");
    expect(aisha).toContain('path: "/aisha"');
    expect(webster).toContain("talkToWebster");
    expect(thorsten).toContain("talkToThorsten");
    expect(project).toContain("WEBSTER_PROJECT_AGENT_ID");
    expect(project).toContain("talkToWebster");

    const panel = read("components/talispros/GuideConversationPanel.tsx");
    expect(panel).toContain("talkLabel");
    expect(panel).toContain("unlockCallAudio()");
    expect(panel).toContain("await openMicrophone()");
    expect(panel).toContain("conversation.startSession({");
    expect(panel).toContain("if (preview) return;");
    expect(panel).not.toContain("autoStart");
    expect(panel).toContain("copy.endCall");
    expect(panel).toContain("copy.connecting");
    expect(panel).toContain("copy.micBlocked");
    expect(panel).toContain("copy.tryAgain");
    expect(panel).toContain("rounded-md");
    expect(panel).toContain("bg-[#046bd9]");
    expect(panel).not.toContain("Start a call");

    const layout = read("components/talispros/GuideConversationPage.tsx");
    expect(layout).toContain("Tsplits™");
    expect(layout).toContain("LanguageSwitch");
    expect(layout).toContain("englishOnly");
    expect(layout).toContain("bg-[#046bd9]");
    expect(layout).not.toContain("Start a call");
    expect(layout).not.toContain('href="/"');
    expect(layout).not.toContain("LegalLinks");
    expect(layout).toContain("linkSite={false}");
  });

  it("keeps visual preview states from starting a conversation", () => {
    expect(parseGuideCallPreview("connecting")).toBe("connecting");
    expect(parseGuideCallPreview("live")).toBe("live");
    expect(parseGuideCallPreview("mic")).toBe("mic");
    expect(parseGuideCallPreview("1")).toBeNull();
    expect(parseGuideCallPreview(undefined)).toBeNull();
    const panel = read("components/talispros/GuideConversationPanel.tsx");
    const begin = panel.slice(panel.indexOf("const begin = async"), panel.indexOf("conversation.startSession({"));
    expect(begin).toContain("if (preview) return;");
  });
});
