import { notFound, redirect } from "next/navigation";
import MapSiteAdminEbookPanel from "@/components/talispros-admin/MapSiteAdminEbookPanel";
import OwnerReplaceImageTemplates from "@/components/talispros/ebook-editor/OwnerReplaceImageTemplates";
import { getReplaceImageGoogleSlidesCopyUrl } from "@/lib/talispros/replace-image-templates.server";
import { canManageMapSiteEbooks } from "@/lib/mapsite-edit-auth";
import { CLIENT_LOGIN_PATH } from "@/lib/mapsite-account-session";
import { getMapSiteByFastCodeResult } from "@/lib/mapsite-service";
import { getMapSiteAdminWritesState } from "@/lib/supabaseAdmin";
import { resolveMapSiteLogoUrlForServer } from "@/lib/talispros/mapsite-branding-service";
import { adminMetadata } from "@/lib/seo/page-metadata";
import { hasCompletedMapSiteActivationPayment } from "@/lib/talispros/mapsite-payment";
import { toPlatformStatus } from "@/lib/talispros/mapsite-state";
import { getT } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n/format";
import {
  readMapSiteBookPinId,
  readMapSitePinLabel,
} from "@/lib/talispros/mapsite-pin-ebooks-service";
import {
  isOwnerEbookUploadMode,
  safeMapSiteBackHref,
} from "@/lib/talispros/owner-ebook-routes";

export async function generateMetadata() {
  return adminMetadata("Create eBook");
}

export const dynamic = "force-dynamic";

/** Ebook Editor → Create new: the same Build Talisbook™ / upload builder. */
export default async function OwnerEbookCreatePage({
  params,
  searchParams,
}: {
  params: Promise<{ fastCode: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { fastCode } = await params;
  if (!(await canManageMapSiteEbooks(fastCode))) {
    redirect(CLIENT_LOGIN_PATH);
  }
  const { mapsite } = await getMapSiteByFastCodeResult(fastCode);
  if (!mapsite) notFound();

  const writes = getMapSiteAdminWritesState();
  const paymentReceived = await hasCompletedMapSiteActivationPayment({
    email: mapsite.email,
    mapsiteId: mapsite.id,
    fastCode: mapsite.fastCode,
    requestId: mapsite.requestId,
    reconcileFromStripe: false,
  });
  const agencyLogoUrl = await resolveMapSiteLogoUrlForServer({
    mapsiteId: mapsite.id,
    fastCode: mapsite.fastCode,
    defaultLogoUrl: mapsite.logoUrl,
  });
  const copy = (await getT()).ebookUpload;
  // ?pin=<id>: the new eBook becomes that extra PIN's own TEB™ (Arun, Dec 16).
  const query = await searchParams;
  const rawIntent = typeof query.intent === "string" ? query.intent.trim().toLowerCase() : "";
  const tebIntent: "replace" | "add" | null =
    rawIntent === "replace" || rawIntent === "add" ? rawIntent : null;
  const rawBook = typeof query.book === "string" ? query.book.trim() : "";
  const rawPin = query.pin;
  // Mapsite "Upload a new eBook as PDF" / grey TEB on an extra PIN (Arun, Dec 16):
  // upload mode shows only the Replace Image templates and the PDF upload.
  const uploadMode = isOwnerEbookUploadMode(query.mode, rawPin) || Boolean(tebIntent);
  const rawBack = query.back;
  const returnHref = uploadMode
    ? safeMapSiteBackHref(typeof rawBack === "string" ? rawBack : null, {
        fastCode: mapsite.fastCode,
        accountType: mapsite.accountType,
      })
    : null;
  // Viewer "Replace this eBook" / "Add a new eBook": ?book=<id> names the eBook
  // being viewed; the new eBook goes to the PIN that eBook belongs to.
  const bookPinId =
    !rawPin && rawBook && tebIntent
      ? await readMapSiteBookPinId({ mapsiteId: mapsite.id, fastCode: mapsite.fastCode, bookId: rawBook })
      : null;
  const pin = await readMapSitePinLabel({
    mapsiteId: mapsite.id,
    pinId: typeof rawPin === "string" ? rawPin : bookPinId,
  });

  return (
    <div className="min-h-dvh bg-[#f5f5f7]">
      {/* Same container, spacing and header as the Ebook Editor page. */}
      <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6">
        {/* Navigation via the blue TalisU navbar (TalisprosLayoutClient). */}
        <header>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
            {fmt(copy.eyebrow, { code: mapsite.fastCode.toUpperCase() })}
          </p>
          <h1 className="text-xl font-semibold text-neutral-900">{copy.title}</h1>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-neutral-500">
            {uploadMode ? copy.uploadModeIntro : copy.intro}
          </p>
          {!pin && tebIntent && rawBook ? (
            <p
              className="mt-3 inline-flex rounded-md bg-[#046BD9]/10 px-3 py-1 text-[13px] font-semibold text-[#035bb8] tsplits-btn tsplits-btn-blue"
              data-testid="ebook-create-for-pin"
            >
              {fmt(copy.forPin, {
                pin:
                  mapsite.propertyAddress?.trim() ||
                  mapsite.propertyTitle?.trim() ||
                  copy.forPinUntitled,
              })}
            </p>
          ) : null}
          {pin ? (
            <p
              className="mt-3 inline-flex rounded-md bg-[#046BD9]/10 px-3 py-1 text-[13px] font-semibold text-[#035bb8] tsplits-btn tsplits-btn-blue"
              data-testid="ebook-create-for-pin"
            >
              {fmt(copy.forPin, { pin: pin.label || copy.forPinUntitled })}
            </p>
          ) : null}
        </header>
        <MapSiteAdminEbookPanel
          showIntro={false}
          uploadOnly={uploadMode}
          returnHref={returnHref}
          tebIntent={tebIntent}
          pinId={pin?.id ?? null}
          fastCode={mapsite.fastCode}
          mapsiteId={mapsite.id}
          requestId={mapsite.requestId}
          accountType={mapsite.accountType}
          initialEbook={null}
          adminWritesEnabled={writes.enabled}
          initialAgentName={
            mapsite.agentName ||
            `${mapsite.ownerFirstName} ${mapsite.ownerLastName}`.trim()
          }
          initialAgentEmail={mapsite.email}
          initialAgentPhone={mapsite.phone}
          pinLatitude={mapsite.latitude}
          pinLongitude={mapsite.longitude}
          initialPropertyAddress={mapsite.propertyAddress}
          initialListingTitle={mapsite.propertyTitle}
          initialPinWriteup={mapsite.propertyDescription}
          initialPriceLine={mapsite.price}
          initialAgencyLogoUrl={agencyLogoUrl}
          systemListingBuild={
            !paymentReceived && toPlatformStatus(mapsite.status) === "UNCLAIMED"
          }
        />
        <OwnerReplaceImageTemplates
          fastCode={mapsite.fastCode.toLowerCase()}
          googleSlidesCopyHref={getReplaceImageGoogleSlidesCopyUrl()}
        />
      </div>
    </div>
  );
}
