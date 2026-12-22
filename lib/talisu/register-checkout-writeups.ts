/**
 * Register checkout left-side write-ups (Ralf, Dec 22 2026).
 * Account pages use Ralf's exact copy with all pricing removed (Arun).
 * PIN / TEB / TVA / TTV pages use the public SamCart product Details text.
 */

export type CheckoutWriteupBlock =
  | { kind: "h"; text: string }
  | { kind: "p"; text: string }
  | { kind: "list"; items: readonly string[] };

/** Shared by /register/root and the other account checkouts. Pricing removed. */
export const REGISTER_ACCOUNT_WRITEUP: readonly CheckoutWriteupBlock[] = [
  { kind: "h", text: "ACCOUNT POLICY" },
  {
    kind: "list",
    items: [
      "Registration required:",
      "In-house advertising for Root Mapsites;",
      "Multi PIN to Root Mapsite for Derivative Accounts;",
      "Single PIN upgradable to Derivative for FSBO Accounts;",
      "Single PIN upgradable to Root for Adpro Accounts;",
      "We charge no real estate or referral fees.",
    ],
  },
  { kind: "h", text: "PIN OPTIONS UPON REGISTRATION" },
  { kind: "p", text: "PIN - Point of Interest Nodes: prospects can express interest." },
  {
    kind: "list",
    items: [
      "Includes access to the DIY in-app eBook maker.",
      "Weekly commitment to ensure sold PINs do not remain pinned past 7 days.",
    ],
  },
  { kind: "p", text: "TEB - Tsplits eBooks" },
  { kind: "p", text: "Flip books made in app. by uploading PDF files; or using the eBook Maker." },
  {
    kind: "list",
    items: [
      "Full service ‘made for you’ upgrade per eBook.",
      "Weekly commitment to ensure sold PINs do not remain pinned past 7 days.",
    ],
  },
  { kind: "p", text: "TVA - Tsplits Value Added" },
  { kind: "p", text: "Flip books converted to “talkie\" presentations." },
  {
    kind: "list",
    items: [
      "Single PIN TVA upgrades.",
      "Weekly commitment to ensure sold PINs do not remain pinned past 7 days.",
    ],
  },
  { kind: "p", text: "TTV - Tsplits Television" },
  { kind: "p", text: "TVAs upgraded to Infomercials that can be broadcast and scheduled." },
  {
    kind: "list",
    items: [
      "Single PIN TTV upgrades.",
      "Weekly commitment to ensure sold PINs do not remain pinned past 7 days.",
    ],
  },
  { kind: "h", text: "DELIVERABLES" },
  {
    kind: "list",
    items: [
      "PIN flags contain URL, TEB, TVA and TTV links.",
      "URL: links you specify.",
      "TEB: standard 20 page \"Centrefolds\" eBooks you generate from PDFs or in app (more pages optional).",
      "TVA: eBooks converted to 10 slide “talkie” presentations.",
      "TTV: Infomercials that can be broadcast and scheduled as in-house online TV Channels (some account upgrades required).",
      "Supply side access to steel structure \"Space Capsules\".",
      "DIY placement and finishing.",
    ],
  },
  {
    kind: "p",
    text: "Disclaimer: we are advertisers and suppliers of space capsules only. You rent, lease, sell or build directly through professionals of your choice.",
  },
];

const PIN_DELIVERABLES: readonly CheckoutWriteupBlock[] = [
  { kind: "h", text: "DELIVERABLES" },
  { kind: "p", text: "PIN flags contain URL, TEB, TVA and TTV links." },
  {
    kind: "list",
    items: [
      "URL: a link you specify.",
      "TEB: a 20 page eBook (more pages optional).",
      "TVA: that eBook converted to an (up to) 10 slides virtual walk-through.",
      "TTV: that walk-through converted to an Infomercial to be scheduled and broadcast by your In-House Online TV Channel (some extra cost account upgrades required).",
    ],
  },
  { kind: "p", text: "Supply side access to steel structure Space Capsules." },
  { kind: "list", items: ["DIY placement and finishing, including as tiny homes."] },
  {
    kind: "p",
    text: "Disclaimer: we are advertisers and suppliers of space capsules only. You rent, lease, sell or build directly through professionals of your choice.",
  },
];

