/**
 * Derivative to Root upgrade (Ralf, Dec 8 2026). Client-safe helpers.
 *
 * The Register page is for new people. A Derivative Account holder upgrades
 * from inside their own Mapsite (Accounts and Mapsites are the same thing):
 * Dashboard, "Upgrade to Root", or /talispros/mapsites/{fastCode}/upgrade.
 *
 * Two choices, both confirmed by Ralf:
 * - keep: the holder stays a Derivative under their Root Account in the home
 *   market and gets a second FAST Code for their own account in another
 *   market (any place in the world). They then hold two FAST Codes.
 * - give-up: the holder leaves the Root Account and keeps only the new Root
 *   level FAST Code. The Derivative FAST Code is retired once the new account
 *   is paid.
 *
 * In both cases the new FAST Code comes from the same initials plus next
 * free number logic as every other FAST Code (services/fast-code.service).
 */
import {
  registerCheckoutPath,
  type RegisterCheckoutId,
} from "@/lib/talisu/register-checkout";
import type { Locale } from "@/lib/i18n/config";

export const DERIVATIVE_UPGRADE_MODES = ["keep", "give-up"] as const;
export type DerivativeUpgradeMode = (typeof DERIVATIVE_UPGRADE_MODES)[number];

/** Root-level account types a Derivative can upgrade to (all CAD 1,000 per year). */
export const UPGRADE_ACCOUNT_TYPES = ["root", "adpro", "fsbo"] as const;
export type UpgradeAccountType = (typeof UPGRADE_ACCOUNT_TYPES)[number];

/** Existing Register checkout for each new account level. */
export const UPGRADE_CHECKOUT_PRODUCT: Record<UpgradeAccountType, RegisterCheckoutId> = {
  root: "broker",
  adpro: "adpro",
  fsbo: "fsbo",
};

export const DERIVATIVE_UPGRADE_MARKET_MAX = 120;

export function isDerivativeUpgradeMode(value: unknown): value is DerivativeUpgradeMode {
  return DERIVATIVE_UPGRADE_MODES.includes(value as DerivativeUpgradeMode);
}

export function isUpgradeAccountType(value: unknown): value is UpgradeAccountType {
  return UPGRADE_ACCOUNT_TYPES.includes(value as UpgradeAccountType);
}

function normCode(code: string | null | undefined): string {
  return (code || "").trim().toLowerCase();
}

/** Owner page inside the Mapsite area, next to /edit and /ebooks. */
export function derivativeUpgradePath(fastCode: string): string {
  return `/talispros/mapsites/${encodeURIComponent(normCode(fastCode))}/upgrade`;
}

export function upgradeCheckoutHref(accountType: UpgradeAccountType): string {
  return registerCheckoutPath(UPGRADE_CHECKOUT_PRODUCT[accountType]);
}

/** A Mapsite may upgrade when it is a Derivative under a Root Account. */
export function canOfferDerivativeUpgrade(input: {
  role: string | null | undefined;
  rootFastCode: string | null | undefined;
}): boolean {
  return Boolean(normCode(input.rootFastCode)) || input.role === "derivative";
}

export type DerivativeUpgradeErrorKey =
  | "mode"
  | "accountType"
  | "market"
  | "country"
  | "confirm";

export type DerivativeUpgradeInput = {
  mode: unknown;
  accountType: unknown;
  market: unknown;
  country: unknown;
  confirmGiveUp?: unknown;
};

export type DerivativeUpgradeChoice = {
  mode: DerivativeUpgradeMode;
  accountType: UpgradeAccountType;
  market: string;
  country: string;
};

function cleanText(value: unknown): string {
  return typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
}

