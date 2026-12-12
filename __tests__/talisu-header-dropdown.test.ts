import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  TALISU_MKTS_HEADER_DROPDOWN,
  TALISU_MKTS_HEADER_DROPDOWN_DIVIDER_AFTER,
  TALISU_MKTS_HEADER_LOGO_HREF,
  TALISU_MKTS_HEADER_MARKETS_DROPDOWN,
  TALISU_MKTS_HEADER_NAV,
  TALISU_MKTS_HEADER_MAPSITES_LABEL,
} from "../lib/talisu/markets-pins";
import { SHOW_TALISU_NAV } from "../lib/talisu/ui-flags";

describe("TalisU blue header dropdown", () => {
  it("exposes Tsplits™, Bookshelf, FAQ, Media Directory | Contract, Knowledge Base (no Audio / Video)", () => {
    expect(TALISU_MKTS_HEADER_DROPDOWN.map((i) => i.label)).toEqual([
      "Tsplits™",
      "Bookshelf",
      "FAQ",
      "Value-Added",
      "Media Directory",
      "Contract",
      "Terms of Service",
      "Privacy Policy",
      "Knowledge Base",
      "Catalogue",
    ]);
    expect(TALISU_MKTS_HEADER_DROPDOWN.map((i) => i.href)).toEqual([
      "/talisu/tsplits",
      "/catalogue/bookshelf",
      "/talisu#faq",
      "/talisu/value-added",
      "/talisu/media-directory",
      "/talisu/contract",
      "/terms",
      "/privacy",
      "/talisu/kb",
      "/catalogue",
    ]);
    expect(TALISU_MKTS_HEADER_DROPDOWN_DIVIDER_AFTER).toBe("Media Directory");
    const labels = TALISU_MKTS_HEADER_DROPDOWN.map((i) => i.label as string);
    expect(labels).not.toContain("Audio");
    expect(labels).not.toContain("Video");
    const header = readFileSync(resolve("components/talisu/TalisUMktsHeader.tsx"), "utf8");
    expect(header).not.toContain("t.nav.talisuMenu.audio");
    expect(header).not.toContain("t.nav.talisuMenu.video");
    // Visible label is Tsplits™ (not TSPLITS™); the header logo goes Home, not to a dropdown page.
    expect(labels).not.toContain("TSPLITS™");
    expect(
      TALISU_MKTS_HEADER_DROPDOWN.some((i) => (i.href as string) === TALISU_MKTS_HEADER_LOGO_HREF),
    ).toBe(false);
    // Tsplits™ is item one (Arun, Oct 26); Bookshelf then FAQ follow.
    expect(TALISU_MKTS_HEADER_DROPDOWN[0]?.label).toBe("Tsplits™");
    expect(TALISU_MKTS_HEADER_DROPDOWN[1]?.label).toBe("Bookshelf");
    expect(TALISU_MKTS_HEADER_DROPDOWN[2]?.label).toBe("FAQ");
    expect(TALISU_MKTS_HEADER_NAV.map((i) => i.label)).toEqual([
      "Home",
      "Register",
    ]);
    expect(TALISU_MKTS_HEADER_NAV.map((i) => i.href)).toEqual([
      "/",
      "/register",
    ]);
    // Markets is its own navbar dropdown (USA, then Canada), not a TalisU admin row.
    expect(TALISU_MKTS_HEADER_NAV.some((i) => (i.label as string) === "Markets")).toBe(false);
    expect(TALISU_MKTS_HEADER_MARKETS_DROPDOWN.map((i) => [i.label, i.href])).toEqual([
      ["USA", "/home-market?country=US"],
      ["Canada", "/home-market?country=CA"],
      ["Service Agreement", "/talisu/contract"],
      ["Marketing", "/mapsites"],
      ["Mapsites Built", "/markets/mapsites"],
    ]);
    expect(header).toContain("<MarketsNavDropdown");
    expect(header).toContain("TALISU_MKTS_HEADER_MARKETS_DROPDOWN");
    expect(header).toContain("t.nav.marketsMenu.usa");
    expect(header).toContain("t.nav.marketsMenu.canada");
    expect(header).toContain("t.nav.marketsMenu.marketing");
    expect(header).not.toContain('fetch("/api/talisu/admin-status"');
    expect(header).toContain("t.nav.markets");
    expect(TALISU_MKTS_HEADER_NAV.some((i) => i.label === "Bookshelf")).toBe(false);
    expect(TALISU_MKTS_HEADER_NAV.some((i) => i.label === "All Books")).toBe(false);
    expect(TALISU_MKTS_HEADER_NAV.some((i) => i.label === "FAST Shelves")).toBe(false);
    expect(TALISU_MKTS_HEADER_NAV.some((i) => i.label === "Create Demo")).toBe(false);
    expect(TALISU_MKTS_HEADER_NAV.some((i) => i.label === "Admin Places")).toBe(false);
    expect(header).toContain('data-testid="nav-register-link"');
    expect(header).toContain("ROUTES.TALISU_REGISTER");
    expect(header).not.toContain("RegisterNavDropdown");
    expect(header).not.toContain("/talisu/engage");
  });


  it("links Claim straight to the Home Market page", () => {
    expect(TALISU_MKTS_HEADER_MAPSITES_LABEL).toBe("Claim");
    const header = readFileSync(
      resolve("components/talisu/TalisUMktsHeader.tsx"),
      "utf8",
    );
    expect(header).not.toContain("MapsitesNavDropdown");
    expect(header).toContain("HOME_MARKET_PATH");
    expect(header).not.toContain("MAPSITES_PANEL_PATH");
    expect(header).toContain('data-testid="nav-mapsites-link"');
    const card = readFileSync(
      resolve("components/talispros/demo-mapsite/DemoFastCodeCard.tsx"),
      "utf8",
    );
    expect(card).toContain("openClaimedMapSiteFromHomeFastCode");
    expect(card).not.toContain('href="/register"');
    expect(card).not.toContain("demo-register-link");
    const builder = readFileSync(
      resolve("components/talispros/demo-mapsite/DemoMapSiteBuilderClient.tsx"),
      "utf8",
    );
    // Ralf (Oct 17): the big "Open your Mapsite" FAST Code block is gone from the
    // Mapsites page (Sign In is item one on the home page); beige working page.
    expect(builder).not.toContain("<DemoFastCodeCard");
    // Oct 18: beige Catalogue shell (WorkingPageShell); the bottom
    // "Register a Mapsite" CTA is gone.
    expect(builder).toContain("<WorkingPageShell");
    expect(builder).not.toContain("ROUTES.TALISU_REGISTER");
  });

  it("keeps the TalisU menu data, and does not render that menu in the blue navbar", () => {
    const header = readFileSync(
      resolve("components/talisu/TalisUMktsHeader.tsx"),
      "utf8",
    );
    expect(TALISU_MKTS_HEADER_DROPDOWN_DIVIDER_AFTER).toBe("Media Directory");
    expect(header).not.toContain("TALISU_MKTS_HEADER_DROPDOWN");
    expect(header).not.toContain("mobile-talisu-divider");
    expect(header).not.toContain("{t.nav.talisu}");
    expect(header).toContain('role="separator"');
    expect(header).toContain("border-t border-white/25");
    expect(header).toContain('data-testid="mobile-register-divider"');
  });

  it("places one Markets dropdown after Register and the vertical divider", () => {
    const header = readFileSync(
      resolve("components/talisu/TalisUMktsHeader.tsx"),
      "utf8",
    );
    expect(header).toContain('aria-haspopup="menu"');
    expect(header).not.toMatch(/\{t\.nav\.talisu\}/);
    expect(header).toContain('role="menu"');
    expect(header).toContain("TALISU_MKTS_HEADER_NAV.filter");
    expect(header.split("<MarketsNavDropdown").length - 1).toBe(1);
    expect(header).toContain('data-testid="nav-register-link"');
    expect(header).toContain("bg-white/45");
    expect(header).not.toContain('item.label === "Markets"');
    const homeIdx = header.indexOf('item.label === "Home").map');
    const mapsitesIdx = header.indexOf('data-testid="nav-mapsites-link"');
    const marketsIdx = header.indexOf("<MarketsNavDropdown");
    const registerIdx = header.indexOf('data-testid="nav-register-link"');
    expect(header).not.toContain('(item) => item.label === "Catalogue"');
    const separatorIdx = header.indexOf("bg-white/45");
    const mobileMarkets = header.indexOf("{t.nav.markets}");
    const mobileRegister = header.lastIndexOf("t.nav.register");
    expect(homeIdx).toBeGreaterThan(-1);
    // Home, Claim, Register | Markets. TalisU is not a navbar item.
    expect(header).not.toContain('(item) => item.label === "Bookshelf"');
    expect(mapsitesIdx).toBeGreaterThan(homeIdx);
    expect(registerIdx).toBeGreaterThan(mapsitesIdx);
    expect(separatorIdx).toBeGreaterThan(registerIdx);
    expect(marketsIdx).toBeGreaterThan(separatorIdx);
    expect(mobileMarkets).toBeGreaterThan(mobileRegister);
  });

  it("opens Knowledge Base unlock as a navbar drop-pop (not a full page)", () => {
    const header = readFileSync(
      resolve("components/talisu/TalisUMktsHeader.tsx"),
      "utf8",
    );
    expect(header).toContain("TalisUKbUnlockForm");
    expect(header).toContain("kb-unlock");
    expect(header).toContain("TALISU_KB_OPEN_UNLOCK_EVENT");
    expect(header).not.toContain("TALISU_KB_UNLOCK_QUERY");
    expect(header).toContain("bg-white p-5");
    expect(header).toContain("max-w-none!");
    expect(header).toContain("min-w-[280px]");
    expect(header).toContain("w-80!");
  });

  it("makes the tree icon, Tsplits™ and the tagline one logo link to Home", () => {
    expect(TALISU_MKTS_HEADER_LOGO_HREF).toBe("/");
    const header = readFileSync(
      resolve("components/talisu/TalisUMktsHeader.tsx"),
      "utf8",
    );
    const start = header.indexOf('data-testid="header-logo-link"');
    expect(start).toBeGreaterThan(-1);
    const linkOpen = header.lastIndexOf("<Link", start);
    const linkClose = header.indexOf("</Link>", start);
    const logo = header.slice(linkOpen, linkClose);
    expect(logo).toContain("href={TALISU_MKTS_HEADER_LOGO_HREF}");
    expect(logo).toContain("cursor-pointer");
    expect(logo).toContain("select-none");
    expect(logo).toContain("talisu-mark.png");
    expect(logo).toContain("<TalisBrandMark tagline={t.nav.tagline} />");
    // Exactly one header logo link; no separate icon link to "/".
    expect(header.split('data-testid="header-logo-link"').length).toBe(2);
    expect(header).not.toContain('href="/" className="shrink-0 self-start"');
    expect(header).not.toContain("t.nav.talisuMenu.talispros");
    // Home stays a navbar link.
    expect(header).toContain('item.label === "Home").map');
    const mark = readFileSync(
      resolve("components/talisu/TalisBrandMark.tsx"),
      "utf8",
    );
    // Wordmark + tagline sit inside the logo link: no nested link.
    expect(mark).not.toContain("<Link");
    expect(mark).not.toContain("<a ");
    expect(mark).toContain("Tsplits™");
    expect(mark).toContain("{tagline}");
  });

  it("leaves the TalisU navbar item off", () => {
    expect(SHOW_TALISU_NAV).toBe(false);
    const header = readFileSync(
      resolve("components/talisu/TalisUMktsHeader.tsx"),
      "utf8",
    );
    expect(header).not.toContain("SHOW_TALISU_NAV");
    expect(header).not.toContain("{t.nav.talisu}");
    expect(header).not.toContain("TALISU_MKTS_HEADER_DROPDOWN");
  });
});