/** SamCart pinpin Details, Register single PIN. */
export const REGISTER_PIN_WRITEUP: readonly CheckoutWriteupBlock[] = [
  { kind: "h", text: "PIN POLICIES" },
  {
    kind: "list",
    items: [
      "Registered Account required.",
      "We charge no real estate or referral fees for successful sales.",
    ],
  },
  { kind: "h", text: "UPGRADES" },
  { kind: "p", text: "PIN - Place Of Interest Nodes" },
  { kind: "p", text: "Flip books you make yourself by uploading PDF files, or in app." },
  {
    kind: "list",
    items: ["Single PIN - no additional charge.", "$7 per week, weekly commitment."],
  },
  { kind: "p", text: "TVA - Tsplits Value Added" },
  { kind: "p", text: "Flip books converted to virtual walk through presentations." },
  {
    kind: "list",
    items: ["One time $200 charge for single PIN TVA upgrades.", "Does not apply."],
  },
  { kind: "p", text: "TTV - Tsplits Television" },
  { kind: "p", text: "Infomercials scheduled and broadcast to draw specific audiences." },
  {
    kind: "list",
    items: ["One time $500 charge per single PIN TTV upgrades.", "Does not apply."],
  },
  ...PIN_DELIVERABLES,
];

/** SamCart tebpin Details. */
export const REGISTER_TEB_WRITEUP: readonly CheckoutWriteupBlock[] = [
  { kind: "h", text: "TEB POLICIES" },
  {
    kind: "list",
    items: [
      "Registered Account required.",
      "We charge no real estate or referral fees for successful sales.",
    ],
  },
  { kind: "h", text: "UPGRADES" },
  { kind: "p", text: "TEB - Tsplits E-Books" },
  { kind: "p", text: "Flip books made for you: you supply the images and captions." },
  {
    kind: "list",
    items: ["One time $50 charge for a single PIN TVA upgrade.", "$7 per week, weekly commitment."],
  },
  { kind: "p", text: "TVA - Tsplits Value Added" },
  { kind: "p", text: "Flip books converted to virtual walk through presentations." },
  {
    kind: "list",
    items: ["One time $200 charge for single PIN TVA upgrades.", "Does not apply."],
  },
  { kind: "p", text: "TTV - Tsplits Television" },
  { kind: "p", text: "Infomercials scheduled and broadcast to draw specific audiences." },
  {
    kind: "list",
    items: ["One time $500 charge per single PIN TTV upgrades.", "Does not apply."],
  },
  ...PIN_DELIVERABLES,
];

/** SamCart tvapin Details. */
export const REGISTER_TVA_WRITEUP: readonly CheckoutWriteupBlock[] = [
  { kind: "h", text: "TVA POLICIES" },
  {
    kind: "list",
    items: [
      "Registered Account required.",
      "We charge no real estate or referral fees for successful sales.",
    ],
  },
  { kind: "h", text: "UPGRADES" },
  { kind: "p", text: "TEB - Tsplits E-Books" },
  { kind: "p", text: "Flip books made for you: you supply the images and captions." },
  {
    kind: "list",
    items: ["One time $50 charge for a single PIN TVA upgrade.", "Does not apply."],
  },
  { kind: "p", text: "TVA - Tsplits Value Added" },
  { kind: "p", text: "Flip books converted to virtual walk through presentations." },
  {
    kind: "list",
    items: ["One time $200 charge for single PIN TVA upgrades.", "$7 per week, weekly commitment."],
  },
  { kind: "p", text: "TTV - Tsplits Television" },
  { kind: "p", text: "Infomercials scheduled and broadcast to draw specific audiences." },
  {
    kind: "list",
    items: ["One time $500 charge per single PIN TTV upgrades.", "Does not apply."],
  },
  ...PIN_DELIVERABLES,
];

