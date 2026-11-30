import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("ebook spread gutter", () => {
  const css = readFileSync("app/globals.css", "utf8");

  it("keeps the book width and drops the white fold line on centerfold spreads (#85)", () => {
    expect(css).toContain("width: min(100cqw, calc(100cqh * var(--book-spread-aspect)));");
    expect(css).not.toMatch(/\.talisbooks-viewer-book__gutter::after \{[\s\S]*?width: 8px;[\s\S]*?background: #ffffff;/);
    expect(css).toMatch(/:has\(\.talisbooks-viewer-page--spread-mat\) \.talisbooks-viewer-book__gutter::after \{\s*content: none;/);
    expect(css).toContain(".talisbooks-viewer-book__spread");
    expect(css).toContain("grid-template-columns: 1fr 1fr;");
  });
});