export function validateDerivativeUpgradeInput(
  input: DerivativeUpgradeInput,
): { ok: true; value: DerivativeUpgradeChoice } | { ok: false; error: DerivativeUpgradeErrorKey } {
  if (!isDerivativeUpgradeMode(input.mode)) return { ok: false, error: "mode" };
  if (!isUpgradeAccountType(input.accountType)) return { ok: false, error: "accountType" };
  const market = cleanText(input.market);
  const country = cleanText(input.country);
  if (!market || market.length > DERIVATIVE_UPGRADE_MARKET_MAX) return { ok: false, error: "market" };
  if (!country || country.length > DERIVATIVE_UPGRADE_MARKET_MAX) return { ok: false, error: "country" };
  if (input.mode === "give-up" && input.confirmGiveUp !== true && input.confirmGiveUp !== "true") {
    return { ok: false, error: "confirm" };
  }
  return {
    ok: true,
    value: { mode: input.mode, accountType: input.accountType, market, country },
  };
}

/** Which FAST Codes the holder has once the new account is paid. */
export function fastCodesAfterUpgrade(input: {
  mode: DerivativeUpgradeMode;
  derivativeFastCode: string;
  newFastCode: string;
}): { active: string[]; retired: string[] } {
  const derivative = normCode(input.derivativeFastCode);
  const next = normCode(input.newFastCode);
  if (input.mode === "keep") return { active: [derivative, next], retired: [] };
  return { active: [next], retired: [derivative] };
}

/** Steps to run after payment. Pure, so the rules are tested without a database. */
export function derivativeUpgradeCompletionSteps(input: {
  mode: DerivativeUpgradeMode;
  derivativeFastCode: string;
  rootFastCode: string | null;
}): Array<
  | { kind: "release-from-root"; derivativeFastCode: string; rootFastCode: string }
  | { kind: "retire-fast-code"; fastCode: string }
  | { kind: "mark-completed" }
> {
  if (input.mode === "keep") return [{ kind: "mark-completed" }];
  const derivative = normCode(input.derivativeFastCode);
  const root = normCode(input.rootFastCode);
  return [
    ...(root ? [{ kind: "release-from-root" as const, derivativeFastCode: derivative, rootFastCode: root }] : []),
    { kind: "retire-fast-code" as const, fastCode: derivative },
    { kind: "mark-completed" as const },
  ];
}

export function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? values[key] : match,
  );
}

const EN = {
  tabLabel: "Upgrade to Root",
  pageTitle: "Upgrade to a Root-level account",
  intro:
    "You hold a Derivative Account under the Root Account {root}. You can open your own Root-level account in any market, near home or anywhere in the world, and choose whether to keep your Derivative status in your home market.",
  introNoRoot:
    "You hold a Derivative Account. You can open your own Root-level account in any market, near home or anywhere in the world, and choose whether to keep your Derivative status in your home market.",
  currentCode: "Your Derivative FAST Code™",
  rootCode: "Assigned to Root Account",
  homeMarket: "Home market",
  stepStatus: "1. Your Derivative status",
  keepTitle: "Keep my Derivative status",
  keepBody:
    "You stay a Derivative under {root} in your home market, and your PINs there keep populating that Root Account's Mapsite. Your Derivative Account (CAD 200 per year) continues. You get a second FAST Code™ for your own account in the new market, so you hold two FAST Codes™.",
  giveUpTitle: "Give up my Derivative status",
  giveUpBody:
    "You leave {root} and continue with your own Root-level account only. You get a new FAST Code™ for it. Your Derivative FAST Code™ {code} is retired once the new account is paid, so you hold one FAST Code™.",
  stepAccount: "2. Your new account",
  accountTypes: {
    root: { title: "Root Account™", body: "For brokers and brokerages. CAD 1,000 per year." },
    adpro: { title: "Adpro™ Account", body: "For product and service providers: mortgage brokers, lawyers, inspectors and more. CAD 1,000 per year." },
    fsbo: { title: "FSBO Account", body: "For owners selling their own property. CAD 1,000 per year." },
  },
  stepMarket: "3. Your new market",
  marketLabel: "Market (city or region)",
  marketPlaceholder: "Punta Cana",
  countryLabel: "Country",
  countryPlaceholder: "Dominican Republic",
  marketHint: "Any place in the world. It does not have to be near your home market.",
  marketHintGiveUp: "Your home market or any other place in the world.",
  newCode: "Your new FAST Code™",
  newCodePreview: "{code} is the next free FAST Code™ for your initials. It is reserved for you when you continue.",
  newCodeUnknown: "Your new FAST Code™ is assigned from your initials when you continue.",
  confirmGiveUp: "I understand that I will no longer be a Derivative under {root}.",
  summaryKeep:
    "After the upgrade you hold two FAST Codes™: {old} stays your Derivative FAST Code™ under {root}, and {new} is your own {type} in {market}.",
  summaryGiveUp:
    "After the upgrade you hold one FAST Code™: {new}, for your own {type} in {market}. {old} is retired.",
  submit: "Reserve my FAST Code™ and continue",
  working: "Reserving your FAST Code™…",
  doneTitle: "Your new FAST Code™ {code} is reserved",
  doneBody: "Complete the checkout for your {type} to activate it. Use the same email address as your Mapsite.",
  checkout: "Continue to checkout",
  backToMapsite: "Back to my Mapsite",
  openUpgrade: "Open Upgrade to Root",
  panelIntro:
    "Open your own Root-level account in another market, with or without giving up your Derivative status in your home market.",
  notDerivativeTitle: "Upgrade to Root is for Derivative Account holders",
  notDerivativeBody:
    "This Mapsite is not a Derivative under a Root Account, so there is nothing to upgrade here. To add a new account, use Register on the Tsplits™ homepage.",
  errors: {
    mode: "Choose whether you keep or give up your Derivative status.",
    accountType: "Choose the type of your new account.",
    market: "Enter the market for your new account.",
    country: "Enter the country of your new market.",
    confirm: "Confirm that you will no longer be a Derivative under your Root Account.",
    notAllowed: "Sign in to your Mapsite to upgrade.",
    notDerivative: "This Mapsite is not a Derivative Account.",
    generic: "Your FAST Code™ could not be reserved. Please try again.",
  },
};

