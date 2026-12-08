import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(resolve(path), "utf8");

/**
 * Ralf, Dec 8: Aisha kept talking in the background after he left her page.
 * The call must end the moment the visitor leaves, and must never start
 * after they have left (the microphone prompt is asynchronous).
 */
describe("guide call ends when the visitor leaves the page", () => {
  const panel = read("components/talispros/GuideConversationPanel.tsx");

  it("ends the session when the page unmounts or is hidden", () => {
    expect(panel).toContain("endCallNow");
    expect(panel).toContain('window.addEventListener("pagehide"');
    expect(panel).toContain('window.removeEventListener("pagehide"');
    expect(panel).toContain("conversation.endSession()");
    // The unmount cleanup marks the page gone, then ends the call.
    const cleanup = panel.slice(panel.indexOf("alive.current = true;"));
    expect(cleanup.indexOf("alive.current = false;")).toBeGreaterThan(-1);
    expect(cleanup.indexOf("alive.current = false;")).toBeLessThan(cleanup.indexOf("endCallNow.current();", cleanup.indexOf("alive.current = false;")));
  });

  it("does not start a call after the page is gone", () => {
    const begin = panel.slice(panel.indexOf("const begin = async"), panel.indexOf("conversation.startSession({"));
    const mic = begin.indexOf("await openMicrophone()");
    const guard = begin.indexOf("if (!alive.current)");
    expect(mic).toBeGreaterThan(-1);
    expect(guard).toBeGreaterThan(mic);
    expect(begin.slice(guard)).toContain("releaseWarmMic()");
  });

  it("is shared by Aisha, Webster and Thorsten pages", () => {
    expect(read("components/talispros/GuideConversationPage.tsx")).toContain("<GuideConversationPanel");
  });
});
