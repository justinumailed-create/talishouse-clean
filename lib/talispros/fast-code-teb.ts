import { isShortHomeFastCode } from "@/lib/talispros/fast-code-shape";

/** Public short path for a FAST Code's main TEB, e.g. /akr01/teb. */
export function fastCodeTebPath(fastCode: string): string {
  return `/${fastCode.trim().toLowerCase()}/teb`;
}

/** Internal App Router path that serves the short TEB URL. */
export function fastCodeTebInternalPath(fastCode: string): string {
  return `/talisbooks/teb/${fastCode.trim().toLowerCase()}`;
}

export function isFastCodeTebPublicPath(pathname: string | null | undefined): boolean {
  const parts = (pathname || "").split("/").filter(Boolean);
  return (
    parts.length === 2 &&
    parts[1]?.toLowerCase() === "teb" &&
    isShortHomeFastCode(parts[0])
  );
}

export function isTalisBooksViewerChromePath(pathname: string | null | undefined): boolean {
  const path = pathname || "";
  return (
    path.startsWith("/talisbooks/viewer") ||
    path.startsWith("/talisbooks/teb/") ||
    isFastCodeTebPublicPath(path)
  );
}

/** Viewer slug from mapsites.teb_url, or null when the URL is not a Talisbooks viewer. */
export function viewerSlugFromTebUrl(tebUrl: string | null | undefined): string | null {
  const value = tebUrl?.trim() || "";
  if (!value) return null;
  const match = value.match(/\/talisbooks\/viewer\/([^/?#]+)/i);
  if (!match?.[1]) return null;
  try {
    return decodeURIComponent(match[1]).trim() || null;
  } catch {
    return match[1].trim() || null;
  }
}
