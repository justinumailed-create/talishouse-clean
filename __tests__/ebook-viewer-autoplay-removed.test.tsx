import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { de } from "../lib/i18n/dictionaries/de";
import { en } from "../lib/i18n/dictionaries/en";

function readSource(relativePath: string) {
  return readFileSync(resolve(relativePath), "utf8");
}

describe("Talisbooks™ viewer autoplay removal", () => {
  const shell = readSource("components/talisbooks/viewer/TalisBooksViewerShell.tsx");
  const stage = readSource("components/talisbooks/viewer/TalisBooksViewerStage.tsx");
  const controls = readSource(
    "components/talisbooks/viewer/TalisBooksViewerControls.tsx",
  );

  it("does not render Play, Pause, or interval controls", () => {
    for (const source of [shell, stage, controls]) {
      expect(source).not.toContain("talisbooks-viewer__rail-btn--play");
      expect(source).not.toContain("talisbooks-viewer__seconds");
      expect(source).not.toContain("talisbooks-viewer__seconds-btn");
      expect(source).not.toContain("onToggleAutoplay");
      expect(source).not.toMatch(/>Play</);
      expect(source).not.toMatch(/>Pause</);
    }

    expect(shell).not.toContain(en.viewer.play);
    expect(shell).not.toContain(en.viewer.pause);
    expect(shell).not.toContain(en.viewer.flipSpeed);
    expect(shell).not.toContain("tv.play");
    expect(shell).not.toContain("tv.pause");
  });

  it("does not render spread or single-page toggle buttons", () => {
    expect(shell).not.toContain("TalisBooksViewerPlaybackRail");
    expect(shell).not.toContain("tv.spreadView");
    expect(shell).not.toContain("tv.singlePage");
    expect(shell).not.toContain("tv.viewMode");
    expect(controls).not.toContain("Single");
    expect(controls).not.toContain("Spread");
    expect(controls).not.toContain("onViewModeChange");
    expect(en.viewer.spreadView).toBe("Spread view");
    expect(en.viewer.singlePage).toBe("Single page");
    expect(de.viewer.spreadView).toBe("Doppelseitenansicht");
    expect(de.viewer.singlePage).toBe("Einzelseitenansicht");
  });

  it("keeps manual previous and next page controls on the stage", () => {
    expect(stage).toContain("aria-label={tv.previousPage}");
    expect(stage).toContain("aria-label={tv.nextPage}");
    expect(stage).toContain("onRequestNext");
    expect(stage).toContain("onRequestPrevious");
    expect(en.viewer.previousPage).toBe("Previous page");
    expect(en.viewer.nextPage).toBe("Next page");
    expect(de.viewer.previousPage).toBe("Vorherige Seite");
    expect(de.viewer.nextPage).toBe("Nächste Seite");
  });

  it("drops autoplay timers and handlers from the shared viewer shell", () => {
    const hook = readSource("lib/talisbooks/viewer/use-auto-page-turn.ts");

    expect(shell).not.toContain("autoPlaying");
    expect(shell).not.toContain("setAutoPlaying");
    expect(shell).not.toContain("handleToggleAutoplay");
    expect(shell).not.toContain("setIntervalMs");
    expect(shell).toContain("goNext");
    expect(shell).toContain("goPrevious");
    expect(shell).toContain("handleNext");
    expect(shell).toContain("handlePrevious");

    expect(hook).not.toContain("setInterval");
    expect(hook).not.toContain("autoPlaying");
    expect(hook).not.toContain("shouldAutoAdvance");
    expect(hook).toContain("goNext");
    expect(hook).toContain("goPrevious");

    expect(controls).not.toContain("onToggleAutoplay");
    expect(controls).not.toContain("Play");
    expect(controls).not.toContain("Pause");
    expect(controls).toContain('aria-label="Previous page"');
    expect(controls).toContain('aria-label="Next page"');
  });
});
