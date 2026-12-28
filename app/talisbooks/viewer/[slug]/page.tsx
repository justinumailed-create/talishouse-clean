import type { Metadata } from "next";
import { TALISBOOKS_ROUTES } from "@/lib/talisbooks/routes";
import {
  generateTalisBooksViewerMetadata,
  openTalisBooksViewer,
  type ViewerSearchParams,
} from "@/lib/talisbooks/viewer/open-viewer";

interface TalisBooksViewerSlugPageProps {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<ViewerSearchParams>;
}

export async function generateMetadata({
  params,
}: TalisBooksViewerSlugPageProps): Promise<Metadata> {
  const { slug } = await params;
  return generateTalisBooksViewerMetadata({
    slug,
    path: `${TALISBOOKS_ROUTES.VIEWER}/${slug.trim()}`,
  });
}

export default async function TalisBooksViewerSlugPage({
  params,
  searchParams,
}: TalisBooksViewerSlugPageProps) {
  const { slug } = await params;
  const query = searchParams ? await searchParams : {};
  return openTalisBooksViewer({
    slug,
    searchParams: query,
    publicPath: `${TALISBOOKS_ROUTES.VIEWER}/${slug.trim()}`,
  });
}