/** SamCart ttvpin Details. */
export const REGISTER_TTV_WRITEUP: readonly CheckoutWriteupBlock[] = [
  { kind: "h", text: "TTV POLICIES" },
  {
    kind: "list",
    items: [
      "Registered Account required.",
      "We charge no real estate or referral fees for successful sales.",
    ],
  },
  { kind: "h", text: "UPGRADES" },
  { kind: "p", text: "TEB - Tsplits E-Books" },
  { kind: "p", text: "Flip books made for you: you supply the images and captions." },
  {
    kind: "list",
    items: ["One time $50 charge for a single PIN TVA upgrade.", "Does not apply."],
  },
  { kind: "p", text: "TVA - Tsplits Value Added" },
  { kind: "p", text: "Flip books converted to virtual walk through presentations." },
  {
    kind: "list",
    items: ["One time $200 charge for single PIN TVA upgrades.", "Does not apply."],
  },
  { kind: "p", text: "TTV - Tsplits Television" },
  { kind: "p", text: "Infomercials scheduled and broadcast to draw specific audiences." },
  {
    kind: "list",
    items: ["One time $500 charge per single PIN TTV upgrades.", "$7 per week, weekly commitment."],
  },
  ...PIN_DELIVERABLES,
];

export const REGISTER_ACCOUNT_WRITEUP_DE: readonly CheckoutWriteupBlock[] = [
  { kind: "h", text: "KONTORICHTLINIE" },
  {
    kind: "list",
    items: [
      "Registrierung erforderlich:",
      "Interne Werbung für Root-Mapsites;",
      "Mehrere PINs auf der Root-Mapsite für Derivative-Konten;",
      "Einzelner PIN, aufrüstbar auf Derivative für FSBO-Konten;",
      "Einzelner PIN, aufrüstbar auf Root für Adpro-Konten;",
      "Wir berechnen keine Immobilien- oder Empfehlungsgebühren.",
    ],
  },
  { kind: "h", text: "PIN-OPTIONEN BEI DER REGISTRIERUNG" },
  { kind: "p", text: "PIN - Point of Interest Nodes: Interessenten können Interesse bekunden." },
  {
    kind: "list",
    items: [
      "Einschließlich Zugang zum DIY-eBook-Maker in der App.",
      "Wöchentliche Bindung, damit verkaufte PINs nicht länger als 7 Tage angepinnt bleiben.",
    ],
  },
  { kind: "p", text: "TEB - Tsplits-eBooks" },
  { kind: "p", text: "Flipbooks in der App durch Hochladen von PDF-Dateien oder mit dem eBook Maker." },
  {
    kind: "list",
    items: [
      "Full-Service-Upgrade „made for you“ je eBook.",
      "Wöchentliche Bindung, damit verkaufte PINs nicht länger als 7 Tage angepinnt bleiben.",
    ],
  },
  { kind: "p", text: "TVA - Tsplits-Mehrwert" },
  { kind: "p", text: "Flipbooks, umgewandelt in „talkie\"-Präsentationen." },
  {
    kind: "list",
    items: [
      "TVA-Upgrades für einzelne PINs.",
      "Wöchentliche Bindung, damit verkaufte PINs nicht länger als 7 Tage angepinnt bleiben.",
    ],
  },
  { kind: "p", text: "TTV - Tsplits-Fernsehen" },
  { kind: "p", text: "TVAs, aufgerüstet zu Infomercials, die gesendet und geplant werden können." },
  {
    kind: "list",
    items: [
      "TTV-Upgrades für einzelne PINs.",
      "Wöchentliche Bindung, damit verkaufte PINs nicht länger als 7 Tage angepinnt bleiben.",
    ],
  },
  { kind: "h", text: "LEISTUNGEN" },
  {
    kind: "list",
    items: [
      "PIN-Flags enthalten URL-, TEB-, TVA- und TTV-Links.",
      "URL: Links, die Sie angeben.",
      "TEB: Standard-eBooks mit 20 Seiten „Centrefolds“, die Sie aus PDFs oder in der App erzeugen (mehr Seiten optional).",
      "TVA: eBooks, umgewandelt in 10-Folien-„talkie“-Präsentationen.",
      "TTV: Infomercials, die als interne Online-TV-Kanäle gesendet und geplant werden können (einige Kontoupgrades erforderlich).",
      "Angebotsseitiger Zugang zu Stahlkonstruktionen „Space Capsules“.",
      "DIY-Aufstellung und Fertigstellung.",
    ],
  },
  {
    kind: "p",
    text: "Hinweis: Wir sind nur Werbetreibende und Lieferanten von Space Capsules. Sie mieten, pachten, verkaufen oder bauen direkt über Fachleute Ihrer Wahl.",
  },
];

