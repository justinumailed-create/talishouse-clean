import { fetchAllMeetings, followUpsFrom, todosFrom, type Meeting, type MeetingTodo } from "@/lib/tsplits-meetings";
import { emailsMatch, phonesMatch, type OutreachCrmContact } from "./model";
import { listInboundEmailsForContact, listSentEmailsForContact } from "./store";

export type OutreachCrmTimelineItem = {
  id: string;
  kind: "aisha" | "webster" | "follow_up" | "todo" | "sent" | "inbound";
  at: string;
  title: string;
  detail: string | null;
  href: string | null;
};

function meetingMatches(contact: OutreachCrmContact, meeting: Meeting): boolean {
  const candidates = [
    meeting.validContact?.kind === "phone" ? meeting.validContact.value : null,
    meeting.validContact?.kind === "email" ? meeting.validContact.value : null,
    meeting.contactRaw,
    typeof meeting.fields.callback_phone === "string" ? meeting.fields.callback_phone : null,
    typeof meeting.fields.phone === "string" ? meeting.fields.phone : null,
    typeof meeting.fields.email === "string" ? meeting.fields.email : null,
    typeof meeting.fields.contact === "string" ? meeting.fields.contact : null,
  ];
  for (const value of candidates) {
    if (!value) continue;
    if (phonesMatch(contact.cellPhone, value) || phonesMatch(contact.officePhone, value)) return true;
    if (emailsMatch(contact.email, value)) return true;
  }
  return false;
}

function meetingHref(meeting: Meeting): string {
  return meeting.bot === "webster" ? "/admin/meetings/webster" : "/admin/meetings/aisha";
}

function meetingTime(meeting: Meeting): string {
  if (!meeting.startUnix) return new Date(0).toISOString();
  return new Date(meeting.startUnix * 1000).toISOString();
}

export async function loadOutreachCrmTimeline(contact: OutreachCrmContact): Promise<OutreachCrmTimelineItem[]> {
  const items: OutreachCrmTimelineItem[] = [];
  const { aisha, webster } = await fetchAllMeetings();
  const meetings = [...aisha.meetings, ...webster.meetings].filter((meeting) => meetingMatches(contact, meeting));

  for (const meeting of meetings) {
    items.push({
      id: `meeting-${meeting.id}`,
      kind: meeting.bot === "webster" ? "webster" : "aisha",
      at: meetingTime(meeting),
      title: meeting.title || meeting.callerName || meeting.bot,
      detail: meeting.summary,
      href: meetingHref(meeting),
    });
  }

  for (const meeting of followUpsFrom(meetings)) {
    items.push({
      id: `follow-${meeting.id}`,
      kind: "follow_up",
      at: meetingTime(meeting),
      title: meeting.callerName || meeting.title || "Follow-up",
      detail: meeting.callbackTime || meeting.summary,
      href: "/admin/follow-ups",
    });
  }

  for (const todo of todosFrom(meetings) as MeetingTodo[]) {
    items.push({
      id: `todo-${todo.id}`,
      kind: "todo",
      at: meetingTime(todo.meeting),
      title: todo.title,
      detail: todo.detail,
      href: "/admin/todos",
    });
  }

  const [sent, inbound] = await Promise.all([
    listSentEmailsForContact(contact),
    listInboundEmailsForContact(contact),
  ]);

  for (const row of sent) {
    items.push({
      id: `sent-${String(row.id)}`,
      kind: "sent",
      at: String(row.sent_at || ""),
      title: String(row.subject || "Sent email"),
      detail: Array.isArray(row.to_emails) ? (row.to_emails as string[]).join(", ") : null,
      href: "/admin/email",
    });
  }

  for (const row of inbound) {
    items.push({
      id: `inbound-${String(row.id)}`,
      kind: "inbound",
      at: String(row.received_at || ""),
      title: String(row.subject || "Inbound email"),
      detail: String(row.from_email || ""),
      href: "/admin/email",
    });
  }

  return items.sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0));
}
