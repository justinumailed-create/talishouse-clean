import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { de } from "../lib/i18n/dictionaries/de";
import { en } from "../lib/i18n/dictionaries/en";
import {
  normalizePersonalHomeButtons,
  type PersonalHomeButton,
  type PersonalHomeButtonContext,
} from "../lib/talispros/personal-home";
import {
  PERSONAL_HOME_PIN_SHORTCUT_LIMIT,
  invalidPersonalHomePinShortcuts,
  keptPersonalHomeButtons,
  normalizePersonalHomePinShortcuts,
  personalHomeDisplayButtons,
} from "../lib/talispros/personal-home-pin-shortcuts";

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), "utf8");

// Additional PINs only. The main PIN (home-dc06, "Loch Lomond Rd") is never a shortcut.
const pins = [
  { id: "pin-33", label: "33 First St" },
  { id: "pin-9", label: "Nine Hour Walk" },
  { id: "pin-4", label: "Fourth PIN" },
  { id: "pin-5", label: "Fifth PIN" },
];
const context: PersonalHomeButtonContext = {
  mapsiteHref: "/map/dc06",
  bookshelfHref: "/talisbooks/fast/dc06",
  tebHref: null,
  pinIds: ["home-dc06", ...pins.map((pin) => pin.id)],
};
const openMapsite: PersonalHomeButton = { label: "Open Mapsite", href: "/map/dc06", kind: "link" };

// Saved DC06 buttons: "Open Mapsite" pointed at the home PIN, plus TEB (Ebook Editor).
const dc06Saved = normalizePersonalHomeButtons([
  { href: "/map/dc06?pin=home-dc06", kind: "pin", label: "Open Mapsite", pinId: "home-dc06" },
  { href: "/map/dc06?dashboard=ebooks", kind: "ebooks", label: "TEB" },
]);
// Saved RM22 buttons: Open Mapsite and the old "Get your own Mapsite" link.
const rm22Saved = normalizePersonalHomeButtons([
  { href: "/map/rm22", kind: "link", label: "Open Mapsite" },
  { href: "https://www.tsplits.com/home-market", kind: "link", label: "Get your own Mapsite" },
]);

function display(savedButtons: PersonalHomeButton[], label = en.personalHome.getOwnMapsite, enabled = true) {
  return personalHomeDisplayButtons({
    savedButtons,
    openMapsite,
    pins,
    context,
    mapsiteHref: context.mapsiteHref,
    getOwn: { enabled, label, href: "/home-market" },
  });
}