const PIN_DELIVERABLES_DE: readonly CheckoutWriteupBlock[] = [
  { kind: "h", text: "LEISTUNGEN" },
  { kind: "p", text: "PIN-Flags enthalten URL-, TEB-, TVA- und TTV-Links." },
  {
    kind: "list",
    items: [
      "URL: ein Link, den Sie angeben.",
      "TEB: ein eBook mit 20 Seiten (mehr Seiten optional).",
      "TVA: dieses eBook, umgewandelt in einen virtuellen Rundgang mit bis zu 10 Folien.",
      "TTV: dieser Rundgang, umgewandelt in ein Infomercial, das von Ihrem internen Online-TV-Kanal geplant und gesendet wird (einige Kontoupgrades gegen Aufpreis erforderlich).",
    ],
  },
  { kind: "p", text: "Angebotsseitiger Zugang zu Stahlkonstruktionen Space Capsules." },
  { kind: "list", items: ["DIY-Aufstellung und Fertigstellung, auch als Tiny Homes."] },
  {
    kind: "p",
    text: "Hinweis: Wir sind nur Werbetreibende und Lieferanten von Space Capsules. Sie mieten, pachten, verkaufen oder bauen direkt über Fachleute Ihrer Wahl.",
  },
];

export const REGISTER_PIN_WRITEUP_DE: readonly CheckoutWriteupBlock[] = [
  { kind: "h", text: "PIN-RICHTLINIEN" },
  {
    kind: "list",
    items: [
      "Registriertes Konto erforderlich.",
      "Wir berechnen keine Immobilien- oder Empfehlungsgebühren für erfolgreiche Verkäufe.",
    ],
  },
  { kind: "h", text: "UPGRADES" },
  { kind: "p", text: "PIN - Place Of Interest Nodes (Interessenpunkte)" },
  { kind: "p", text: "Flipbooks, die Sie selbst durch Hochladen von PDF-Dateien oder in der App erstellen." },
  {
    kind: "list",
    items: ["Einzelner PIN ohne Aufpreis.", "7 $ pro Woche, wöchentliche Bindung."],
  },
  { kind: "p", text: "TVA - Tsplits-Mehrwert" },
  { kind: "p", text: "Flipbooks, umgewandelt in virtuelle Rundgang-Präsentationen." },
  {
    kind: "list",
    items: ["Einmalig 200 $ für TVA-Upgrades einzelner PINs.", "Gilt nicht."],
  },
  { kind: "p", text: "TTV - Tsplits-Fernsehen" },
  { kind: "p", text: "Infomercials, geplant und gesendet, um bestimmte Zielgruppen zu erreichen." },
  {
    kind: "list",
    items: ["Einmalig 500 $ für TTV-Upgrades einzelner PINs.", "Gilt nicht."],
  },
  ...PIN_DELIVERABLES_DE,
];

