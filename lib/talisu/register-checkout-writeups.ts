/**
 * Register checkout left-side write-ups (Ralf, Dec 22 2026).
 * Every Register checkout uses the same Policies summary.
 */

export type CheckoutWriteupBlock =
  | { kind: "title"; text: string }
  | { kind: "h"; text: string }
  | { kind: "p"; text: string }
  | { kind: "list"; items: readonly string[] };

/** Shared by every Register checkout page. Ralf's replacement Policies text. */
export const REGISTER_POLICIES_WRITEUP: readonly CheckoutWriteupBlock[] = [
  { kind: "title", text: "TOS Summary" },
  { kind: "h", text: "ACCOUNT POLICIES" },
  { kind: "p", text: "Registration required:" },
  {
    kind: "list",
    items: [
      "In-house advertising platform for Root Mapsites;",
      "Multi PIN insertions on Root Mapsite for Derivative Accounts;",
      "Single PIN Mapsites upgradable for FSBO Accounts;",
      "Single PIN Mapsites upgradable for Adpro Accounts;",
    ],
  },
  { kind: "p", text: "We charge no real estate or referral fees." },
  {
    kind: "p",
    text: "Weekly PIN commitment to ensure sold inventory is removed promptly.",
  },
  { kind: "h", text: "DELIVERABLES" },
  {
    kind: "p",
    text: "PIN flags contain URL, TEB, TVA, TTV, VITAL DATA and EXPRESS INTEREST links.",
  },
  {
    kind: "list",
    items: [
      "URL: links you specify (i.e.: links to Listings).",
      'TEB: (up to) 20 page "Centrefolds" eBooks.',
      "TVA: eBooks converted to (up to) 10 slide “talkie” presentations.",
      "TTV: “Talkie” presentations converted to Infomercials (avatar and account upgrades required).",
      "VITAL DATA: particulars for FSBO and Adpro.",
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
  { kind: "title", text: "AGB-Zusammenfassung" },
  { kind: "h", text: "KONTORICHTLINIEN" },
  { kind: "p", text: "Registrierung erforderlich:" },
  {
    kind: "list",
    items: [
      "Interne Werbeplattform für Root-Mapsites;",
      "Multi-PIN-Einträge auf der Root-Mapsite für Derivative-Konten;",
      "Einzel-PIN-Mapsites, aufrüstbar für FSBO-Konten;",
      "Einzel-PIN-Mapsites, aufrüstbar für Adpro-Konten;",
    ],
  },
  { kind: "p", text: "Wir berechnen keine Immobilien- oder Empfehlungsgebühren." },
  {
    kind: "p",
    text: "Wöchentliche PIN-Bindung, damit verkaufter Bestand zeitnah entfernt wird.",
  },
  { kind: "h", text: "LEISTUNGEN" },
  {
    kind: "p",
    text: "PIN-Flags enthalten URL-, TEB-, TVA-, TTV-, VITAL DATA- und EXPRESS INTEREST-Links.",
  },
  {
    kind: "list",
    items: [
      "URL: Links, die Sie angeben (d. h.: Links zu Inseraten).",
      "TEB: (bis zu) 20-seitige „Centrefolds“-eBooks.",
      "TVA: eBooks, umgewandelt in (bis zu) 10-Folien-„talkie“-Präsentationen.",
      "TTV: „Talkie“-Präsentationen, umgewandelt in Infomercials (Avatar und Kontoupgrades erforderlich).",
      "VITAL DATA: Angaben für FSBO und Adpro.",
      "INTERESSE BEKUNDEN: Interessenten kommunizieren mit IHNEN.",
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
