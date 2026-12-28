import { fetchOgImageBuffer } from "@/lib/share/fetch-og-image";
import { renderCoverOgCard } from "@/lib/share/render-cover-og";
import { resolveViewerShareCoverUrl } from "@/lib/talispros/mapsite-og-image";
import { resolveViewerBookBySlug } from "@/lib/talisbooks/viewer/load-book";
import { readPublicAsset } from "@/lib/share/read-public-asset";
import { TSPLITS_OG_IMAGE_PATH } from "@/lib/seo/page-seo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const HEADERS = {
  "Content-Type": "image/jpeg",
  "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
};

async function windsweptJpeg(): Promise<Buffer | null> {
  return readPublicAsset(TSPLITS_OG_IMAGE_PATH);
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const normalized = slug?.trim() || "";

  try {
    const book = normalized ? await resolveViewerBookBySlug(normalized) : null;
    const coverPage = book?.pages.find(
      (page) =>
        page.pageRole === "cover" ||
        page.layout === "cover" ||
        page.pageNumber === 1,
    );
    const coverUrl = book
      ? resolveViewerShareCoverUrl({
          frontCoverImageUrl: book.frontCoverImageUrl,
          coverPageHeroImageUrl: coverPage?.heroImageUrl,
        })
      : null;
    const cover = coverUrl ? await fetchOgImageBuffer(coverUrl) : null;
    if (cover) {
      const jpeg = await renderCoverOgCard(cover);
      return new Response(new Uint8Array(jpeg), { headers: HEADERS });
    }
    const fallback = await windsweptJpeg();
    if (fallback) {
      return new Response(new Uint8Array(fallback), { headers: HEADERS });
    }
    return new Response("Open Graph image is unavailable.", { status: 500 });
  } catch (error) {
    console.error(
      "[og] Talisbooks™ card failed:",
      error instanceof Error ? error.message : error,
    );
    const fallback = await windsweptJpeg();
    if (fallback) {
      return new Response(new Uint8Array(fallback), { headers: HEADERS });
    }
    return new Response("Open Graph image is unavailable.", { status: 500 });
  }
}