export const REGISTER_TEB_WRITEUP_DE: readonly CheckoutWriteupBlock[] = [
  { kind: "h", text: "TEB-RICHTLINIEN" },
  {
    kind: "list",
    items: [
      "Registriertes Konto erforderlich.",
      "Wir berechnen keine Immobilien- oder Empfehlungsgebühren für erfolgreiche Verkäufe.",
    ],
  },
  { kind: "h", text: "UPGRADES" },
  { kind: "p", text: "TEB - Tsplits-E-Books" },
  { kind: "p", text: "Flipbooks, die für Sie erstellt werden: Sie liefern die Bilder und Bildunterschriften." },
  {
    kind: "list",
    items: ["Einmalig 50 $ für ein TVA-Upgrade eines einzelnen PINs.", "7 $ pro Woche, wöchentliche Bindung."],
  },
  { kind: "p", text: "TVA - Tsplits-Mehrwert" },
  { kind: "p", text: "Flipbooks, umgewandelt in virtuelle Rundgang-Präsentationen." },
  {
    kind: "list",
    items: ["Einmalig 200 $ für TVA-Upgrades einzelner PINs.", "Gilt nicht."],
  },
  { kind: "p", text: "TTV - Tsplits-Fernsehen" },
  { kind: "p", text: "Infomercials, geplant und gesendet, um bestimmte Zielgruppen zu erreichen." },
  {
    kind: "list",
    items: ["Einmalig 500 $ für TTV-Upgrades einzelner PINs.", "Gilt nicht."],
  },
  ...PIN_DELIVERABLES_DE,
];

export const REGISTER_TVA_WRITEUP_DE: readonly CheckoutWriteupBlock[] = [
  { kind: "h", text: "TVA-RICHTLINIEN" },
  {
    kind: "list",
    items: [
      "Registriertes Konto erforderlich.",
      "Wir berechnen keine Immobilien- oder Empfehlungsgebühren für erfolgreiche Verkäufe.",
    ],
  },
  { kind: "h", text: "UPGRADES" },
  { kind: "p", text: "TEB - Tsplits-E-Books" },
  { kind: "p", text: "Flipbooks, die für Sie erstellt werden: Sie liefern die Bilder und Bildunterschriften." },
  {
    kind: "list",
    items: ["Einmalig 50 $ für ein TVA-Upgrade eines einzelnen PINs.", "Gilt nicht."],
  },
  { kind: "p", text: "TVA - Tsplits-Mehrwert" },
  { kind: "p", text: "Flipbooks, umgewandelt in virtuelle Rundgang-Präsentationen." },
  {
    kind: "list",
    items: ["Einmalig 200 $ für TVA-Upgrades einzelner PINs.", "7 $ pro Woche, wöchentliche Bindung."],
  },
  { kind: "p", text: "TTV - Tsplits-Fernsehen" },
  { kind: "p", text: "Infomercials, geplant und gesendet, um bestimmte Zielgruppen zu erreichen." },
  {
    kind: "list",
    items: ["Einmalig 500 $ für TTV-Upgrades einzelner PINs.", "Gilt nicht."],
  },
  ...PIN_DELIVERABLES_DE,
];

export const REGISTER_TTV_WRITEUP_DE: readonly CheckoutWriteupBlock[] = [
  { kind: "h", text: "TTV-RICHTLINIEN" },
  {
    kind: "list",
    items: [
      "Registriertes Konto erforderlich.",
      "Wir berechnen keine Immobilien- oder Empfehlungsgebühren für erfolgreiche Verkäufe.",
    ],
  },
  { kind: "h", text: "UPGRADES" },
  { kind: "p", text: "TEB - Tsplits-E-Books" },
  { kind: "p", text: "Flipbooks, die für Sie erstellt werden: Sie liefern die Bilder und Bildunterschriften." },
  {
    kind: "list",
    items: ["Einmalig 50 $ für ein TVA-Upgrade eines einzelnen PINs.", "Gilt nicht."],
  },
  { kind: "p", text: "TVA - Tsplits-Mehrwert" },
  { kind: "p", text: "Flipbooks, umgewandelt in virtuelle Rundgang-Präsentationen." },
  {
    kind: "list",
    items: ["Einmalig 200 $ für TVA-Upgrades einzelner PINs.", "Gilt nicht."],
  },
  { kind: "p", text: "TTV - Tsplits-Fernsehen" },
  { kind: "p", text: "Infomercials, geplant und gesendet, um bestimmte Zielgruppen zu erreichen." },
  {
    kind: "list",
    items: ["Einmalig 500 $ für TTV-Upgrades einzelner PINs.", "7 $ pro Woche, wöchentliche Bindung."],
  },
  ...PIN_DELIVERABLES_DE,
];
