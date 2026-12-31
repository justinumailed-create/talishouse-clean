export const CRM_ACTIVITY_MARK = "[[crm-activity]]";

export type OutreachCrmLoggedKind = "note" | "call" | "task";

export type OutreachCrmLoggedActivity = {
  id: string;
  kind: OutreachCrmLoggedKind;
  at: string;
  title: string;
  detail: string | null;
  dueAt: string | null;
};

type StoredActivity = {
  id: string;
  kind: OutreachCrmLoggedKind;
  at: string;
  title: string;
  detail?: string | null;
  dueAt?: string | null;
};

export function splitContactNotes(notes: string | null | undefined): {
  freeNotes: string;
  activities: OutreachCrmLoggedActivity[];
} {
  const raw = notes || "";
  const index = raw.indexOf(CRM_ACTIVITY_MARK);
  if (index < 0) return { freeNotes: raw.trim(), activities: [] };
  const freeNotes = raw.slice(0, index).trim();
  const payload = raw.slice(index + CRM_ACTIVITY_MARK.length).trim();
  return { freeNotes, activities: parseActivityPayload(payload) };
}

export function joinContactNotes(freeNotes: string, activities: readonly OutreachCrmLoggedActivity[]): string {
  const body = freeNotes.trim();
  if (activities.length === 0) return body;
  const encoded = JSON.stringify(
    activities.map((item) => ({
      id: item.id,
      kind: item.kind,
      at: item.at,
      title: item.title,
      detail: item.detail,
      dueAt: item.dueAt,
    })),
  );
  return body ? `${body}\n${CRM_ACTIVITY_MARK}\n${encoded}` : `${CRM_ACTIVITY_MARK}\n${encoded}`;
}

export function appendLoggedActivity(
  notes: string | null | undefined,
  entry: Omit<OutreachCrmLoggedActivity, "id" | "dueAt" | "detail"> & {
    id?: string;
    detail?: string | null;
    dueAt?: string | null;
  },
): string {
  const { freeNotes, activities } = splitContactNotes(notes);
  const next: OutreachCrmLoggedActivity = {
    id: entry.id || `act-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    kind: entry.kind,
    at: entry.at,
    title: entry.title.trim(),
    detail: (entry.detail || "").trim() || null,
    dueAt: (entry.dueAt || "").trim() || null,
  };
  return joinContactNotes(freeNotes, [next, ...activities]);
}

function parseActivityPayload(payload: string): OutreachCrmLoggedActivity[] {
  if (!payload) return [];
  try {
    const parsed = JSON.parse(payload) as StoredActivity[];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item): OutreachCrmLoggedActivity => ({
        id: String(item.id || ""),
        kind: item.kind === "call" || item.kind === "task" ? item.kind : "note",
        at: String(item.at || ""),
        title: String(item.title || "").trim(),
        detail: item.detail ? String(item.detail) : null,
        dueAt: item.dueAt ? String(item.dueAt) : null,
      }))
      .filter((item) => item.id && item.title);
  } catch {
    return [];
  }
}
