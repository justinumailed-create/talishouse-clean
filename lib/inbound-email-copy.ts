import type { Locale } from "@/lib/i18n/config";
import type { SentEmailKind } from "@/lib/sent-email";

export type InboundEmailCopy = {
  kicker: string;
  title: string;
  subtitle: string;
  inboxTab: string;
  sentTab: string;
  searchPlaceholder: string;
  sentSearchPlaceholder: string;
  search: string;
  empty: string;
  emptySearch: string;
  emptySent: string;
  emptySentSearch: string;
  loadError: string;
  sentLoadError: string;
  unsubscribe: string;
  unread: string;
  from: string;
  to: string;
  subject: string;
  received: string;
  sentAt: string;
  attachments: string;
  noSubject: string;
  markRead: string;
  markUnread: string;
  reply: string;
  replies: string;
  replyPlaceholder: string;
  sendReply: string;
  sending: string;
  replySent: string;
  replyError: string;
  selectMessage: string;
  selectSent: string;
  backToInbox: string;
  backToSent: string;
  kind: Record<SentEmailKind, string>;
};

export const INBOUND_EMAIL_COPY: Record<Locale, InboundEmailCopy> = {
  en: {
    kicker: "Email",
    title: "Email",
    subtitle: "Mail sent to welcome@tsplits.com. Open a message to read it and reply from Tsplits™.",
    inboxTab: "Inbox",
    sentTab: "Sent",
    searchPlaceholder: "Search by sender or subject",
    sentSearchPlaceholder: "Search by recipient or subject",
    search: "Search",
    empty: "No messages yet. Mail sent to welcome@tsplits.com will appear here.",
    emptySearch: "No messages match that search.",
    emptySent: "No sent messages yet. Replies and other outbound mail will appear here.",
    emptySentSearch: "No sent messages match that search.",
    loadError: "The inbox could not be loaded.",
    sentLoadError: "The sent list could not be loaded.",
    unsubscribe: "Unsubscribe",
    unread: "Unread",
    from: "From",
    to: "To",
    subject: "Subject",
    received: "Received",
    sentAt: "Sent",
    attachments: "Attachments",
    noSubject: "(No subject)",
    markRead: "Mark read",
    markUnread: "Mark unread",
    reply: "Reply",
    replies: "Replies",
    replyPlaceholder: "Write a reply from welcome@tsplits.com",
    sendReply: "Send reply",
    sending: "Sending",
    replySent: "Reply sent.",
    replyError: "The reply could not be sent.",
    selectMessage: "Select a message to read it.",
    selectSent: "Select a sent message to read it.",
    backToInbox: "Back to inbox",
    backToSent: "Back to sent",
    kind: {
      reply: "Reply",
      outreach: "Outreach",
      transactional: "Transactional",
      test: "Test",
    },
  },
  de: {
    kicker: "E-Mail",
    title: "E-Mail",
    subtitle: "Nachrichten an welcome@tsplits.com. Öffnen Sie eine Nachricht, um sie zu lesen und über Tsplits™ zu antworten.",
    inboxTab: "Posteingang",
    sentTab: "Gesendet",
    searchPlaceholder: "Nach Absender oder Betreff suchen",
    sentSearchPlaceholder: "Nach Empfänger oder Betreff suchen",
    search: "Suchen",
    empty: "Noch keine Nachrichten. E-Mails an welcome@tsplits.com erscheinen hier.",
    emptySearch: "Keine Nachrichten zu dieser Suche.",
    emptySent: "Noch keine gesendeten Nachrichten. Antworten und andere ausgehende E-Mails erscheinen hier.",
    emptySentSearch: "Keine gesendeten Nachrichten zu dieser Suche.",
    loadError: "Der Posteingang konnte nicht geladen werden.",
    sentLoadError: "Die Liste der gesendeten Nachrichten konnte nicht geladen werden.",
    unsubscribe: "Abmelden",
    unread: "Ungelesen",
    from: "Von",
    to: "An",
    subject: "Betreff",
    received: "Empfangen",
    sentAt: "Gesendet",
    attachments: "Anhänge",
    noSubject: "(Kein Betreff)",
    markRead: "Als gelesen markieren",
    markUnread: "Als ungelesen markieren",
    reply: "Antworten",
    replies: "Antworten",
    replyPlaceholder: "Antwort von welcome@tsplits.com schreiben",
    sendReply: "Antwort senden",
    sending: "Wird gesendet",
    replySent: "Antwort gesendet.",
    replyError: "Die Antwort konnte nicht gesendet werden.",
    selectMessage: "Wählen Sie eine Nachricht zum Lesen.",
    selectSent: "Wählen Sie eine gesendete Nachricht zum Lesen.",
    backToInbox: "Zurück zum Posteingang",
    backToSent: "Zurück zu Gesendet",
    kind: {
      reply: "Antwort",
      outreach: "Ansprache",
      transactional: "Transaktion",
      test: "Test",
    },
  },
};
