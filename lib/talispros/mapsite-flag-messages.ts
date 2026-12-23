/**
 * Shared Flag message layout so URL, TEB™, TVA, and TTV render with the
 * same number of lines on the Mapsite PIN card (all four account levels).
 */
export const FLAG_MESSAGE_LINE_COUNT = 3;
export const FLAG_MESSAGE_WRAP_CHARS = 36;

/** Tailwind width: 36ch of text plus px-4 padding, capped to the viewport. */
export const FLAG_MESSAGE_POPOVER_WIDTH_CLASS =
  "w-[min(calc(36ch+2rem),calc(100vw-1rem))]";

export const FLAG_MESSAGE_TEXT_CLASS =
  "m-0 min-h-[3lh] text-[16px] leading-relaxed";

/** Short PIN card Flag write-ups (Ralf, Dec 24: about 3 lines). */
export const RALF_FLAG_MESSAGES = {
  url: "An outside link for this PIN, such as a website or listing.",
  teb: "Digital lead magnets that attract prospects in competitive markets.",
  tva: "Tsplits™ Value Added: up to 10 eBook scenes you narrate. Avatar required.",
  ttv: "Tsplits™ Television: TVA infomercial on your own TV Channel. Extra cost.",
} as const;

export function countWrappedLines(
  text: string,
  maxCharsPerLine = FLAG_MESSAGE_WRAP_CHARS,
): number {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 0;
  let lines = 1;
  let current = 0;
  for (const word of words) {
    const add = current === 0 ? word.length : current + 1 + word.length;
    if (add > maxCharsPerLine && current > 0) {
      lines += 1;
      current = word.length;
    } else {
      current = add;
    }
  }
  return lines;
}
