import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { en } from "@/lib/i18n/dictionaries/en";
import { de } from "@/lib/i18n/dictionaries/de";

const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

const BRACKETED_EXTENSION = /\(\s*\.(pptx|key|pdf)\s*\)|\[\s*\.(pptx|key|pdf)\s*\]/i;

describe("TalisBooks viewer header actions sit beside the headline", () => {
  const shell = read("components/talisbooks/viewer/TalisBooksViewerShell.tsx");
  const owner = read("components/talisbooks/viewer/EbookOwnerTebActions.tsx");
  const platforms = read("components/talisbooks/viewer/EbookPlatformLinks.tsx");
  const home = read("components/talisu/TransactionStructurePicker.tsx");
  const css = read("app/globals.css");
  const viewerPage = read("lib/talisbooks/viewer/open-viewer.tsx");

  it("places the five eBook actions in the headline row on every Mapsite viewer", () => {
    expect(shell).toContain('data-testid="ebook-viewer-headline-row"');
    expect(shell).toContain("talisbooks-viewer__headline-row");
    expect(shell).toContain('data-testid="ebook-viewer-header-actions"');
    expect(shell).toContain("talisbooks-viewer__ebook-btn-row");
    expect(shell).toContain("talisbooks-viewer__header-actions--ebook");
    expect(shell).toContain('variant="viewer"');
    expect(shell).toContain("buttonsOnly");
    expect(shell.indexOf("talisbooks-viewer__heading")).toBeLessThan(
      shell.indexOf("ebook-viewer-header-actions"),
    );
    expect(shell.indexOf("ebook-viewer-header-actions")).toBeLessThan(
      shell.indexOf("talisbooks-viewer__layout"),
    );
    expect(viewerPage).toContain("<TalisBooksViewerShell");
    expect(viewerPage).toContain("<EbookOwnerTebActions");
    expect(css).toMatch(
      /\.talisbooks-viewer__headline-row\s*\{[\s\S]*?display:\s*flex;[\s\S]*?flex-wrap:\s*wrap;/,
    );
    expect(shell).toContain("talisbooks-viewer__ebook-btn-row");
    expect(css).toContain(".talisbooks-viewer__ebook-btn-row");
    expect(owner).toContain("showAddNewEbook");
    expect(viewerPage).toContain("showAddNewEbook={!pinHasEbook}");
  });

  it("reuses the Homepage brushed-metal shiny button finish", () => {
    expect(home).toContain(
      "linear-gradient(155deg, #f4f4f4 0%, #d8d8d8 16%, #a8a8a8 38%, #ececec 52%, #b5b5b5 72%, #cfcfcf 88%, #9e9e9e 100%)",
    );
    expect(home).toContain("from-white/35 via-transparent to-black/20");
    expect(css).toContain(".talisbooks-viewer__shiny-btn");
    expect(css).toContain(
      "linear-gradient(155deg, #f4f4f4 0%, #d8d8d8 16%, #a8a8a8 38%, #ececec 52%, #b5b5b5 72%, #cfcfcf 88%, #9e9e9e 100%)",
    );
    expect(css).toContain("rgba(255, 255, 255, 0.35)");
    expect(owner).toContain("talisbooks-viewer__shiny-btn");
    expect(platforms).toContain("talisbooks-viewer__shiny-btn");
    expect(platforms).toContain('variant?: "default" | "viewer"');
  });

  it("gives every viewer action button the same box size", () => {
    const shiny = css.slice(css.indexOf(".talisbooks-viewer__shiny-btn {"));
    const block = shiny.slice(0, shiny.indexOf("\n}"));
    expect(block).toMatch(/width:\s*10\.35rem/);
    expect(block).toMatch(/min-width:\s*10\.35rem/);
    expect(block).toMatch(/max-width:\s*10\.35rem/);
    expect(block).toMatch(/height:\s*2\.75rem/);
    expect(block).toMatch(/min-height:\s*2\.75rem/);
    expect(block).toMatch(/max-height:\s*2\.75rem/);
    expect(owner).toContain('className={cls}');
    expect(owner).toContain('const cls = "talisbooks-viewer__shiny-btn"');
    expect(platforms).toContain('const buttonClass = viewer');
    expect(platforms).toContain('"talisbooks-viewer__shiny-btn"');
  });

  it("keeps English and German viewer labels free of bracketed file extensions", () => {
    expect(en.ebookUpload.replaceThisEbook).toBe("Replace this eBook");
    expect(en.ebookUpload.addNewEbook).toBe("Add a new eBook");
    expect(en.demo.downloadMenuPptx).toBe("Microsoft PowerPoint");
    expect(en.demo.downloadMenuKeynote).toBe("Apple Keynote");
    expect(en.demo.downloadMenuSlides).toBe("Google Slides");
    expect(de.ebookUpload.replaceThisEbook).toBe("Dieses eBook ersetzen");
    expect(de.ebookUpload.addNewEbook).toBe("Neues eBook hinzufügen");
    expect(de.demo.downloadMenuPptx).toBe("Microsoft PowerPoint");
    expect(de.demo.downloadMenuKeynote).toBe("Apple Keynote");
    expect(de.demo.downloadMenuSlides).toBe("Google Slides");

    for (const value of [
      en.ebookUpload.replaceThisEbook,
      en.ebookUpload.addNewEbook,
      en.demo.downloadMenuPptx,
      en.demo.downloadMenuKeynote,
      en.demo.downloadMenuSlides,
      de.ebookUpload.replaceThisEbook,
      de.ebookUpload.addNewEbook,
      de.demo.downloadMenuPptx,
      de.demo.downloadMenuKeynote,
      de.demo.downloadMenuSlides,
    ]) {
      expect(value).not.toMatch(BRACKETED_EXTENSION);
      expect(value).not.toContain("(");
      expect(value).not.toContain(")");
      expect(value).not.toContain("[");
      expect(value).not.toContain("]");
      expect(value).not.toContain("\u2014");
    }
  });
});
