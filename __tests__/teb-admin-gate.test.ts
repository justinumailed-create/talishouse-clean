import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { withRequireNda } from "@/lib/talisbooks/teb-nda";
import {
  adminLoginNextFromSearchParams,
  adminLoginPathWithNext,
  bookRequiresAdmin,
  decideTebAccess,
  safeAdminLoginNextPath,
  withRequireAdmin,
} from "@/lib/talisbooks/teb-admin-gate";
import { en } from "@/lib/i18n/dictionaries/en";
import { de } from "@/lib/i18n/dictionaries/de";

const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

describe("TEB admin gate setting", () => {
  it("is off unless settings.requireAdmin is true", () => {
    expect(bookRequiresAdmin(null)).toBe(false);
    expect(bookRequiresAdmin({})).toBe(false);
    expect(bookRequiresAdmin({ requireAdmin: false })).toBe(false);
    expect(bookRequiresAdmin({ requireAdmin: "true" })).toBe(false);
    expect(bookRequiresAdmin({ requireAdmin: true })).toBe(true);
  });

  it("writes requireAdmin without dropping requireNda or other keys", () => {
    expect(withRequireAdmin({ requireNda: true, other: 1 }, true)).toEqual({
      requireNda: true,
      other: 1,
      requireAdmin: true,
    });
    expect(withRequireAdmin({ requireNda: true, requireAdmin: true }, false)).toEqual({
      requireNda: true,
      requireAdmin: false,
    });
    expect(withRequireNda({ requireAdmin: true }, true)).toEqual({
      requireAdmin: true,
      requireNda: true,
    });
  });
});

describe("TEB admin gate access order", () => {
  it("lets only an admin session open an admin-only book", () => {
    expect(
      decideTebAccess({
        requireAdmin: true,
        requireNda: true,
        hasAdminSession: false,
        maySkipNda: true,
        hasSignedNda: true,
      }),
    ).toBe("admin-gate");
    expect(
      decideTebAccess({
        requireAdmin: true,
        requireNda: true,
        hasAdminSession: true,
        hasSignedNda: false,
      }),
    ).toBe("open");
  });

  it("takes priority over the NDA gate, including NDA cookie holders", () => {
    expect(
      decideTebAccess({
        requireAdmin: true,
        requireNda: true,
        hasSignedNda: true,
      }),
    ).toBe("admin-gate");
  });

  it("restores unchanged NDA behaviour when admin-only is off", () => {
    expect(decideTebAccess({ requireAdmin: false, requireNda: false })).toBe("open");
    expect(
      decideTebAccess({
        requireAdmin: false,
        requireNda: true,
        hasSignedNda: false,
        maySkipNda: false,
      }),
    ).toBe("nda-gate");
    expect(
      decideTebAccess({
        requireAdmin: false,
        requireNda: true,
        hasSignedNda: true,
      }),
    ).toBe("open");
    expect(
      decideTebAccess({
        requireAdmin: false,
        requireNda: true,
        maySkipNda: true,
      }),
    ).toBe("open");
  });
});

describe("admin login next path", () => {
  it("accepts internal TEB paths and rejects open redirects", () => {
    expect(safeAdminLoginNextPath("/akr01/teb")).toBe("/akr01/teb");
    expect(safeAdminLoginNextPath("/talisbooks/viewer/akr01-cn6f")).toBe(
      "/talisbooks/viewer/akr01-cn6f",
    );
    expect(safeAdminLoginNextPath("/admin/dashboard")).toBe("/admin/dashboard");
    expect(safeAdminLoginNextPath("https://evil.example/teb")).toBeNull();
    expect(safeAdminLoginNextPath("//evil.example/teb")).toBeNull();
    expect(safeAdminLoginNextPath("/\\evil")).toBeNull();
    expect(safeAdminLoginNextPath("/admin/login")).toBeNull();
    expect(safeAdminLoginNextPath("/talisbooks/viewer/../admin")).toBeNull();
    expect(adminLoginPathWithNext("/akr01/teb")).toBe(
      "/admin/login?next=%2Fakr01%2Fteb",
    );
    expect(adminLoginPathWithNext("https://evil.example")).toBe("/admin/login");
    expect(adminLoginNextFromSearchParams({ next: "/akr01/teb" })).toBe("/akr01/teb");
    expect(adminLoginNextFromSearchParams({ next: ["https://evil.example"] })).toBeNull();
  });
});

