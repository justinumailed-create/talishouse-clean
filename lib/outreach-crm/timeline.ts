import { fetchAllMeetings, followUpsFrom, todosFrom, type Meeting, type MeetingTodo } from "@/lib/tsplits-meetings";
import { splitContactNotes } from "./activity";
import { emailsMatch, phonesMatch, type OutreachCrmContact } from "./model";
import { localCrmEnabled } from "./local-store";
import { listInboundEmailsForContact, listSentEmailsForContact } from "./store";

export type OutreachCrmTimelineKind =
  | "aisha"
  | "webster"
  | "follow_up"
  | "todo"
  | "sent"
  | "inbound"
  | "note"
  | "call"
  | "task";

export type OutreachCrmTimelineItem = {
  id: string;
  kind: OutreachCrmTimelineKind;
  at: string;
  title: string;
  detail: string | null;
  href: string | null;
  upcoming: boolean;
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

function isUpcoming(at: string, now = Date.now()): boolean {
  const time = Date.parse(at);
  return Number.isFinite(time) && time > now;
}

function localMeetingItems(contact: OutreachCrmContact): OutreachCrmTimelineItem[] {
  if (contact.ownerName !== "Darren Brake" && contact.ownerName !== "Morgan Bailey") return [];
  if (contact.ownerName === "Darren Brake") {
    return [
      {
        id: "local-aisha-1",
        kind: "aisha",
        at: "2026-12-18T16:20:00.000Z",
        title: "Aisha call with Darren Brake",
        detail: "Asked about listing a Corner Brook property with Tsplits™.",
        href: "/admin/meetings/aisha",
        upcoming: false,
      },
      {
        id: "local-follow-1",
        kind: "follow_up",
        at: "2026-12-31T15:00:00.000Z",
        title: "Follow up with Darren Brake",
        detail: "Best time: afternoon",
        href: "/admin/follow-ups",
        upcoming: true,
      },
      {
        id: "local-todo-1",
        kind: "todo",
        at: "2026-12-31T15:00:00.000Z",
        title: "Call back Darren Brake ((709) 632-1415)",
        detail: "From Aisha",
        href: "/admin/todos",
        upcoming: true,
      },
    ];
  }
  return [
    {
      id: "local-webster-1",
      kind: "webster",
      at: "2026-12-24T16:10:00.000Z",
      title: "Webster call with Morgan Bailey",
      detail: "Confirmed interest after the Nice Listing email.",
      href: "/admin/meetings/webster",
      upcoming: false,
    },
  ];
}

export async function loadOutreachCrmTimeline(contact: OutreachCrmContact): Promise<OutreachCrmTimelineItem[]> {
  const items: OutreachCrmTimelineItem[] = [];
  const now = Date.now();

  if (localCrmEnabled()) {
    items.push(...localMeetingItems(contact));
  } else {
    const { aisha, webster } = await fetchAllMeetings();
    const meetings = [...aisha.meetings, ...webster.meetings].filter((meeting) => meetingMatches(contact, meeting));

    for (const meeting of meetings) {
      const at = meetingTime(meeting);
      items.push({
        id: `meeting-${meeting.id}`,
        kind: meeting.bot === "webster" ? "webster" : "aisha",
        at,
        title: meeting.title || meeting.callerName || meeting.bot,
        detail: meeting.summary,
        href: meetingHref(meeting),
        upcoming: isUpcoming(at, now),
      });
    }

    for (const meeting of followUpsFrom(meetings)) {
      const at = meetingTime(meeting);
      items.push({
        id: `follow-${meeting.id}`,
        kind: "follow_up",
        at,
        title: meeting.callerName || meeting.title || "Follow-up",
        detail: meeting.callbackTime || meeting.summary,
        href: "/admin/follow-ups",
        upcoming: isUpcoming(at, now),
      });
    }

    for (const todo of todosFrom(meetings) as MeetingTodo[]) {
      const at = meetingTime(todo.meeting);
      items.push({
        id: `todo-${todo.id}`,
        kind: "todo",
        at,
        title: todo.title,
        detail: todo.detail,
        href: "/admin/todos",
        upcoming: true,
      });
    }
  }

  const [sent, inbound] = await Promise.all([
    listSentEmailsForContact(contact),
    listInboundEmailsForContact(contact),
  ]);

  for (const row of sent) {
    const at = String(row.sent_at || "");
    items.push({
      id: `sent-${String(row.id)}`,
      kind: "sent",
      at,
      title: String(row.subject || "Sent email"),
      detail: Array.isArray(row.to_emails) ? (row.to_emails as string[]).join(", ") : null,
      href: "/admin/email",
      upcoming: false,
    });
  }

  for (const row of inbound) {
    const at = String(row.received_at || "");
    items.push({
      id: `inbound-${String(row.id)}`,
      kind: "inbound",
      at,
      title: String(row.subject || "Inbound email"),
      detail: String(row.from_email || ""),
      href: "/admin/email",
      upcoming: false,
    });
  }

  for (const activity of splitContactNotes(contact.notes).activities) {
    const at = activity.dueAt || activity.at;
    items.push({
      id: activity.id,
      kind: activity.kind,
      at,
      title: activity.title,
      detail: activity.detail,
      href: null,
      upcoming: activity.kind === "task" ? isUpcoming(activity.dueAt || activity.at, now) || !activity.dueAt : false,
    });
  }

  return items.sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0));
}
