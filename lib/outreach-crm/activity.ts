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

/** Keep internal line breaks; trim only the outer edges. */
export function normalizeFreeNotes(freeNotes: string | null | undefined): string {
  return (freeNotes || "").replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim();
}

export function splitContactNotes(notes: string | null | undefined): {
  freeNotes: string;
  activities: OutreachCrmLoggedActivity[];
} {
  const raw = notes || "";
  const index = raw.indexOf(CRM_ACTIVITY_MARK);
  if (index < 0) return { freeNotes: normalizeFreeNotes(raw), activities: [] };
  const freeNotes = normalizeFreeNotes(raw.slice(0, index));
  const payload = raw.slice(index + CRM_ACTIVITY_MARK.length).trim();
  return { freeNotes, activities: parseActivityPayload(payload) };
}

/** Marker plus the stored activity payload, unchanged. Empty when notes have no activity block. */
export function contactNotesActivitySuffix(notes: string | null | undefined): string {
  const raw = notes || "";
  const index = raw.indexOf(CRM_ACTIVITY_MARK);
  if (index < 0) return "";
  return raw.slice(index);
}

/**
 * Replace only the freeform notes before `[[crm-activity]]`.
 * The marker and everything after it stay byte for byte.
 */
export function replaceFreeNotes(notes: string | null | undefined, freeNotes: string): string {
  const suffix = contactNotesActivitySuffix(notes);
  const body = normalizeFreeNotes(freeNotes);
  if (!suffix) return body;
  return body ? `${body}\n${suffix}` : suffix;
}

/** Single-line preview for list or compact surfaces. Full notes stay on the record page. */
export function previewContactNotes(notes: string | null | undefined, maxLength = 80): string {
  const text = splitContactNotes(notes).freeNotes.replace(/\s+/g, " ").trim();
  if (text.length <= maxLength) return text;
  return `${text.slice(0, Math.max(0, maxLength - 1)).trimEnd()}…`;
}

export function joinContactNotes(freeNotes: string, activities: readonly OutreachCrmLoggedActivity[]): string {
  const body = normalizeFreeNotes(freeNotes);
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