describe("TEB admin gate wiring", () => {
  it("checks the admin gate before interior pages and before the NDA gate", () => {
    const open = read("lib/talisbooks/viewer/open-viewer.tsx");
    expect(open).toContain("TebAdminGate");
    expect(open).toContain("requireAdmin");
    expect(open.indexOf("ndaBook?.requireAdmin")).toBeLessThan(
      open.indexOf("ndaBook?.requireNda"),
    );
    expect(open.indexOf("loadBookNdaSettings")).toBeLessThan(
      open.indexOf("resolveViewerBookBySlug(input.slug"),
    );
    expect(open).toContain("coverImageUrl: ndaBook.coverImageUrl");
    expect(open).not.toContain("<TebAdminGate book=");
    expect(read("lib/talisbooks/teb-nda-server.ts")).toContain("requireAdmin");
    expect(read("lib/talisbooks/teb-nda-server.ts")).toContain("decideTebAccess");
    expect(read("lib/talisbooks/mapsite-ebook-service.ts")).toContain("bookRequiresAdmin");
    expect(read("app/api/og/talisbooks/[slug]/route.ts")).toContain("renderCoverOgCard");
    expect(read("app/api/og/talisbooks/[slug]/route.ts")).not.toContain("spreadImageUrl");
  });

  it("shows the same dialog and drawer chrome as the NDA gate", () => {
    const gate = read("components/talisbooks/viewer/TebAdminGate.tsx");
    expect(gate).toContain('role="dialog"');
    expect(gate).toContain('aria-modal="true"');
    expect(gate).toContain("md:items-center");
    expect(gate).toContain("items-end");
    expect(gate).toContain("rounded-t-md");
    expect(gate).toContain("md:rounded-md");
    expect(gate).toContain('maxWidth: "48rem"');
    expect(gate).toContain("z-[100]");
    expect(gate).toContain("object-cover");
    expect(gate).toContain("fixed inset-0 z-[90]");
    expect(gate).toContain("bg-[#046bd9]");
    expect(gate).toContain("rounded-md");
    expect(gate).not.toContain("rounded-full");
    expect(gate).toContain('event.key === "Escape"');
    expect(gate).toContain("coverImageUrl");
    expect(gate).not.toContain("heroImageUrl");
    expect(gate).not.toContain("spreadImageUrl");
    expect(gate).not.toContain("\u2014");
    expect(gate).not.toMatch(/TODO|PLACEHOLDER|Kyptronix/i);
    expect(gate).toContain("{t.submit}");
    expect(gate).toContain("loginHref");
    expect(gate).toContain("translate-y-0");
    expect(gate).not.toContain("translate-y-full");
  });

  it("adds an owner editor toggle next to the NDA toggle", () => {
    const editor = read("components/talispros/ebook-editor/OwnerEbookEditor.tsx");
    expect(editor).toContain("Require visitors to sign an NDA before this TEB opens");
    expect(editor).toContain("Require a signed-in Tsplits™ admin before this TEB opens");
    expect(editor.indexOf("Require visitors to sign an NDA")).toBeLessThan(
      editor.indexOf("Require a signed-in Tsplits™ admin"),
    );
    expect(read("app/talispros/mapsite/ebook-editor-actions.ts")).toContain(
      "saveOwnerEbookAdminGateAction",
    );
    expect(read("lib/talisbooks/owner-ebook-editor.ts")).toContain("withRequireAdmin");
  });

  it("keeps English and German gate copy without em dashes", () => {
    expect(en.tebAdminGate.intro).toContain("admin sign-in is required");
    expect(en.tebAdminGate.body).toContain("Tsplits™");
    expect(de.tebAdminGate.body).toContain("Tsplits™");
    for (const value of Object.values(en.tebAdminGate)) {
      expect(value).not.toContain("\u2014");
      expect(value).not.toMatch(/TODO|PLACEHOLDER|Kyptronix/i);
    }
    for (const value of Object.values(de.tebAdminGate)) {
      expect(value).not.toContain("\u2014");
      expect(value).not.toMatch(/TODO|PLACEHOLDER|Kyptronix/i);
    }
  });

  it("returns a signed-in admin to a safe next path after login", () => {
    const form = read("components/admin/AdminLoginForm.tsx");
    const page = read("app/admin/login/page.tsx");
    expect(form).toContain("safeAdminLoginNextPath(nextPath)");
    expect(form).toContain('|| "/admin/dashboard"');
    expect(form).toContain("submittingRef.current");
    expect(page).toContain("adminLoginNextFromSearchParams");
    expect(page).toContain("nextPath || adminHomePath(account)");
  });
});
