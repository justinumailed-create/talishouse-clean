const ALLOWED_TAGS = new Set([
  "a",
  "b",
  "blockquote",
  "br",
  "code",
  "div",
  "em",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "hr",
  "i",
  "img",
  "li",
  "ol",
  "p",
  "pre",
  "span",
  "strong",
  "table",
  "tbody",
  "td",
  "th",
  "thead",
  "tr",
  "u",
  "ul",
]);

const VOID_TAGS = new Set(["br", "hr", "img"]);

function escapeAttr(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function safeUrl(value: string, allowDataImage: boolean): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  if (lower.startsWith("https://") || lower.startsWith("http://") || lower.startsWith("mailto:")) {
    return trimmed;
  }
  if (allowDataImage && /^data:image\/(png|jpe?g|gif|webp);base64,/i.test(trimmed)) {
    return trimmed;
  }
  return null;
}

function sanitizeAttributes(tag: string, rawAttrs: string): string {
  const attrs: string[] = [];
  const re = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*("([^"]*)"|'([^']*)'|([^\s"'>]+))/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(rawAttrs))) {
    const name = match[1].toLowerCase();
    const value = match[3] ?? match[4] ?? match[5] ?? "";
    if (name.startsWith("on") || name === "style" || name === "srcset") continue;
    if (tag === "a" && name === "href") {
      const href = safeUrl(value, false);
      if (href) {
        attrs.push(`href="${escapeAttr(href)}"`);
        attrs.push('rel="noopener noreferrer"');
        attrs.push('target="_blank"');
      }
      continue;
    }
    if (tag === "img" && name === "src") {
      const src = safeUrl(value, true);
      if (src) attrs.push(`src="${escapeAttr(src)}"`);
      continue;
    }
    if (tag === "img" && (name === "alt" || name === "width" || name === "height")) {
      attrs.push(`${name}="${escapeAttr(value)}"`);
    }
    if ((tag === "td" || tag === "th") && (name === "colspan" || name === "rowspan")) {
      if (/^\d{1,3}$/.test(value)) attrs.push(`${name}="${value}"`);
    }
  }
  return attrs.length ? ` ${attrs.join(" ")}` : "";
}

/** Allow a small set of tags so inbound HTML can be shown without scripts. */
export function sanitizeEmailHtml(html: string | null | undefined): string {
  const input = html || "";
  if (!input.trim()) return "";
  const withoutDangerous = input
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, "")
    .replace(/<object[\s\S]*?<\/object>/gi, "")
    .replace(/<embed[\s\S]*?>/gi, "")
    .replace(/<link[\s\S]*?>/gi, "")
    .replace(/<meta[\s\S]*?>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "");

  return withoutDangerous.replace(/<\/?([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>/g, (full, rawTag: string, rawAttrs: string) => {
    const tag = rawTag.toLowerCase();
    if (!ALLOWED_TAGS.has(tag)) return "";
    const closing = full.startsWith("</");
    if (closing) return VOID_TAGS.has(tag) ? "" : `</${tag}>`;
    const attrs = sanitizeAttributes(tag, rawAttrs || "");
    if (tag === "img" && !/\ssrc=/.test(attrs)) return "";
    return VOID_TAGS.has(tag) ? `<${tag}${attrs}>` : `<${tag}${attrs}>`;
  });
}
