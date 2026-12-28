import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  formatTebNdaLocation,
  parseTebNdaLocationFromHtml,
  parseTebNdaLocationJson,
  tebNdaLocationFromHeaders,
  tebNdaLocationPathFromRecord,
  tebNdaLocationStoragePath,
} from "@/lib/talisbooks/teb-nda-location";
import { buildTebNdaRecordHtml } from "@/lib/talisbooks/teb-nda-record";

const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

describe("TEB NDA IP location", () => {
  it("reads city, region, and country from Vercel headers", () => {
    const headers = new Headers({
      "x-vercel-ip-city": "North%20Sydney",
      "x-vercel-ip-country-region": "NS",
      "x-vercel-ip-country": "CA",
    });
    const location = tebNdaLocationFromHeaders(headers);
    expect(location).toEqual({ city: "North Sydney", region: "NS", country: "CA" });
    expect(formatTebNdaLocation(location)).toBe("North Sydney, NS, Canada");
  });

  it("stores location beside the signed HTML record without a new column", () => {
    expect(tebNdaLocationStoragePath("2026-12-28T12:00:00.000Z", "abc")).toBe(
      "nda/2026-12-28/abc.location.json",
    );
    expect(tebNdaLocationPathFromRecord("nda/2026-12-28/abc.html")).toBe(
      "nda/2026-12-28/abc.location.json",
    );
    expect(parseTebNdaLocationJson('{"city":"Halifax","region":"NS","country":"CA"}')).toEqual({
      city: "Halifax",
      region: "NS",
      country: "CA",
    });
  });

  it("builds a complete signed NDA copy with the signature, IP, and location", () => {
    const html = buildTebNdaRecordHtml({
      id: "rec-1",
      bookSlug: "akr01-cn6f",
      bookTitle: "Sample TEB",
      fastCode: "akr01",
      signerName: "Alex Rivera",
      signerEmail: "alex@example.com",
      signatureType: "typed",
      signatureText: "Alex Rivera",
      signatureImage: null,
      contractText: "Tsplits Inc. Non-Disclosure Agreement\n\nTEB: akr01-cn6f",
      signedAt: "2026-12-28T12:00:00.000Z",
      ip: "203.0.113.10",
      location: { city: "Halifax", region: "NS", country: "CA" },
    });
    expect(html).toContain("Tsplits Inc. Non-Disclosure Agreement");
    expect(html).toContain("Alex Rivera");
    expect(html).toContain("alex@example.com");
    expect(html).toContain("203.0.113.10");
    expect(html).toContain("Halifax, NS, Canada");
    expect(html).toContain("akr01-cn6f");
    expect(html).toContain("Tsplits\u2122");
    expect(html).not.toContain("\u2014");
    expect(html).not.toContain("Kyptronix");
    expect(parseTebNdaLocationFromHtml(html)?.city).toContain("Halifax");
  });

  it("shows IP and location only on admin contracts pages", () => {
    const admin = read("app/admin/contracts/page.tsx");
    const detail = read("app/admin/contracts/nda/[id]/page.tsx");
    const signer = read("components/talisbooks/viewer/TebNdaSigner.tsx");
    const actions = read("app/talisbooks/teb-nda/actions.ts");
    expect(admin).toContain("IP address");
    expect(admin).toContain("IP location");
    expect(admin).toContain("/admin/contracts/nda/");
    const ndaTable = admin.slice(admin.indexOf('data-testid="admin-nda-table"'));
    expect(ndaTable).not.toContain("\u2014");
    expect(ndaTable).toContain('"-"}');
    expect(detail).toContain("requireAdminPage");
    expect(detail).toContain("IP location");
    expect(detail).toContain("record.contractText");
    expect(detail).toContain("signatureImage");
    expect(signer).not.toContain("IP address");
    expect(signer).not.toContain("x-vercel-ip-city");
    expect(actions).toContain("tebNdaLocationFromHeaders");
    expect(read("lib/talisbooks/teb-nda-server.ts")).toContain("tebNdaLocationStoragePath");
    expect(read("lib/talisbooks/teb-nda-location.ts")).toContain(".location.json");
  });
});
