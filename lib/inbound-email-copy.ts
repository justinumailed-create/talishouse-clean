import type { Locale } from "@/lib/i18n/config";

export type InboundEmailCopy = {
  kicker: string;
  title: string;
  subtitle: string;
  searchPlaceholder: string;
  search: string;
  empty: string;
  emptySearch: string;
  loadError: string;
  unsubscribe: string;
  unread: string;
  from: string;
  to: string;
  subject: string;
  received: string;
  attachments: string;
  noSubject: string;
  markRead: string;
  markUnread: string;
  reply: string;
  replyPlaceholder: string;
  sendReply: string;
  sending: string;
  replySent: string;
  replyError: string;
  selectMessage: string;
  backToInbox: string;
};

export const INBOUND_EMAIL_COPY: Record<Locale, InboundEmailCopy> = {
  en: {
    kicker: "Email",
    title: "Email",
    subtitle: "Mail sent to welcome@tsplits.com. Open a message to read it and reply from Tsplits™.",
    searchPlaceholder: "Search by sender or subject",
    search: "Search",
    empty: "No messages yet. Mail sent to welcome@tsplits.com will appear here.",
    emptySearch: "No messages match that search.",
    loadError: "The inbox could not be loaded.",
    unsubscribe: "Unsubscribe",
    unread: "Unread",
    from: "From",
    to: "To",
    subject: "Subject",
    received: "Received",
    attachments: "Attachments",
    noSubject: "(No subject)",
    markRead: "Mark read",
    markUnread: "Mark unread",
    reply: "Reply",
    replyPlaceholder: "Write a reply from welcome@tsplits.com",
    sendReply: "Send reply",
    sending: "Sending",
    replySent: "Reply sent.",
    replyError: "The reply could not be sent.",
    selectMessage: "Select a message to read it.",
    backToInbox: "Back to inbox",
  },
  de: {
    kicker: "E-Mail",
    title: "E-Mail",
    subtitle: "Nachrichten an welcome@tsplits.com. Öffnen Sie eine Nachricht, um sie zu lesen und über Tsplits™ zu antworten.",
    searchPlaceholder: "Nach Absender oder Betreff suchen",
    search: "Suchen",
    empty: "Noch keine Nachrichten. E-Mails an welcome@tsplits.com erscheinen hier.",
    emptySearch: "Keine Nachrichten zu dieser Suche.",
    loadError: "Der Posteingang konnte nicht geladen werden.",
    unsubscribe: "Abmelden",
    unread: "Ungelesen",
    from: "Von",
    to: "An",
    subject: "Betreff",
    received: "Empfangen",
    attachments: "Anhänge",
    noSubject: "(Kein Betreff)",
    markRead: "Als gelesen markieren",
    markUnread: "Als ungelesen markieren",
    reply: "Antworten",
    replyPlaceholder: "Antwort von welcome@tsplits.com schreiben",
    sendReply: "Antwort senden",
    sending: "Wird gesendet",
    replySent: "Antwort gesendet.",
    replyError: "Die Antwort konnte nicht gesendet werden.",
    selectMessage: "Wählen Sie eine Nachricht zum Lesen.",
    backToInbox: "Zurück zum Posteingang",
  },
};
