import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { en } from "@/lib/i18n/dictionaries/en";
import { de } from "@/lib/i18n/dictionaries/de";
import {
  FLAG_ATTACHMENT_MAX_BYTES,
  FLAG_ATTACHMENT_MAX_MB,
  flagAttachmentContentType,
  flagAttachmentPath,
  isFlagAttachmentPathFor,
  validateFlagAttachment,
} from "@/lib/talispros/mapsite-flag-attachments";

const repo = (path: string) => readFileSync(resolve(path), "utf8");
const MB = 1024 * 1024;

describe("TEB / TVA attach: direct browser upload to Storage", () => {
  it("accepts PDFs well past the Vercel 4.5 MB body cap, up to 150 MB", () => {
    expect(FLAG_ATTACHMENT_MAX_MB).toBe(150);
    expect(FLAG_ATTACHMENT_MAX_BYTES).toBe(150 * MB);
    expect(validateFlagAttachment("teb", { name: "teb.pdf", type: "application/pdf", size: 5 * MB }).ok).toBe(true);
    expect(validateFlagAttachment("teb", { name: "teb.pdf", type: "application/pdf", size: 69 * MB }).ok).toBe(true);
    expect(validateFlagAttachment("teb", { name: "teb.pdf", type: "application/pdf", size: 150 * MB }).ok).toBe(true);
    expect(validateFlagAttachment("teb", { name: "teb.pdf", type: "application/pdf", size: 150 * MB + 1 })).toEqual({
      ok: false,
      reason: "size",
    });
  });

  it("only confirms server-issued paths in the same FAST Code folder", () => {
    const path = flagAttachmentPath("RM22", "teb", "pdf", 1764480000000);
    expect(path).toBe("flag-attachments/rm22/teb-pdf-1764480000000.pdf");
    expect(isFlagAttachmentPathFor("RM22", "teb", path)).toBe(true);
    expect(isFlagAttachmentPathFor("rm23", "teb", path)).toBe(false);
    expect(isFlagAttachmentPathFor("RM22", "tva", path)).toBe(false);
    expect(isFlagAttachmentPathFor("RM22", "teb", "flag-attachments/rm22/../rm23/teb-pdf-1.pdf")).toBe(false);
    expect(isFlagAttachmentPathFor("RM22", "teb", "flag-attachments/rm22/teb-pdf-1.txt")).toBe(false);
    expect(isFlagAttachmentPathFor("RM22", "teb", "flag-attachments/rm22/sub/teb-pdf-1.pdf")).toBe(false);
    expect(isFlagAttachmentPathFor("RM22", "tva", "flag-attachments/rm22/tva-summary-7.md")).toBe(true);
    expect(isFlagAttachmentPathFor("RM22", "teb", null)).toBe(false);
  });

  it("sends a content type the bucket accepts", () => {
    expect(flagAttachmentContentType("PDF")).toBe("application/pdf");
    expect(flagAttachmentContentType("txt")).toBe("text/plain");
    expect(flagAttachmentContentType("md")).toBe("text/markdown");
  });

  it("never sends the file through a server action", () => {
    const client = repo("components/talispros/mapsite/MapSiteGreyFlagAction.tsx");
    expect(client).toContain("startMapSiteFlagAttachmentUploadAction");
    expect(client).toContain("uploadToSignedUrl");
    expect(client).toContain("confirmMapSiteFlagAttachmentUploadAction");
    expect(client).not.toContain('form.set("file"');
    const server = repo("app/talispros/mapsite/flag-actions.ts");
    expect(server).toContain("requireMapSiteEditAccess(fastCode)");
    expect(server).not.toContain("formData.get(\"file\")");
    expect(server).toContain("isFlagAttachmentPathFor(fastCode, kind, input.path)");
    const service = repo("lib/talispros/mapsite-flag-attachments-service.ts");
    expect(service).toContain("createSignedUploadUrl(path)");
  });

  it("has EN and DE copy for the new errors without em-dashes", () => {
    for (const dict of [en, de]) {
      const copy = dict.mapsite.flagActions;
      expect(copy.tooLarge).toContain("{mb}");
      expect(copy.tooLargeStorage.length).toBeGreaterThan(0);
      expect(copy.uploadFailed.length).toBeGreaterThan(0);
      for (const value of [copy.tooLarge, copy.tooLargeStorage, copy.uploadFailed]) {
        expect(value).not.toContain("\u2014");
      }
    }
  });
});
