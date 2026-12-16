/**
 * Admin display privacy (Arun, Dec 17 2026): never show "Kyptronix" anywhere in
 * the Tsplits admin. Stored rows are not changed; text is masked when it is
 * read for an admin screen, so past entries are covered too.
 */

const KYPTRONIX = /kyptronix/i;
const EMAIL_RE = /[A-Za-z0-9._%+'-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const URL_RE = /<?\b(?:https?:\/\/)?(?:www\.)?[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}(?:\/[^\s"'<>]*)?>?/g;

/** True when the text contains "kyptronix" in any case. */
export function containsKyptronix(value: string | null | undefined): boolean {
  return typeof value === "string" && KYPTRONIX.test(value);
}

function dropKyptronix(re: RegExp, text: string, replacement: string): string {
  return text.replace(re, (match) => (KYPTRONIX.test(match) ? replacement : match));
}

/**
 * Masks Kyptronix names and addresses in admin display text.
 * - The Global Admin actor label "Arun (ARUN) <…kyptronix…>" becomes "Arun Rachuri (ARUN)".
 * - "<…kyptronix…>" after another name is dropped.
 * - A bare Kyptronix email becomes an empty string.
 * - Any other Kyptronix address or word (for example a URL) is removed.
 */
export function maskKyptronixForAdmin<T extends string | null | undefined>(value: T): T {
  if (typeof value !== "string" || !KYPTRONIX.test(value)) return value;
  let text: string = value;
  text = text.replace(/\bArun\s*\(ARUN\)\s*<\s*[^<>]*kyptronix[^<>]*\s*>/gi, "Arun Rachuri (ARUN)");
  text = text.replace(/\s*<\s*[^<>]*kyptronix[^<>]*\s*>/gi, "");
  const bare = text.trim();
  if (/^[^\s@]+@[^\s@]+$/.test(bare) && KYPTRONIX.test(bare)) return "" as T;
  text = dropKyptronix(EMAIL_RE, text, "");
  text = dropKyptronix(URL_RE, text, "");
  text = text.replace(/kyptronix[A-Za-z0-9._%+'-]*/gi, "");
  return text as T;
}

/** Deep-masks every string inside admin data (objects, arrays) without touching the stored rows. */
export function maskKyptronixDeep<T>(value: T): T {
  if (typeof value === "string") return maskKyptronixForAdmin(value) as T;
  if (Array.isArray(value)) return value.map((item) => maskKyptronixDeep(item)) as T;
  if (value && typeof value === "object") {
    const proto = Object.getPrototypeOf(value);
    if (proto === Object.prototype || proto === null) {
      const out: Record<string, unknown> = {};
      for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
        out[key] = maskKyptronixDeep(item);
      }
      return out as T;
    }
  }
  return value;
}

