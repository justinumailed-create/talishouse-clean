import { describe, expect, it } from "vitest";
import { en } from "../lib/i18n/dictionaries/en";
import { readFileSync, existsSync, statSync } from "node:fs";
import { resolve } from "node:path";
import {
  HOME_OWNERSHIP_BANNER_TITLE,
  HOME_OWNERSHIP_BG_MP4,
  HOME_OWNERSHIP_BG_MP4_720,
  HOME_OWNERSHIP_BG_MP4_1080,
  HOME_OWNERSHIP_BG_SRC,
  HOME_OWNERSHIP_STRUCTURES_TAGLINE,
} from "../lib/talispros/ownership-models";

describe("homepage mountain looping motion", () => {
  it("ships a muted looping MP4 under public/assets as the primary motion asset", () => {
    expect(HOME_OWNERSHIP_BG_SRC).toBe("/assets/home-ownership-bg-poster.jpg");
    expect(HOME_OWNERSHIP_BG_MP4_720).toBe("/assets/home-ownership-bg-720.mp4");
    expect(HOME_OWNERSHIP_BG_MP4_1080).toBe("/assets/home-ownership-bg-1080.mp4");
    expect(HOME_OWNERSHIP_BG_MP4).toBe(HOME_OWNERSHIP_BG_MP4_1080);

    const mp4_1080 = resolve("public/assets/home-ownership-bg-1080.mp4");
    const mp4_720 = resolve("public/assets/home-ownership-bg-720.mp4");
    expect(existsSync(mp4_1080)).toBe(true);
    expect(existsSync(mp4_720)).toBe(true);
    expect(statSync(mp4_1080).size).toBeGreaterThan(1_000_000);
    expect(statSync(mp4_1080).size).toBeLessThan(4 * 1024 * 1024);
    expect(statSync(mp4_720).size).toBeGreaterThan(400_000);
    expect(statSync(mp4_720).size).toBeLessThan(2 * 1024 * 1024);
    expect(statSync(resolve("public/assets/home-ownership-bg-poster.jpg")).size).toBeGreaterThan(
      0,
    );
    expect(statSync(resolve("public/assets/home-ownership-bg-poster.jpg")).size).toBeLessThan(
      120_000,
    );
  });

  it("wires the MP4 video into the upper panel and the JPG for reduced motion", () => {
    const showcase = readFileSync(
      resolve("components/talispros/TalisprosHomeShowcase.tsx"),
      "utf8",
    );
    expect(showcase).toContain("HomeMountainMotion");
    expect(showcase).toContain("home-pins-cta");

    const motion = readFileSync(
      resolve("components/talispros/HomeMountainMotion.tsx"),
      "utf8",
    );
    expect(motion).toContain("HOME_OWNERSHIP_BG_MP4_720");
    expect(motion).toContain("HOME_OWNERSHIP_BG_MP4_1080");
    expect(motion).toContain("<video");
    expect(motion).toContain("<source");
    expect(motion).toContain('media="(max-width: 767px)"');
    expect(motion).toContain("autoPlay");
    expect(motion).toContain("muted");
    expect(motion).toContain("loop");
    expect(motion).toContain("playsInline");
    expect(motion).toContain('preload="none"');
    expect(motion).toContain("requestIdleCallback");
    expect(motion).toContain("prefers-reduced-motion");
    expect(motion).toContain("object-cover");
    expect(motion).toContain("motion-reduce:hidden");
    expect(motion).toContain("HOME_OWNERSHIP_BG_SRC");
    expect(motion).toContain("motion-reduce:block");
    expect(motion).toContain("poster={HOME_OWNERSHIP_BG_SRC}");
  });

  it("keeps Fulfilment Options for the blue nav and PINs plus Subscribe under the mountain", () => {
    expect(HOME_OWNERSHIP_BANNER_TITLE).toBe(
      "Industry Adjacent Fulfilment Options",
    );
    expect(HOME_OWNERSHIP_STRUCTURES_TAGLINE).toBe(
      "Explore Transaction Structures",
    );
    const showcase = readFileSync(
      resolve("components/talispros/TalisprosHomeShowcase.tsx"),
      "utf8",
    );
    expect(showcase).toContain("t.home.pinsCta");
    expect(showcase).toContain("t.home.subscribeCta");
    expect(en.home.structuresTagline).toBe(HOME_OWNERSHIP_STRUCTURES_TAGLINE);
    expect(showcase).not.toContain("HOME_OWNERSHIP_BANNER_TITLE");
    expect(showcase).toContain("HomeMountainMotion");
  });
});
