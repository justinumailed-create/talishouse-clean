import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TalisBooksViewerPlaybackRail } from "../components/talisbooks/viewer/TalisBooksViewerRails";
import { LocaleProvider } from "../lib/i18n/client";
import { de } from "../lib/i18n/dictionaries/de";
import { en } from "../lib/i18n/dictionaries/en";

function readSource(relativePath: string) {
  return readFileSync(resolve(relativePath), "utf8");
}

function renderRail(locale: "en" | "de") {
  return renderToStaticMarkup(
    <LocaleProvider locale={locale}>
      <TalisBooksViewerPlaybackRail
        viewMode="spread"
        onViewModeChange={() => {}}
        onToggleStageLandscape={() => {}}
      />
    </LocaleProvider>,
  );
}

describe("Talisbooks™ viewer autoplay removal", () => {
  it("does not render Play, Pause, or interval controls in English or German", () => {
    const english = renderRail("en");
    const german = renderRail("de");

    for (const html of [english, german]) {
      expect(html).not.toContain("talisbooks-viewer__rail-btn--play");
      expect(html).not.toContain("talisbooks-viewer__seconds");
      expect(html).not.toContain("talisbooks-viewer__seconds-btn");
      expect(html).not.toMatch(/>Play</);
      expect(html).not.toMatch(/>Pause</);
      expect(html).not.toContain("4.5s");
      expect(html).not.toContain("8s");
      expect(html).not.toContain("2.8s");
    }

    expect(english).not.toContain(en.viewer.play);
    expect(english).not.toContain(en.viewer.pause);
    expect(english).not.toContain(en.viewer.flipSpeed);
    expect(english).not.toContain(en.viewer.playback);
    expect(german).not.toContain(de.viewer.play);
    expect(german).not.toContain(de.viewer.pause);
    expect(german).not.toContain(de.viewer.flipSpeed);
    expect(german).not.toContain(de.viewer.playback);
  });

  it("keeps spread, single-page, and landscape controls on the shared rail", () => {
    const english = renderRail("en");
    const german = renderRail("de");

    expect(english).toContain(`aria-label="${en.viewer.spreadView}"`);
    expect(english).toContain(`aria-label="${en.viewer.singlePage}"`);
    expect(english).toContain(`aria-label="${en.viewer.toLandscapeAria}"`);
    expect(english).toContain(`aria-label="${en.viewer.viewMode}"`);

    expect(german).toContain(`aria-label="${de.viewer.spreadView}"`);
    expect(german).toContain(`aria-label="${de.viewer.singlePage}"`);
    expect(german).toContain(`aria-label="${de.viewer.toLandscapeAria}"`);
    expect(german).toContain(`aria-label="${de.viewer.viewMode}"`);
  });

  it("keeps manual previous and next page controls on the stage", () => {
    const stage = readSource("components/talisbooks/viewer/TalisBooksViewerStage.tsx");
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
    const shell = readSource("components/talisbooks/viewer/TalisBooksViewerShell.tsx");
    const hook = readSource("lib/talisbooks/viewer/use-auto-page-turn.ts");
    const controls = readSource(
      "components/talisbooks/viewer/TalisBooksViewerControls.tsx",
    );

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
