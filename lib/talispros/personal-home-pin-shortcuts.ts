/**
 * PIN shortcuts on personal home pages (/home/<fastCode>).
 *
 * Every home page shows the two default buttons, Open Mapsite and
 * Register a 2nd Mapsite. Besides those, the owner can place pre-labelled
 * PIN shortcuts: each one opens a single PIN on the Mapsite and takes its
 * label from that PIN.
 *
 * Saved buttons from the earlier editor stay in the database unchanged.
 * Saved single-PIN buttons become PIN shortcuts, labelled from their PIN, even
 * when the owner had labelled one "Open Mapsite". Other saved custom buttons
 * (TEB, Ebook Editor, web links and so on) are kept in storage but no longer
 * shown. Only additional PINs can be shortcuts: a saved button that points at
 * the main PIN is covered by the default Open Mapsite button.
 */
import {
  PERSONAL_HOME_LIMITS,
  cleanPersonalHomeText,
  personalHomeOpenHref,
  type PersonalHomeButton,
  type PersonalHomeButtonContext,
} from "@/lib/talispros/personal-home";

/** Up to 3 PIN shortcuts, besides the two default buttons. */
export const PERSONAL_HOME_PIN_SHORTCUT_LIMIT = 3;

export type PersonalHomePinOption = { id: string; label: string };

/** A PIN shortcut as the editor sends it. The label always comes from the PIN. */
export type PersonalHomePinShortcutInput = {
  kind?: string;
  pinId?: string;
  label?: string;
  href?: string;
};

/**
 * Saved single-PIN buttons that are shown as PIN shortcuts. The shortcut label
 * comes from the PIN, so a saved "Open Mapsite" that opens a PIN never shows
 * the default label twice.
 */
export function savedPersonalHomePinShortcuts(
  buttons: readonly PersonalHomeButton[],
): PersonalHomeButton[] {
  const out: PersonalHomeButton[] = [];
  const seen = new Set<string>();
  for (const button of buttons) {
    if (button.kind !== "pin") continue;
    const pinId = button.pinId?.trim() || "";
    if (!pinId || seen.has(pinId)) continue;
    seen.add(pinId);
    out.push(button);
  }
  return out.slice(0, PERSONAL_HOME_PIN_SHORTCUT_LIMIT);
}

/**
 * Saved buttons the new editor does not manage. They stay stored as they are
 * when the owner saves, even though only PIN shortcuts are shown.
 */
export function keptPersonalHomeButtons(
  saved: readonly PersonalHomeButton[],
  additionalPinIds: readonly string[],
): PersonalHomeButton[] {
  // Saved buttons that point at the main PIN are not shortcuts, so they stay stored.
  const shortcuts = new Set(
    savedPersonalHomePinShortcuts(saved).filter((button) =>
      additionalPinIds.includes(button.pinId?.trim() || ""),
    ),
  );
  return saved.filter((button) => !shortcuts.has(button));
}

function shortcutFromPin(
  pinId: string,
  pins: readonly PersonalHomePinOption[],
  context: PersonalHomeButtonContext,
): PersonalHomeButton | null {
  const pin = pins.find((option) => option.id === pinId);
  if (!pin) return null;
  const href = personalHomeOpenHref({ kind: "pin", pinId }, context);
  if (!href) return null;
  const label =
    cleanPersonalHomeText(pin.label, PERSONAL_HOME_LIMITS.buttonLabel) || "PIN";
  return { label, href, kind: "pin", pinId };
}

/**
 * Owner save: turn the editor's PIN shortcuts into stored buttons. Only
 * single-PIN entries that point at one of this Mapsite's PINs are kept; each
 * PIN appears once, and the list is capped at the shortcut limit.
 */
export function normalizePersonalHomePinShortcuts(
  input: unknown,
  pins: readonly PersonalHomePinOption[],
  context: PersonalHomeButtonContext,
): PersonalHomeButton[] {
  if (!Array.isArray(input)) return [];
  const out: PersonalHomeButton[] = [];
  const seen = new Set<string>();
  for (const raw of input) {
    if (!raw || typeof raw !== "object") continue;
    const row = raw as PersonalHomePinShortcutInput;
    const pinId = typeof row.pinId === "string" ? row.pinId.trim() : "";
    if (row.kind !== undefined && row.kind !== "pin") continue;
    if (!pinId || seen.has(pinId)) continue;
    const button = shortcutFromPin(pinId, pins, context);
    if (!button) continue;
    seen.add(pinId);
    out.push(button);
    if (out.length >= PERSONAL_HOME_PIN_SHORTCUT_LIMIT) break;
  }
  return out;
}

/** Rows in an owner save that are not a valid PIN shortcut (by index). */
export function invalidPersonalHomePinShortcuts(
  input: unknown,
  pins: readonly PersonalHomePinOption[],
  context: PersonalHomeButtonContext,
): number[] {
  if (!Array.isArray(input)) return [];
  const bad: number[] = [];
  input.forEach((raw, index) => {
    const row = (raw && typeof raw === "object" ? raw : {}) as PersonalHomePinShortcutInput;
    const pinId = typeof row.pinId === "string" ? row.pinId.trim() : "";
    if (!pinId || !shortcutFromPin(pinId, pins, context)) bad.push(index);
  });
  return bad;
}

/**
 * Buttons shown on the home page: Open Mapsite first, then the PIN shortcuts
 * (labelled from their PIN), then Register a 2nd Mapsite when it is enabled.
 */
export function personalHomeDisplayButtons(options: {
  savedButtons: readonly PersonalHomeButton[];
  openMapsite: PersonalHomeButton;
  pins: readonly PersonalHomePinOption[];
  context: PersonalHomeButtonContext;
  mapsiteHref: string;
  getOwn: { enabled: boolean; label: string; href: string };
}): PersonalHomeButton[] {
  const shortcuts: PersonalHomeButton[] = [];
  for (const saved of savedPersonalHomePinShortcuts(options.savedButtons)) {
    const pinId = saved.pinId?.trim() || "";
    const button = shortcutFromPin(pinId, options.pins, options.context);
    if (button) shortcuts.push(button);
  }
  const buttons: PersonalHomeButton[] = [options.openMapsite, ...shortcuts];
  if (options.getOwn.enabled) {
    buttons.push({
      label: options.getOwn.label.trim(),
      href: options.getOwn.href,
      kind: "link",
    });
  }
  return buttons;
}
