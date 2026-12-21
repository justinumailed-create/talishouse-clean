import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { en } from "@/lib/i18n/dictionaries/en";
import { de } from "@/lib/i18n/dictionaries/de";
import { pinTebHrefsFromBooks } from "@/lib/talispros/mapsite-pin-teb";
import { bookIsShelfOnly, withBookShelfOnly } from "@/lib/talispros/mapsite-pin-ebooks";

const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

describe("PIN card buttons are display only, write-ups carry the actions (Arun, Dec 17)", () => {
  const popup = read("components/talispros/mapsite/MapSitePropertyPopup.tsx");

  it("removes the Upload a new eBook as PDF button below the four buttons", () => {
    expect(popup).not.toContain('data-testid="mapsite-pin-upload-ebook"');
    expect(popup).not.toContain("{p.uploadEbookPdf}");
  });

  it("makes filled buttons clickable links and keeps empty buttons non-clickable labels", () => {
    const start = popup.indexOf("function ResourceButton(");
    const body = popup.slice(start, popup.indexOf("interface MapSitePropertyPopupProps"));
    expect(body).toContain('data-pin-button-display="true"');
    expect(body).toContain('data-pin-button-link="true"');
    expect(body).toContain("<Link href={href}");
    expect(body).not.toContain("onClick");
    // Filled buttons render without the hover write-up.
    expect(popup).toContain("if (openHref) {");
    expect(popup).toContain("<ResourceButton key={resource.key} href={openHref} label={resource.label} />");
  });

  it("offers Upload a new eBook only while the PIN has no eBook; a filled TEB opens directly", () => {
    expect(popup).not.toContain('data-testid="pin-teb-open"');
    expect(popup).not.toContain('data-testid="pin-url-open"');
    expect(popup).toContain("? canUploadEbook && newEbookHref");
    expect(popup).toContain('data-testid="pin-teb-upload-ebook"');
    expect(popup).not.toContain("replaceThisEbook");
    expect(popup).not.toContain("addNewEbook");
  });

  it("keeps the write-up open while the pointer crosses to its links", () => {
    const explainer = read("components/talispros/mapsite/PinActionExplainer.tsx");
    expect(explainer).toContain("pin-action-bridge-");
    expect(explainer).toContain("links ? (");
  });

  it("puts Replace this eBook on the viewer for the owner, and Add a new eBook only when the PIN has no TEB", () => {
    const page = read("app/talisbooks/viewer/[slug]/page.tsx");
    expect(page).toContain("canManageMapSiteEbooks(book.fastCode)");
    expect(page).toContain("<EbookOwnerTebActions");
    expect(page).toContain("viewerPinHasTebEbook");
    expect(page).toContain("showAddNewEbook={!pinHasEbook}");
    const actions = read("components/talisbooks/viewer/EbookOwnerTebActions.tsx");
    expect(actions).toContain('href("replace")');
    expect(actions).toContain('href("add")');
    expect(actions).toContain("showAddNewEbook");
    expect(actions).toContain("ownerEbookUploadPath(fastCode, viewerPath)");
  });

  it("added eBooks never become a PIN's TEB", () => {
    expect(bookIsShelfOnly(withBookShelfOnly({ pinId: "p1" }))).toBe(true);
    const hrefs = pinTebHrefsFromBooks([
      { slug: "added", metadata: { pinId: "p1", shelfOnly: true } },
      { slug: "current", metadata: { pinId: "p1" } },
    ]);
    expect(hrefs.get("p1")).toBe("/talisbooks/viewer/current");
    expect(read("lib/talispros/main-pin-teb.ts")).toContain("!bookIsShelfOnly(book.metadata)");
    const pipeline = read("lib/talispros/ebook-generation-pipeline.ts");
    expect(pipeline).toContain('tebIntent === "add"');
    expect(pipeline).toContain('tebIntent === "replace"');
  });

  it("has EN and DE copy without em dashes", () => {
    expect(en.mapsite.popup.uploadNewEbook).toBe("Upload a new eBook");
    expect(en.mapsite.popup.openEbook).toBe("Open eBook");
    expect(en.ebookUpload.replaceThisEbook).toBe("Replace this eBook");
    expect(en.ebookUpload.addNewEbook).toBe("Add a new eBook");
    for (const value of [
      de.mapsite.popup.uploadNewEbook,
      de.mapsite.popup.openEbook,
      de.mapsite.popup.openLink,
      de.mapsite.popup.addToPin,
      de.ebookUpload.replaceThisEbook,
      de.ebookUpload.addNewEbook,
    ]) {
      expect(value).toBeTruthy();
      expect(value).not.toContain("\u2014");
    }
  });
});
