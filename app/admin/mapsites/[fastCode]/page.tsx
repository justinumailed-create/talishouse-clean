import { redirect } from "next/navigation";
import { agentCanEditMapSite } from "@/lib/mapsite-edit-auth";
import MapSiteAdminEditor from "@/components/talispros-admin/MapSiteAdminEditor";
import MapSiteAdminMissing from "@/components/talispros-admin/MapSiteAdminMissing";
import { getAdminSessionAccount, requireAdminScopePage } from "@/lib/admin-auth";
import { accountHasAdminScope } from "@/lib/admin-constants";
import AdminFreePinCreditsPanel from "@/components/admin/AdminFreePinCreditsPanel";
import {
  listFreePinGrants,
  loadFreePinAdminSnapshot,
} from "@/lib/talispros/mapsite-additional-pins-service";
import { getMapSiteAdminWritesState } from "@/lib/supabaseAdmin";
import { getMapSiteByFastCodeResult } from "@/lib/mapsite-service";
import { hasCompletedMapSiteActivationPayment } from "@/lib/talispros/mapsite-payment";
import { getMapSiteEbookContext } from "@/lib/talisbooks/mapsite-ebook-service";
import { readMapsiteDashboardViewEnabled } from "@/lib/talispros/mapsite-dashboard-view";
import MapSiteDashboardViewToggle from "@/components/talispros-admin/MapSiteDashboardViewToggle";
import AdminFastCodePasswordPanel from "@/components/admin/AdminFastCodePasswordPanel";
import { isGlobalAdmin } from "@/lib/admin-constants";

export const dynamic = "force-dynamic";

async function requireAdminMapSiteEditor(fastCode: string) {
  const account = await requireAdminScopePage("mapsites");
  if (account.access === "agent" && !agentCanEditMapSite(account, fastCode)) {
    redirect("/admin/agent");
  }
}

export default async function AdminMapSiteEditorPage({
  params,
}: {
  params: Promise<{ fastCode: string }>;
}) {
  const { fastCode } = await params;
  await requireAdminMapSiteEditor(fastCode);
  const { mapsite, error } = await getMapSiteByFastCodeResult(fastCode);

  if (!mapsite) {
    return <MapSiteAdminMissing fastCode={fastCode} dbError={error} />;
  }

  const writesState = getMapSiteAdminWritesState();
  const adminAccount = await getAdminSessionAccount();
  const canGrantFreePins =
    accountHasAdminScope(adminAccount, "mapsites") && adminAccount?.access !== "agent";
  const [paymentReceived, ebookContext, freePinSnapshot, freePinGrants, dashboardViewEnabled] =
    await Promise.all([
    hasCompletedMapSiteActivationPayment({
      email: mapsite.email,
      mapsiteId: mapsite.id,
      fastCode: mapsite.fastCode,
      requestId: mapsite.requestId,
    }),
    getMapSiteEbookContext(mapsite.fastCode, { includeRm22Editor: true }),
    canGrantFreePins ? loadFreePinAdminSnapshot(mapsite.fastCode) : Promise.resolve(null),
    canGrantFreePins
      ? listFreePinGrants({ mapsiteId: mapsite.id, limit: 20 })
      : Promise.resolve([]),
    readMapsiteDashboardViewEnabled(mapsite.id),
  ]);

  return (
    <MapSiteAdminEditor
      mapsite={mapsite}
      adminWritesEnabled={writesState.enabled}
      adminWritesMessage={writesState.message}
      backHref="/admin/mapsites"
      showVisitorSubscriptionPanel
      paymentReceived={paymentReceived}
      ebook={ebookContext?.primaryEbook ?? null}
      extraPanels={
        <>
          {accountHasAdminScope(adminAccount, "mapsites") && adminAccount?.access !== "agent" ? (
            <MapSiteDashboardViewToggle
              fastCode={mapsite.fastCode}
              initialEnabled={dashboardViewEnabled}
            />
          ) : null}
          {isGlobalAdmin(adminAccount) ? (
            <AdminFastCodePasswordPanel fastCode={mapsite.fastCode} />
          ) : null}
          {canGrantFreePins ? (
          <AdminFreePinCreditsPanel
            fastCode={mapsite.fastCode}
            lockFastCode
            initialSnapshot={freePinSnapshot}
            initialGrants={freePinGrants}
            disabled={!writesState.enabled}
          />
          ) : null}
        </>
      }
    />
  );
}
