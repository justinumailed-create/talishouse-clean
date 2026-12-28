import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { fastCodeTebPath } from "@/lib/talispros/fast-code-teb";
import { resolveFastCodeMainTebSlug } from "@/lib/talispros/fast-code-teb-server";
import {
  generateTalisBooksViewerMetadata,
  openTalisBooksViewer,
  type ViewerSearchParams,
} from "@/lib/talisbooks/viewer/open-viewer";

interface FastCodeTebPageProps {
  params: Promise<{ fastCode: string }>;
  searchParams?: Promise<ViewerSearchParams>;
}

export async function generateMetadata({
  params,
}: FastCodeTebPageProps): Promise<Metadata> {
  const { fastCode } = await params;
  const slug = await resolveFastCodeMainTebSlug(fastCode);
  if (!slug) notFound();
  return generateTalisBooksViewerMetadata({
    slug,
    path: fastCodeTebPath(fastCode),
  });
}

export default async function FastCodeTebPage({
  params,
  searchParams,
}: FastCodeTebPageProps) {
  const { fastCode } = await params;
  const slug = await resolveFastCodeMainTebSlug(fastCode);
  if (!slug) notFound();
  const query = searchParams ? await searchParams : {};
  return openTalisBooksViewer({
    slug,
    searchParams: query,
    publicPath: fastCodeTebPath(fastCode),
  });
}