describe("personal home PIN shortcuts", () => {
  it("does not turn DC06's saved home-PIN button into a shortcut", () => {
    expect(display(dc06Saved)).toEqual([
      openMapsite,
      { label: "Register a 2nd Mapsite", href: "/home-market", kind: "link" },
    ]);
  });

  it("shows a saved additional-PIN button as a shortcut labelled from the PIN", () => {
    const saved = normalizePersonalHomeButtons([
      ...dc06Saved,
      { label: "Mine", kind: "pin", pinId: "pin-33", href: "/map/dc06?pin=pin-33" },
    ]);
    expect(display(saved).map((button) => [button.label, button.href])).toEqual([
      ["Open Mapsite", "/map/dc06"],
      ["33 First St", "/map/dc06?pin=pin-33"],
      ["Register a 2nd Mapsite", "/home-market"],
    ]);
  });

  it("does not show DC06's saved TEB button", () => {
    expect(display(dc06Saved).map((button) => button.label)).not.toContain("TEB");
  });

  it("shows each default once on RM22, whose saved buttons are the defaults", () => {
    expect(display(rm22Saved).map((button) => button.label)).toEqual([
      "Open Mapsite",
      "Register a 2nd Mapsite",
    ]);
  });

  it("shows the defaults when nothing is saved", () => {
    expect(display([]).map((button) => button.label)).toEqual([
      "Open Mapsite",
      "Register a 2nd Mapsite",
    ]);
  });

  it("hides Register a 2nd Mapsite when the Admin flag is off", () => {
    expect(display(rm22Saved, en.personalHome.getOwnMapsite, false).map((b) => b.label)).toEqual([
      "Open Mapsite",
    ]);
  });

  it("skips shortcuts whose PIN no longer exists and shows each PIN once", () => {
    const saved = normalizePersonalHomeButtons([
      { label: "Gone", kind: "pin", pinId: "deleted", href: "/map/dc06?pin=deleted" },
      { label: "Open Mapsite", kind: "pin", pinId: "home-dc06", href: "/map/dc06?pin=home-dc06" },
      { label: "A", kind: "pin", pinId: "pin-33", href: "/map/dc06?pin=pin-33" },
      { label: "B", kind: "pin", pinId: "pin-33", href: "/map/dc06?pin=pin-33" },
    ]);
    expect(display(saved).map((button) => button.label)).toEqual([
      "Open Mapsite",
      "33 First St",
      "Register a 2nd Mapsite",
    ]);
  });

  it("allows up to 3 PIN shortcuts", () => {
    expect(PERSONAL_HOME_PIN_SHORTCUT_LIMIT).toBe(3);
    const saved = normalizePersonalHomeButtons(
      ["pin-33", "pin-9", "pin-4", "pin-5"].map((pinId) => ({
        label: pinId,
        kind: "pin",
        pinId,
        href: "/map/dc06?pin=" + pinId,
      })),
    );
    expect(display(saved)).toHaveLength(5);
  });

  it("saves shortcuts labelled from the PIN and keeps older saved buttons unchanged", () => {
    const shortcuts = normalizePersonalHomePinShortcuts(
      [
        { kind: "pin", pinId: "pin-33", label: "typed" },
        { kind: "pin", pinId: "pin-33" },
        { kind: "pin", pinId: "home-dc06" },
        { kind: "pin", pinId: "pin-9" },
      ],
      pins,
      context,
    );
    // The main PIN is dropped; duplicates appear once.
    expect(shortcuts.map((button) => button.label)).toEqual([
      "33 First St",
      "Nine Hour Walk",
    ]);
    // DC06's saved home-PIN button and TEB are not shortcuts, so both stay stored.
    const kept = keptPersonalHomeButtons(dc06Saved, pins.map((pin) => pin.id));
    expect(kept).toEqual(dc06Saved);
    expect([...kept, ...shortcuts]).toHaveLength(4);
  });

  it("rejects shortcut rows without one of this Mapsite's PINs", () => {
    expect(
      invalidPersonalHomePinShortcuts([{ kind: "pin", pinId: "" }, { kind: "pin", pinId: "other" }, { kind: "pin", pinId: "home-dc06" }, { kind: "pin", pinId: "pin-9" }], pins, context),
    ).toEqual([0, 1, 2]);
  });

  it("removes the label fields and Button opens menus from the editor, in EN and DE", () => {
    const editor = read("components/talispros/personal-home/PersonalHomeEditor.tsx");
    expect(editor).not.toContain("t.buttonLabel");
    expect(editor).not.toContain("t.buttonOpens");
    expect(editor).toContain("personal-home-add-pin-shortcut");
    expect(editor).toContain("personal-home-no-additional-pins");
    expect(read("app/home/[fastCode]/page.tsx")).toContain("pins: shortcutPins");
    for (const copy of [en.personalHome.edit.noAdditionalPins, de.personalHome.edit.noAdditionalPins]) {
      expect(copy).not.toMatch(/[—–]/);
    }
    for (const copy of [en.personalHome.edit.buttonsHint, de.personalHome.edit.buttonsHint]) {
      expect(copy).not.toMatch(/[\u2014\u2013]/);
      expect(copy).not.toMatch(/TODO|TBD|PLACEHOLDER/);
    }
  });
});
