/**
 * Register checkout left-side write-ups (Ralf, Dec 22 2026).
 * Every Register checkout uses the same Policies summary.
 */

export type CheckoutWriteupBlock =
  | { kind: "h"; text: string }
  | { kind: "p"; text: string }
  | { kind: "list"; items: readonly string[] };

/** Shared by every Register checkout page. Ralf's replacement Policies text. */
export const REGISTER_POLICIES_WRITEUP: readonly CheckoutWriteupBlock[] = [
  { kind: "h", text: "ACCOUNT POLICIES" },
  { kind: "p", text: "Registration required:" },
  {
    kind: "list",
    items: [
      "In-house advertising for Root Mapsites;",
      "Multi PIN Root Mapsite for Derivative Accounts;",
      "Single PIN upgradable to Derivative for FSBO Accounts;",
      "Single PIN upgradable to Root for Adpro Accounts;",
    ],
  },
  { kind: "p", text: "We charge no real estate or referral fees." },
  {
    kind: "p",
    text: "Weekly commitment to ensure sold properties are removed in a timely manner.",
  },
  { kind: "h", text: "DELIVERABLES" },
  {
    kind: "p",
    text: "PIN flags contain URL, TEB, TVA, TTV, VITAL DATA and EXPRESS INTEREST links.",
  },
  {
    kind: "list",
    items: [
      "URL: links you specify (i.e.: property details).",
      'TEB: (up to) 20 page "Centrefolds" eBooks.',
      "TVA: eBooks converted to (up to) 10 slide “talkie” presentations.",
      "TTV: “Talkie” presentations converted to Infomercials (some account upgrades required).",
      "VITAL DATA: particulars, if URL does NOT access an industry link.",
      "EXPRESS AN INTEREST: prospects communicate with YOU.",
    ],
  },
  {
    kind: "p",
    text: 'Bonus: supply side access to "Space Capsules” for DIY placement and finishing (where available).',
  },
  {
    kind: "p",
    text: "Disclaimer: we are advertisers and suppliers of space capsules only. You rent, lease, sell or build directly through professionals of your choice.",
  },
];

/** German translation of the shared Policies summary. */
export const REGISTER_POLICIES_WRITEUP_DE: readonly CheckoutWriteupBlock[] = [
  { kind: "h", text: "KONTORICHTLINIEN" },
  { kind: "p", text: "Registrierung erforderlich:" },
  {
    kind: "list",
    items: [
      "Interne Werbung für Root-Mapsites;",
      "Multi-PIN-Root-Mapsite für Derivative-Konten;",
      "Einzelner PIN, aufrüstbar auf Derivative für FSBO-Konten;",
      "Einzelner PIN, aufrüstbar auf Root für Adpro-Konten;",
    ],
  },
  { kind: "p", text: "Wir berechnen keine Immobilien- oder Empfehlungsgebühren." },
  {
    kind: "p",
    text: "Wöchentliche Bindung, damit verkaufte Immobilien zeitnah entfernt werden.",
  },
  { kind: "h", text: "LEISTUNGEN" },
  {
    kind: "p",
    text: "PIN-Flags enthalten URL-, TEB-, TVA-, TTV-, Vital-Data- und Interesse-bekunden-Links.",
  },
  {
    kind: "list",
    items: [
      "URL: Links, die Sie angeben (d. h.: Objektdetails).",
      "TEB: (bis zu) 20-seitige „Centrefolds“-eBooks.",
      "TVA: eBooks, umgewandelt in (bis zu) 10-Folien-„talkie“-Präsentationen.",
      "TTV: „Talkie“-Präsentationen, umgewandelt in Infomercials (einige Kontoupgrades erforderlich).",
      "Vital Data: Angaben, falls die URL KEINEN Branchenlink öffnet.",
      "Interesse bekunden: Interessenten kommunizieren mit IHNEN.",
    ],
  },
  {
    kind: "p",
    text: "Bonus: angebotsseitiger Zugang zu „Space Capsules“ für DIY-Aufstellung und Fertigstellung (wo verfügbar).",
  },
  {
    kind: "p",
    text: "Hinweis: Wir sind nur Werbetreibende und Lieferanten von Space Capsules. Sie mieten, pachten, verkaufen oder bauen direkt über Fachleute Ihrer Wahl.",
  },
];

export const REGISTER_ACCOUNT_WRITEUP = REGISTER_POLICIES_WRITEUP;
export const REGISTER_PIN_WRITEUP = REGISTER_POLICIES_WRITEUP;
export const REGISTER_TEB_WRITEUP = REGISTER_POLICIES_WRITEUP;
export const REGISTER_TVA_WRITEUP = REGISTER_POLICIES_WRITEUP;
export const REGISTER_TTV_WRITEUP = REGISTER_POLICIES_WRITEUP;

export const REGISTER_ACCOUNT_WRITEUP_DE = REGISTER_POLICIES_WRITEUP_DE;
export const REGISTER_PIN_WRITEUP_DE = REGISTER_POLICIES_WRITEUP_DE;
export const REGISTER_TEB_WRITEUP_DE = REGISTER_POLICIES_WRITEUP_DE;
export const REGISTER_TVA_WRITEUP_DE = REGISTER_POLICIES_WRITEUP_DE;
export const REGISTER_TTV_WRITEUP_DE = REGISTER_POLICIES_WRITEUP_DE;
