import { requireProspectAccessForCode } from "@/lib/talispros/prospect-gate-server";
import PinPresentationPage from "@/components/mapsite/PinPresentationPage";
import { loadPinPresentation } from "@/lib/talispros/mapsite-pin-presentation-service";
import { dynamicPageMetadata } from "@/lib/seo/page-metadata";
import { getLocale } from "@/lib/i18n/server";
import { connection } from "next/server";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug?: string; pinId?: string }>;
}) {
  const { slug, pinId } = await params;
  const code = slug?.toLowerCase().trim() || "";
  const loaded = code && pinId ? await loadPinPresentation(code, pinId) : null;
  const locale = await getLocale();
  const headline = loaded?.presentation.headline || loaded?.title || "Mapsite";
  return dynamicPageMetadata(() => ({
    title: `${headline} | Tsplits™`,
    description:
      locale === "de"
        ? "Präsentation dieser Immobilie auf der Tsplits™ Mapsite."
        : "Presentation of this property on the Tsplits™ Mapsite.",
    path: `/mapsite/${code}/pin/${pinId || ""}`,
  }));
}

export default async function MapSitePinPresentationRoute({
  params,
}: {
  params: Promise<{ slug?: string; pinId?: string }>;
}) {
  await connection();
  const { slug, pinId } = await params;
  const code = slug?.toLowerCase().trim() || "";
  await requireProspectAccessForCode(code);
  if (!code || !pinId?.trim()) notFound();
  const loaded = await loadPinPresentation(code, pinId);
  if (!loaded) notFound();
  return (
    <PinPresentationPage
      fastCode={loaded.fastCode}
      title={loaded.title}
      address={loaded.address}
      caption={loaded.caption}
      photoUrl={loaded.photoUrl}
      agentName={loaded.agentName}
      agentEmail={loaded.agentEmail}
      presentation={loaded.presentation}
    />
  );
}
