import { redirect } from "next/navigation";
import MapsiteAisha from "@/components/talispros/MapsiteAisha";
import MapSiteAdminEditor from "@/components/talispros-admin/MapSiteAdminEditor";
import { mapsiteShowsAisha } from "@/lib/talispros/aisha-mapsites";
import MapSiteAdminMissing from "@/components/talispros-admin/MapSiteAdminMissing";
import { canEditMapSite } from "@/lib/mapsite-edit-auth";
import { CLIENT_LOGIN_PATH } from "@/lib/mapsite-account-session";
import { getMapSiteAdminWritesState } from "@/lib/supabaseAdmin";
import { getMapSiteByFastCodeResult } from "@/lib/mapsite-service";
import { getMapSiteEbookContext } from "@/lib/talisbooks/mapsite-ebook-service";
import { hasCompletedMapSiteActivationPayment } from "@/lib/talispros/mapsite-payment";
import { adminMetadata } from "@/lib/seo/page-metadata";

export async function generateMetadata() {
  return adminMetadata("Mapsite Editor");
}

export const dynamic = "force-dynamic";

export default async function MapSiteOwnerEditPage({
  params,
}: {
  params: Promise<{ fastCode: string }>;
}) {
  const { fastCode } = await params;
  const { redirectIfPasswordChangeRequired } = await import("@/lib/fast-code-account-auth/require-ready");
  await redirectIfPasswordChangeRequired();

  if (!(await canEditMapSite(fastCode))) {
    redirect(CLIENT_LOGIN_PATH);
  }

  const { mapsite, error } = await getMapSiteByFastCodeResult(fastCode);

  if (!mapsite) {
    return <MapSiteAdminMissing fastCode={fastCode} dbError={error} />;
  }

  const writesState = getMapSiteAdminWritesState();
  const [paymentReceived, ebookContext] = await Promise.all([
    hasCompletedMapSiteActivationPayment({
      email: mapsite.email,
      mapsiteId: mapsite.id,
      fastCode: mapsite.fastCode,
      requestId: mapsite.requestId,
      reconcileFromStripe: true,
    }),
    getMapSiteEbookContext(mapsite.fastCode),
  ]);

  return (
    <div className="min-h-screen bg-[#f5f5f7] p-6 sm:p-8">
      <MapSiteAdminEditor
        mapsite={mapsite}
        adminWritesEnabled={writesState.enabled}
        adminWritesMessage={writesState.message}
        backHref={`/talispros/mapsites/${fastCode}`}
        paymentReceived={paymentReceived}
        ebook={ebookContext?.primaryEbook ?? null}
      />
      {mapsiteShowsAisha(mapsite.status) ? (
        <MapsiteAisha
          ownerFirstName={mapsite.ownerFirstName}
          agentName={mapsite.agentName}
          fastCode={mapsite.fastCode}
          mapsiteTitle={mapsite.propertyTitle}
        />
      ) : null}
    </div>
  );
}
