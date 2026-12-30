import type { OutreachCrmRole, OutreachCrmStatus } from "./model";
import type { OutreachCrmSavedView } from "./filters";

export type OutreachCrmCopy = {
  nav: string;
  kicker: string;
  title: string;
  subtitle: string;
  objectTitle: string;
  recordCount: string;
  addContact: string;
  newRecord: string;
  importCsv: string;
  listView: string;
  savedViewLabel: Record<OutreachCrmSavedView, string>;
  searchHint: string;
  search: string;
  filters: string;
  hideFilters: string;
  tableView: string;
  kanbanView: string;
  ownersOnly: string;
  hasCell: string;
  market: string;
  province: string;
  status: string;
  allMarkets: string;
  allProvinces: string;
  allStatuses: string;
  onePerMarket: string;
  allContacts: string;
  applyFilters: string;
  clearFilters: string;
  researchSample: string;
  targetMarkets: string;
  empty: string;
  emptyFiltered: string;
  loadError: string;
  storageMissing: string;
  ownerName: string;
  role: string;
  cellPhone: string;
  officePhone: string;
  email: string;
  brokerage: string;
  country: string;
  address: string;
  listings: string;
  listingAddress: string;
  listingUrl: string;
  addListing: string;
  sources: string;
  sourceUrl: string;
  sourceLabel: string;
  sourceDate: string;
  addSource: string;
  notes: string;
  lastContacted: string;
  save: string;
  saving: string;
  saved: string;
  create: string;
  back: string;
  edit: string;
  sendNiceListing: string;
  previewTitle: string;
  previewSend: string;
  previewCancel: string;
  sending: string;
  sent: string;
  testRouteNotice: string;
  liveRouteNotice: string;
  intendedRecipient: string;
  actualRecipients: string;
  subject: string;
  body: string;
  chooseListing: string;
  blockedQuebec: string;
  heldNovaScotia: string;
  heldUntil: string;
  alreadyEmailed: string;
  needListing: string;
  needEmail: string;
  duplicateBrokerage: string;
  duplicateWarn: string;
  csvTitle: string;
  csvHelp: string;
  csvPreview: string;
  csvImport: string;
  csvChoose: string;
  csvEmpty: string;
  csvMissing: string;
  csvDuplicate: string;
  csvBlocked: string;
  csvHeld: string;
  csvReady: string;
  csvImported: string;
  holdTitle: string;
  holdHelp: string;
  holdSave: string;
  timeline: string;
  timelineEmpty: string;
  meetingAisha: string;
  meetingWebster: string;
  followUp: string;
  todo: string;
  sentEmail: string;
  inboundEmail: string;
  openCall: string;
  openItem: string;
  selected: string;
  changeStatus: string;
  markSample: string;
  applyBulk: string;
  copyPhone: string;
  copied: string;
  pageOf: string;
  previousPage: string;
  nextPage: string;
  detailsTab: string;
  relatedTab: string;
  highlights: string;
  pathLabel: string;
  logCall: string;
  newTask: string;
  logNote: string;
  composerHint: string;
  composerSave: string;
  upcoming: string;
  past: string;
  activitySaved: string;
  emptyRelated: string;
  noListings: string;
  noSources: string;
  cancel: string;
  roleLabel: Record<OutreachCrmRole, string>;
  statusLabel: Record<OutreachCrmStatus, string>;
};