export type DerivativeUpgradeCopy = typeof EN;

const DE: DerivativeUpgradeCopy = {
  tabLabel: "Upgrade zu Root",
  pageTitle: "Upgrade zu einem Konto auf Root-Ebene",
  intro:
    "Sie haben ein Derivative-Konto unter dem Root-Konto {root}. Sie können in jedem Markt ein eigenes Konto auf Root-Ebene eröffnen, in der Nähe oder irgendwo auf der Welt, und selbst entscheiden, ob Sie Ihren Derivative-Status in Ihrem Heimatmarkt behalten.",
  introNoRoot:
    "Sie haben ein Derivative-Konto. Sie können in jedem Markt ein eigenes Konto auf Root-Ebene eröffnen, in der Nähe oder irgendwo auf der Welt, und selbst entscheiden, ob Sie Ihren Derivative-Status in Ihrem Heimatmarkt behalten.",
  currentCode: "Ihr Derivative FAST Code™",
  rootCode: "Zugeordnet zum Root-Konto",
  homeMarket: "Heimatmarkt",
  stepStatus: "1. Ihr Derivative-Status",
  keepTitle: "Derivative-Status behalten",
  keepBody:
    "Sie bleiben Derivative unter {root} in Ihrem Heimatmarkt, und Ihre PINs dort erscheinen weiterhin auf der Mapsite dieses Root-Kontos. Ihr Derivative-Konto (CAD 200 pro Jahr) läuft weiter. Für Ihr eigenes Konto im neuen Markt erhalten Sie einen zweiten FAST Code™, Sie haben also zwei FAST Codes™.",
  giveUpTitle: "Derivative-Status aufgeben",
  giveUpBody:
    "Sie verlassen {root} und führen nur noch Ihr eigenes Konto auf Root-Ebene. Dafür erhalten Sie einen neuen FAST Code™. Ihr Derivative FAST Code™ {code} wird stillgelegt, sobald das neue Konto bezahlt ist, Sie haben also einen FAST Code™.",
  stepAccount: "2. Ihr neues Konto",
  accountTypes: {
    root: { title: "Root Account™", body: "Für Makler und Maklerbüros. CAD 1.000 pro Jahr." },
    adpro: { title: "Adpro™-Konto", body: "Für Anbieter von Produkten und Dienstleistungen: Hypothekenmakler, Anwälte, Gutachter und mehr. CAD 1.000 pro Jahr." },
    fsbo: { title: "FSBO-Konto", body: "Für Eigentümer, die ihre Immobilie selbst verkaufen. CAD 1.000 pro Jahr." },
  },
  stepMarket: "3. Ihr neuer Markt",
  marketLabel: "Markt (Stadt oder Region)",
  marketPlaceholder: "Punta Cana",
  countryLabel: "Land",
  countryPlaceholder: "Dominikanische Republik",
  marketHint: "Jeder Ort der Welt. Er muss nicht in der Nähe Ihres Heimatmarkts liegen.",
  marketHintGiveUp: "Ihr Heimatmarkt oder jeder andere Ort der Welt.",
  newCode: "Ihr neuer FAST Code™",
  newCodePreview: "{code} ist der nächste freie FAST Code™ für Ihre Initialen. Er wird für Sie reserviert, wenn Sie fortfahren.",
  newCodeUnknown: "Ihr neuer FAST Code™ wird aus Ihren Initialen vergeben, wenn Sie fortfahren.",
  confirmGiveUp: "Mir ist bewusst, dass ich danach kein Derivative mehr unter {root} bin.",
  summaryKeep:
    "Nach dem Upgrade haben Sie zwei FAST Codes™: {old} bleibt Ihr Derivative FAST Code™ unter {root}, und {new} ist Ihr eigenes {type} in {market}.",
  summaryGiveUp:
    "Nach dem Upgrade haben Sie einen FAST Code™: {new}, für Ihr eigenes {type} in {market}. {old} wird stillgelegt.",
  submit: "FAST Code™ reservieren und fortfahren",
  working: "Ihr FAST Code™ wird reserviert…",
  doneTitle: "Ihr neuer FAST Code™ {code} ist reserviert",
  doneBody: "Schließen Sie den Checkout für Ihr {type} ab, um ihn zu aktivieren. Verwenden Sie dieselbe E-Mail-Adresse wie für Ihre Mapsite.",
  checkout: "Weiter zum Checkout",
  backToMapsite: "Zurück zu meiner Mapsite",
  openUpgrade: "Upgrade zu Root öffnen",
  panelIntro:
    "Eröffnen Sie Ihr eigenes Konto auf Root-Ebene in einem anderen Markt, mit oder ohne Aufgabe Ihres Derivative-Status im Heimatmarkt.",
  notDerivativeTitle: "Upgrade zu Root ist für Inhaber eines Derivative-Kontos",
  notDerivativeBody:
    "Diese Mapsite ist kein Derivative unter einem Root-Konto, daher gibt es hier nichts zu upgraden. Für ein neues Konto nutzen Sie Register auf der Tsplits™ Startseite.",
  errors: {
    mode: "Wählen Sie, ob Sie Ihren Derivative-Status behalten oder aufgeben.",
    accountType: "Wählen Sie die Art Ihres neuen Kontos.",
    market: "Geben Sie den Markt für Ihr neues Konto ein.",
    country: "Geben Sie das Land Ihres neuen Markts ein.",
    confirm: "Bestätigen Sie, dass Sie danach kein Derivative mehr unter Ihrem Root-Konto sind.",
    notAllowed: "Melden Sie sich bei Ihrer Mapsite an, um das Upgrade zu starten.",
    notDerivative: "Diese Mapsite ist kein Derivative-Konto.",
    generic: "Ihr FAST Code™ konnte nicht reserviert werden. Bitte versuchen Sie es erneut.",
  },
};

export function derivativeUpgradeCopy(locale: Locale | string | null | undefined): DerivativeUpgradeCopy {
  return locale === "de" ? DE : EN;
}

export const DERIVATIVE_UPGRADE_COPY = { en: EN, de: DE } as const;
