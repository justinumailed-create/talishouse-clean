/** Pages that use the photo-and-conversation layout and bring their own header. */
export const GUIDE_CONVERSATION_PATHS = [
  "/aisha",
  "/webster",
  "/webster/project",
  "/thorsten",
] as const;

export function isGuideConversationPath(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  return (GUIDE_CONVERSATION_PATHS as readonly string[]).includes(pathname);
}

/**
 * One-tap bot pages that Ralf can share off-site. They stay in English and
 * never navigate back into the Tsplits™ site.
 */
export function isStandaloneGuidePath(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  const path = pathname.replace(/\/+$/, "") || "/";
  return (
    path === "/aisha" ||
    path.startsWith("/aisha/") ||
    path === "/webster" ||
    path.startsWith("/webster/") ||
    path === "/thorsten" ||
    path.startsWith("/thorsten/")
  );
}