export const OUTREACH_CRM_COPY: Record<"en" | "de", OutreachCrmCopy> = {
  en: {
    nav: "CRM",
    kicker: "CRM",
    title: "Outreach CRM",
    subtitle: "One contact per brokerage owner. Tsplits™ outreach stays on this admin page.",
    objectTitle: "Brokerage Owners",
    recordCount: "records",
    addContact: "Add contact",
    newRecord: "New",
    importCsv: "Import",
    listView: "List view",
    savedViewLabel: {
      all: "All owners",
      has_cell: "Has cell",
      research_sample: "Research sample",
      one_per_market: "One per market",
      needs_sms: "Needs SMS",
      not_contacted: "Not contacted",
    },
    searchHint: "Search owner, brokerage, market, email, phone",
    search: "Search",
    filters: "Filters",
    hideFilters: "Hide filters",
    tableView: "Table",
    kanbanView: "Kanban",
    ownersOnly: "Owner-broker and founder-owner only",
    hasCell: "Has cell number",
    market: "Market",
    province: "Province",
    status: "Status",
    allMarkets: "All markets",
    allProvinces: "All provinces",
    allStatuses: "All statuses",
    onePerMarket: "One per market",
    allContacts: "All contacts",
    applyFilters: "Apply filters",
    clearFilters: "Clear filters",
    researchSample: "Research sample",
    targetMarkets: "Target about 60 markets.",
    empty: "No contacts yet. Add a brokerage owner or import a CSV.",
    emptyFiltered: "No contacts match these filters.",
    loadError: "The CRM list could not be loaded.",
    storageMissing: "CRM storage is not ready yet. Apply the outreach CRM migration, then refresh.",
    ownerName: "Owner name",
    role: "Role",
    cellPhone: "Cell phone",
    officePhone: "Office phone",
    email: "Email",
    brokerage: "Brokerage",
    country: "Country",
    address: "Address",
    listings: "Listing addresses",
    listingAddress: "Listing address",
    listingUrl: "Listing URL",
    addListing: "Add listing",
    sources: "Data sources",
    sourceUrl: "Source URL",
    sourceLabel: "Label",
    sourceDate: "Date fetched",
    addSource: "Add source",
    notes: "Notes",
    lastContacted: "Last contacted",
    save: "Save",
    saving: "Saving",
    saved: "Contact saved.",
    create: "Create contact",
    back: "Back to CRM",
    edit: "Edit",
    sendNiceListing: "Send Nice Listing",
    previewTitle: "Nice Listing preview",
    previewSend: "Send",
    previewCancel: "Cancel",
    sending: "Sending",
    sent: "Nice Listing sent.",
    testRouteNotice: "Testing is on. This send goes to the test addresses instead of the brokerage.",
    liveRouteNotice: "This send goes to the brokerage email.",
    intendedRecipient: "Brokerage email",
    actualRecipients: "Actual recipients",
    subject: "Subject",
    body: "Message",
    chooseListing: "Listing for this email",
    blockedQuebec: "Quebec is blocked: French only.",
    heldNovaScotia: "Nova Scotia is held until the date below.",
    heldUntil: "held until",
    alreadyEmailed: "This brokerage already received a Nice Listing email.",
    needListing: "Add a listing address before sending.",
    needEmail: "Add a brokerage email before sending.",
    duplicateBrokerage: "A contact for this brokerage already exists.",
    duplicateWarn: "This brokerage is already in the CRM. A second contact is blocked.",
    csvTitle: "CSV import",
    csvHelp: "Columns: brokerage, contact_name, role, email, phone, city, province, address, date_found.",
    csvPreview: "Preview import",
    csvImport: "Import rows",
    csvChoose: "Choose CSV file",
    csvEmpty: "Choose a CSV file to preview.",
    csvMissing: "The CSV needs the columns brokerage, contact_name, role, email, phone, city, province, address, date_found.",
    csvDuplicate: "Duplicate brokerage",
    csvBlocked: "Blocked",
    csvHeld: "Held",
    csvReady: "Ready",
    csvImported: "Import finished.",
    holdTitle: "Nova Scotia hold",
    holdHelp: "Nova Scotia stays held until this date.",
    holdSave: "Save hold date",
    timeline: "Activity",
    timelineEmpty: "No calls, follow-ups, to-dos, or emails match this contact yet.",
    meetingAisha: "Meetings by Aisha",
    meetingWebster: "Meetings by Webster",
    followUp: "Follow-up",
    todo: "To-do",
    sentEmail: "Sent email",
    inboundEmail: "Inbound email",
    openCall: "Open call",
    openItem: "Open",
    selected: "selected",
    changeStatus: "Change status",
    markSample: "Mark research sample",
    applyBulk: "Apply",
    copyPhone: "Copy cell number",
    copied: "Copied",
    pageOf: "Page",
    previousPage: "Previous",
    nextPage: "Next",
    detailsTab: "Details",
    relatedTab: "Related",
    highlights: "Highlights",
    pathLabel: "Pipeline",
    logCall: "Log call",
    newTask: "New task",
    logNote: "Log a note",
    composerHint: "Write a note, call outcome, or to-do",
    composerSave: "Save activity",
    upcoming: "Upcoming",
    past: "Past",
    activitySaved: "Activity saved.",
    emptyRelated: "No related listings or sources yet.",
    noListings: "No listing addresses yet.",
    noSources: "No data sources yet.",
    cancel: "Cancel",
    roleLabel: {
      "owner-broker": "Owner-broker",
      "founder-owner": "Founder-owner",
      other: "Other",
    },
    statusLabel: {
      new: "New",
      emailed: "Emailed",
      replied: "Replied",
      sms_due: "SMS due",
      call_booked: "Call booked",
      not_interested: "Not interested",
    },
  },
  de: {
    nav: "CRM",
    kicker: "CRM",
    title: "Outreach CRM",
    subtitle: "Ein Kontakt pro Maklerbüroinhaber. Die Tsplits™ Ansprache bleibt auf dieser Adminseite.",
    objectTitle: "Maklerbüroinhaber",
    recordCount: "Datensätze",
    addContact: "Kontakt anlegen",
    newRecord: "Neu",
    importCsv: "Import",
    listView: "Listenansicht",
    savedViewLabel: {
      all: "Alle Inhaber",
      has_cell: "Mit Mobilnummer",
      research_sample: "Research-Stichprobe",
      one_per_market: "Einer pro Markt",
      needs_sms: "SMS fällig",
      not_contacted: "Nicht kontaktiert",
    },
    searchHint: "Suche: Inhaber, Büro, Markt, E-Mail, Telefon",
    search: "Suche",
    filters: "Filter",
    hideFilters: "Filter ausblenden",
    tableView: "Tabelle",
    kanbanView: "Kanban",
    ownersOnly: "Nur Owner-Broker und Founder-Owner",
    hasCell: "Mit Mobilnummer",
    market: "Markt",
    province: "Provinz",
    status: "Status",
    allMarkets: "Alle Märkte",
    allProvinces: "Alle Provinzen",
    allStatuses: "Alle Status",
    onePerMarket: "Einer pro Markt",
    allContacts: "Alle Kontakte",
    applyFilters: "Filter anwenden",
    clearFilters: "Filter löschen",
    researchSample: "Research-Stichprobe",
    targetMarkets: "Ziel: etwa 60 Märkte.",
    empty: "Noch keine Kontakte. Legen Sie einen Büroinhaber an oder importieren Sie eine CSV.",
    emptyFiltered: "Keine Kontakte passen zu diesen Filtern.",
    loadError: "Die CRM-Liste konnte nicht geladen werden.",
    storageMissing: "Der CRM-Speicher ist noch nicht bereit. Wenden Sie die Outreach-CRM-Migration an und laden Sie neu.",
    ownerName: "Name des Inhabers",
    role: "Rolle",
    cellPhone: "Mobiltelefon",
    officePhone: "Bürotelefon",
    email: "E-Mail",
    brokerage: "Maklerbüro",
    country: "Land",
    address: "Adresse",
    listings: "Objektadressen",
    listingAddress: "Objektadresse",
    listingUrl: "Objekt-URL",
    addListing: "Objekt hinzufügen",
    sources: "Datenquellen",
    sourceUrl: "Quellen-URL",
    sourceLabel: "Bezeichnung",
    sourceDate: "Abrufdatum",
    addSource: "Quelle hinzufügen",
    notes: "Notizen",
    lastContacted: "Zuletzt kontaktiert",
    save: "Speichern",
    saving: "Wird gespeichert",
    saved: "Kontakt gespeichert.",
    create: "Kontakt anlegen",
    back: "Zurück zum CRM",
    edit: "Bearbeiten",
    sendNiceListing: "Nice Listing senden",
    previewTitle: "Nice Listing Vorschau",
    previewSend: "Senden",
    previewCancel: "Abbrechen",
    sending: "Wird gesendet",
    sent: "Nice Listing gesendet.",
    testRouteNotice: "Der Testmodus ist aktiv. Dieser Versand geht an die Testadressen statt an das Maklerbüro.",
    liveRouteNotice: "Dieser Versand geht an die E-Mail des Maklerbüros.",
    intendedRecipient: "E-Mail des Maklerbüros",
    actualRecipients: "Tatsächliche Empfänger",
    subject: "Betreff",
    body: "Nachricht",
    chooseListing: "Objekt für diese E-Mail",
    blockedQuebec: "Quebec ist gesperrt: nur Französisch.",
    heldNovaScotia: "Nova Scotia bleibt bis zum Datum unten zurückgestellt.",
    heldUntil: "zurückgestellt bis",
    alreadyEmailed: "Dieses Maklerbüro hat bereits eine Nice Listing E-Mail erhalten.",
    needListing: "Fügen Sie vor dem Versand eine Objektadresse hinzu.",
    needEmail: "Fügen Sie vor dem Versand eine E-Mail des Maklerbüros hinzu.",
    duplicateBrokerage: "Für dieses Maklerbüro gibt es bereits einen Kontakt.",
    duplicateWarn: "Dieses Maklerbüro ist bereits im CRM. Ein zweiter Kontakt ist gesperrt.",
    csvTitle: "CSV-Import",
    csvHelp: "Spalten: brokerage, contact_name, role, email, phone, city, province, address, date_found.",
    csvPreview: "Importvorschau",
    csvImport: "Zeilen importieren",
    csvChoose: "CSV-Datei wählen",
    csvEmpty: "Wählen Sie eine CSV-Datei für die Vorschau.",
    csvMissing: "Die CSV braucht die Spalten brokerage, contact_name, role, email, phone, city, province, address, date_found.",
    csvDuplicate: "Doppeltes Maklerbüro",
    csvBlocked: "Gesperrt",
    csvHeld: "Zurückgestellt",
    csvReady: "Bereit",
    csvImported: "Import abgeschlossen.",
    holdTitle: "Nova Scotia Sperre",
    holdHelp: "Nova Scotia bleibt bis zu diesem Datum zurückgestellt.",
    holdSave: "Datum speichern",
    timeline: "Aktivität",
    timelineEmpty: "Noch keine Anrufe, Follow-ups, Aufgaben oder E-Mails zu diesem Kontakt.",
    meetingAisha: "Meetings by Aisha",
    meetingWebster: "Meetings by Webster",
    followUp: "Follow-up",
    todo: "Aufgabe",
    sentEmail: "Gesendete E-Mail",
    inboundEmail: "Eingehende E-Mail",
    openCall: "Anruf öffnen",
    openItem: "Öffnen",
    selected: "ausgewählt",
    changeStatus: "Status ändern",
    markSample: "Als Stichprobe markieren",
    applyBulk: "Anwenden",
    copyPhone: "Mobilnummer kopieren",
    copied: "Kopiert",
    pageOf: "Seite",
    previousPage: "Zurück",
    nextPage: "Weiter",
    detailsTab: "Details",
    relatedTab: "Zugehörig",
    highlights: "Überblick",
    pathLabel: "Pipeline",
    logCall: "Anruf protokollieren",
    newTask: "Neue Aufgabe",
    logNote: "Notiz erfassen",
    composerHint: "Notiz, Anrufergebnis oder Aufgabe",
    composerSave: "Aktivität speichern",
    upcoming: "Anstehend",
    past: "Vergangen",
    activitySaved: "Aktivität gespeichert.",
    emptyRelated: "Noch keine zugehörigen Objekte oder Quellen.",
    noListings: "Noch keine Objektadressen.",
    noSources: "Noch keine Datenquellen.",
    cancel: "Abbrechen",
    roleLabel: {
      "owner-broker": "Owner-Broker",
      "founder-owner": "Founder-Owner",
      other: "Andere",
    },
    statusLabel: {
      new: "Neu",
      emailed: "E-Mail gesendet",
      replied: "Antwort erhalten",
      sms_due: "SMS fällig",
      call_booked: "Anruf gebucht",
      not_interested: "Nicht interessiert",
    },
  },
};

export function outreachCrmCopy(locale: string | null | undefined): OutreachCrmCopy {
  return locale === "de" ? OUTREACH_CRM_COPY.de : OUTREACH_CRM_COPY.en;
}
