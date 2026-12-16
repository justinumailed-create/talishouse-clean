import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { en } from "@/lib/i18n/dictionaries/en";
import { de } from "@/lib/i18n/dictionaries/de";
import {
  isOwnerEbookUploadMode,
  ownerEbookCreatePath,
  ownerEbookUploadPath,
  ownerPinEbookCreatePath,
} from "@/lib/talispros/owner-ebook-routes";

const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

describe("Create eBook page in upload mode (Arun, Dec 16)", () => {
  it("opens the Mapsite PDF upload entry points in upload mode, for main and extra PINs", () => {
    expect(ownerEbookUploadPath("DC06", "/map/dc06?pin=main")).toBe(
      "/talispros/mapsites/dc06/ebooks/new?back=%2Fmap%2Fdc06%3Fpin%3Dmain&mode=upload",
    );
    expect(ownerPinEbookCreatePath("DC06", "pin-2", "/map/dc06")).toBe(
      "/talispros/mapsites/dc06/ebooks/new?back=%2Fmap%2Fdc06&pin=pin-2&mode=upload",
    );
    // The Ebook Editor's own "Create new" keeps the full builder.
    expect(ownerEbookCreatePath("DC06", "/map/dc06")).toBe(
      "/talispros/mapsites/dc06/ebooks/new?back=%2Fmap%2Fdc06",
    );
    const app = read("components/talispros/mapsite/MapSiteApplication.tsx");
    expect(app).toContain(": ownerEbookUploadPath(code, back);");
    expect(read("components/talispros/mapsite/MapSiteEbookEditorPanel.tsx")).toContain(
      "ownerEbookCreatePath(fastCode, back)",
    );
  });

  it("treats ?mode=upload or ?pin= as upload mode", () => {
    expect(isOwnerEbookUploadMode("upload", undefined)).toBe(true);
    expect(isOwnerEbookUploadMode(undefined, "pin-2")).toBe(true);
    expect(isOwnerEbookUploadMode(undefined, undefined)).toBe(false);
    expect(isOwnerEbookUploadMode("builder", "")).toBe(false);
  });

  it("shows only the Replace Image templates and the PDF upload in upload mode", () => {
    const page = read("app/talispros/mapsites/[fastCode]/ebooks/new/page.tsx");
    expect(page).toContain("isOwnerEbookUploadMode(query.mode, rawPin)");
    expect(page).toContain("uploadOnly={uploadMode}");
    expect(page).toContain("ebook-create-for-pin");
    expect(page).toContain("pinId={pin?.id ?? null}");
    const panel = read("components/talispros-admin/MapSiteAdminEbookPanel.tsx");
    expect(panel).toContain("uploadOnly={uploadOnly}");
    const client = read("components/talispros/EbookGenerateClient.tsx");
    expect(client).toContain("if (!embedded || uploadOnly) return;");
    expect(client).toContain("{uploadOnly ? null : (");
    expect(client).toContain('accept={uploadOnly ? "application/pdf,.pdf" : BOOK_UPLOAD_ACCEPT}');
    expect(client).toContain('if (pinId) fd.set("pinId", pinId);');
  });

  it("has EN and DE upload mode copy without em dashes", () => {
    for (const d of [en, de]) {
      for (const key of [
        "uploadModeIntro",
        "uploadModeChoosePdf",
        "uploadModeHint",
        "uploadModePdfOnly",
        "uploadModeCreating",
        "uploadModeRetry",
      ] as const) {
        expect(d.ebookUpload[key]).toBeTruthy();
        expect(d.ebookUpload[key]).not.toContain("\u2014");
      }
    }
  });
});
