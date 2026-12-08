import { redirect } from "next/navigation";
import { CLIENT_LOGIN_PATH } from "@/lib/mapsite-account-session";
import { getLocale } from "@/lib/i18n/server";
import { adminMetadata } from "@/lib/seo/page-metadata";
import { buildClaimedMapSitePath } from "@/lib/talispros/mapsite-state";
import { derivativeUpgradeCopy } from "@/lib/talispros/derivative-upgrade";
import { loadDerivativeUpgradeView } from "@/lib/talispros/derivative-upgrade-server";
import DerivativeUpgradeForm from "@/components/talispros/mapsite/DerivativeUpgradeForm";
import { canUpgradeMapSite } from "./actions";

export async function generateMetadata() {
  return adminMetadata("Upgrade to Root");
}

export const dynamic = "force-dynamic";

/**
 * Upgrade to Root for a signed-in Derivative Account holder (Ralf, Dec 8).
 * Lives with the other owner pages of a Mapsite (/edit, /ebooks); the
 * Mapsite Dashboard links here from its "Upgrade to Root" tab.
 */
export default async function DerivativeUpgradePage({
  params,
}: {
  params: Promise<{ fastCode: string }>;
}) {
  const { fastCode } = await params;
  const code = decodeURIComponent(fastCode).trim().toLowerCase();
  if (!(await canUpgradeMapSite(code))) {
    redirect(CLIENT_LOGIN_PATH);
  }

  const [view, locale] = await Promise.all([loadDerivativeUpgradeView(code), getLocale()]);
  const copy = derivativeUpgradeCopy(locale);
  const backHref = buildClaimedMapSitePath({ fastCode: code });

  return (
    <div className="min-h-[calc(100dvh-7.5rem)] bg-[#f5f5f7] px-4 py-8 sm:px-8 sm:py-12" data-testid="derivative-upgrade-page">
      <div className="mx-auto w-full max-w-3xl rounded-3xl bg-white p-5 shadow-sm sm:p-8">
        <p className="font-mono text-[12px] uppercase tracking-wide text-neutral-500">
          Tsplits™ Mapsite · FAST Code™ {code.toUpperCase()}
        </p>
        {view.isDerivative ? (
          <>
            <h1 className="mt-1 text-[24px] font-semibold leading-tight text-neutral-950 sm:text-[28px]">
              {copy.pageTitle}
            </h1>
            <p className="mt-2 mb-6 text-[15px] leading-snug text-neutral-700">
              {view.rootFastCode
                ? copy.intro.replace("{root}", view.rootFastCode.toUpperCase())
                : copy.introNoRoot}
            </p>
            <DerivativeUpgradeForm view={view} backHref={backHref} />
          </>
        ) : (
          <>
            <h1 className="mt-1 text-[24px] font-semibold leading-tight text-neutral-950">
              {copy.notDerivativeTitle}
            </h1>
            <p className="mt-2 text-[15px] leading-snug text-neutral-700">{copy.notDerivativeBody}</p>
            <a href={backHref} className="mt-5 inline-flex text-[14px] font-medium text-[#046BD9] hover:underline">
              {copy.backToMapsite}
            </a>
          </>
        )}
      </div>
    </div>
  );
}
