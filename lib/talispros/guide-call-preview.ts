/** Visual-only states for the one-tap call pages. Never starts a conversation. */
export type GuideCallPreview = "connecting" | "live" | "mic";

export function parseGuideCallPreview(
  value: string | string[] | undefined,
): GuideCallPreview | null {
  const raw = Array.isArray(value) ? value[0] : value;
  if (raw === "connecting" || raw === "live" || raw === "mic") return raw;
  return null;
}
