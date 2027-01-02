import { notFound } from "next/navigation";
import { accountMetadata } from "@/lib/seo/page-metadata";

export async function generateMetadata() {
  return accountMetadata(
    { en: "Sample Admin Password", de: "Beispiel Admin Passwort" },
    "/account/sample-admin",
    {
      en: "Local sample preview of the Tsplits™ account password panel.",
      de: "Lokale Beispielvorschau des Tsplits™ Kontopasswort-Bereichs.",
    },
  );
}
import AdminFastCodePasswordPanel from "@/components/admin/AdminFastCodePasswordPanel";
import { SAMPLE_FAST_CODE } from "@/lib/fast-code-account-auth/constants";
import { isFastCodeAuthSampleMode } from "@/lib/fast-code-account-auth/sample-mode";

export const dynamic = "force-dynamic";

/** Local sample-only preview of the Global Admin password support panel. */
export default function SampleAdminPasswordPage() {
  if (!isFastCodeAuthSampleMode()) notFound();
  return (
    <div className="mx-auto max-w-3xl px-6 py-12" data-testid="sample-admin-password-page">
      <p className="mb-4 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
        Sample data for local screenshots. This page is not available in production.
      </p>
      <AdminFastCodePasswordPanel fastCode={SAMPLE_FAST_CODE} sampleMode />
    </div>
  );
}
