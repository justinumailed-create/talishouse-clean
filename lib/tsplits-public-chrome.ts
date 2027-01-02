import { normalizeAppPath } from "@/lib/admin-paths";

/**
 * Public pages that still received the Talishouse storefront Header/Footer
 * from RootShell. These should use the same TalisUChrome as Register and
 * Project Vision (TalisUMktsHeader + TalisU footer).
 *
 * Do not use a "/catalog" prefix that would also match "/catalogue".
 */
export function shouldUseTsplitsPublicChrome(
  pathname: string | null | undefined,
): boolean {
  const path = normalizeAppPath(pathname);
  return (
    path === "/account" ||
    path.startsWith("/account/") ||
    path === "/add-project" ||
    path === "/build-mapsite" ||
    path.startsWith("/build-mapsite/") ||
    path === "/business-office" ||
    path.startsWith("/business-office/") ||
    path === "/catalog" ||
    path.startsWith("/catalog/") ||
    path === "/checkout" ||
    path.startsWith("/checkout/") ||
    path === "/dealers" ||
    path.startsWith("/dealers/") ||
    path === "/find-your-market" ||
    path.startsWith("/find-your-market/") ||
    path === "/glasshouse" ||
    path.startsWith("/glasshouse/") ||
    path === "/lease-to-own" ||
    path.startsWith("/lease-to-own/") ||
    path === "/match-results" ||
    path.startsWith("/match-results/") ||
    path === "/partner-view" ||
    path.startsWith("/partner-view/") ||
    path === "/products/talisforms" ||
    path.startsWith("/products/") ||
    path === "/project-received" ||
    path.startsWith("/project-received/") ||
    path === "/propose-project" ||
    path.startsWith("/propose-project/") ||
    path === "/register-mapsite" ||
    path.startsWith("/register-mapsite/") ||
    path === "/registration-success" ||
    path.startsWith("/registration-success/") ||
    path === "/subscription" ||
    path.startsWith("/subscription/") ||
    path === "/success" ||
    path.startsWith("/success/") ||
    path === "/talishouse" ||
    path.startsWith("/talishouse-") ||
    path === "/talistowns" ||
    path.startsWith("/talistowns/") ||
    path === "/ttvaccess" ||
    path.startsWith("/ttvaccess/")
  );
}
