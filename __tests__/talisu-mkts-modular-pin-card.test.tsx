import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import TalisUMarketsPinCard from "../components/talisu/TalisUMarketsPinCard";
import { LocaleProvider } from "../lib/i18n/client";
import { TALISU_MKTS_PINS } from "../lib/talisu/markets-pins";
import { TALISU_US_MKTS_PINS } from "../lib/talisu/us-markets-pins";
import type { TalisUMktsPin } from "../lib/talisu/markets-pins";

const render = (pin: TalisUMktsPin, locale: "en" | "de" = "en") =>
  renderToStaticMarkup(
    <LocaleProvider locale={locale}>
      <TalisUMarketsPinCard
        pin={pin}
        onClose={() => {}}
        left={0}
        top={0}
        placement="above"
      />
    </LocaleProvider>,
  );

const byId = (pins: readonly TalisUMktsPin[], id: string) =>
  pins.find((p) => p.id === id)!;

describe("Talishouse™ Modular Spaces pin card", () => {
  const maps: [string, readonly TalisUMktsPin[]][] = [
    ["Canada map (/markets)", TALISU_MKTS_PINS],
    ["USA map (/markets/usa)", TALISU_US_MKTS_PINS],
  ];

  for (const [name, pins] of maps) {
    it(`has no Catalogue button on the ${name}, and keeps image, title and description`, () => {
      const pin = byId(pins, "modular-spaces");
      for (const locale of ["en", "de"] as const) {
        const html = render(pin, locale);
        expect(html).not.toContain("Catalogue");
        expect(html).not.toContain('href="/catalogue"');
        expect(html).not.toContain("<a ");
        expect(html).toContain(pin.label);
        expect(html).toContain(pin.description);
        expect(html).toContain(`src="${pin.heroImageUrl}"`);
      }
    });

    it(`still shows the Claim button on market pin cards on the ${name}`, () => {
      const market = pins.find((p) => p.kind === "market")!;
      const html = render(market);
      expect(html).toContain(`href="${market.nextHref}"`);
      expect(html).toContain(market.nextLabel);
    });
  }
});
