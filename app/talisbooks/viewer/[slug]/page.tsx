import { getLocale } from "@/lib/i18n/server";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import TalisBooksViewerShell from "@/components/talisbooks/viewer/TalisBooksViewerShell";
import EbookOwnerTebActions from "@/components/talisbooks/viewer/EbookOwnerTebActions";
import { canManageMapSiteEbooks } from "@/lib/mapsite-edit-auth";
import { viewerPinHasTebEbook } from "@/lib/talispros/mapsite-pin-ebooks-service";
import { resolveViewerBookBySlug } from "@/lib/talisbooks/viewer/load-book";
import { PINNED_TALISBOOK_SLUG } from "@/lib/talisbooks/library/pinned-catalog";
import { TALISBOOKS_ROUTES } from "@/lib/talisbooks/routes";
import { talisbooksViewerShareOgPath } from "@/lib/share/og-card";
import {
  mapsiteOgMetadataImage,
  resolveViewerShareCoverUrl,
  toAbsoluteHttpsOgUrl,
  viewerRealtimeSeoCopy,
} from "@/lib/talispros/mapsite-og-image";
import { createMetadata } from "@/lib/seo";
import { isBookshelfViewerOrigin } from "@/lib/talisbooks/viewer/origin";
import { spreadIndexFromPageIndex } from "@/lib/talisbooks/viewer/spreads";
import { canDownloadReplaceImageTemplates } from "@/lib/talispros/replace-image-templates.server";
import { isTebSampleBookSlug } from "@/lib/talispros/marketing-ebooks";
import {
  loadViewerOwnerNames,
  loadViewerPinLabelTitle,
} from "@/lib/talisbooks/viewer/pin-label-title";

interface TalisBooksViewerSlugPageProps {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{ from?: string | string[]; spread?: string | string[]; page?: string | string[] }>;
}

export async function generateMetadata({
  params,
}: TalisBooksViewerSlugPageProps): Promise<Metadata> {
  const { slug } = await params;
  const normalized = slug.trim();
  const book = await resolveViewerBookBySlug(normalized, await getLocale());

  if (!book) {
    if (normalized === PINNED_TALISBOOK_SLUG) {
      return createMetadata({
      locale: await getLocale(),
        title: "Explore Talisbooks™",
        description:
          "Explore Talisbooks™ — open the sample lookbook. Mapsite pins your place on the map so buyers and partners can find your story.",
        path: `${TALISBOOKS_ROUTES.VIEWER}/${PINNED_TALISBOOK_SLUG}`,
        image: mapsiteOgMetadataImage(
          toAbsoluteHttpsOgUrl(
            talisbooksViewerShareOgPath(PINNED_TALISBOOK_SLUG),
          ),
          "Explore Talisbooks™",
        ),
      });
    }
    return createMetadata({
      locale: await getLocale(),
      title: "Talisbooks™ Viewer",
      description: "Read a Talisbook™ digital lookbook.",
      path: `${TALISBOOKS_ROUTES.VIEWER}/${normalized}`,
      private: true,
      image: false,
    });
  }

  const coverPage = book.pages.find(
    (page) =>
      page.pageRole === "cover" ||
      page.layout === "cover" ||
      page.pageNumber === 1,
  );
  const coverUrl = resolveViewerShareCoverUrl({
    frontCoverImageUrl: book.frontCoverImageUrl,
    coverPageHeroImageUrl: coverPage?.heroImageUrl,
  });
  const address =
    book.pages.find((page) => page.address?.trim())?.address?.trim() || null;
  const [pinLabel, ownerNames] = await Promise.all([
    loadViewerPinLabelTitle({
      bookId: book.id,
      slug: book.slug,
      fastCode: book.fastCode,
      isolatedBookshelf: book.isolatedBookshelf,
    }).catch(() => null),
    loadViewerOwnerNames(book.fastCode).catch(() => [] as string[]),
  ]);
  const copy = viewerRealtimeSeoCopy({
    pinLabel,
    ownerNames,
    title: book.title,
    subtitle: book.subtitle,
    description: book.description,
    address,
    fastCode: book.fastCode,
  });
  // Prefer the front cover for og:image. Keep the parting-shot OG route as a
  // fallback only when no cover art is available.
  const image = coverUrl
    ? mapsiteOgMetadataImage(coverUrl, book.title)
    : mapsiteOgMetadataImage(
        toAbsoluteHttpsOgUrl(talisbooksViewerShareOgPath(book.slug)),
        copy.title,
      );

  return createMetadata({
      locale: await getLocale(),
    title: copy.title,
    description: copy.description,
    path: `${TALISBOOKS_ROUTES.VIEWER}/${book.slug}`,
    image,
  });
}

export default async function TalisBooksViewerSlugPage({
  params,
  searchParams,
}: TalisBooksViewerSlugPageProps) {
  const { slug } = await params;
  const query = searchParams ? await searchParams : {};
  const fromBookshelf = isBookshelfViewerOrigin(query.from);
  const book = await resolveViewerBookBySlug(slug, await getLocale());
  const platformLinksUnlocked = book
    ? await canDownloadReplaceImageTemplates(book.fastCode).catch(() => false)
    : false;
  // Owner / editor of this eBook's Mapsite sees Replace this eBook. Add a new
  // eBook stays on the viewer only while that PIN does not yet have a TEB.
  const ownerTebActions =
    book?.fastCode && book.id && !book.isolatedBookshelf
      ? await canManageMapSiteEbooks(book.fastCode).catch(() => false)
      : false;
  const pinHasEbook =
    ownerTebActions && book?.fastCode && book.id
      ? await viewerPinHasTebEbook({
          mapsiteId: book.mapsiteId,
          fastCode: book.fastCode,
          bookId: book.id,
        }).catch(() => true)
      : true;

  if (!book) {
    notFound();
  }

  const first = (value: string | string[] | undefined) =>
    Array.isArray(value) ? value[0] : value;
  const pageIndex = Number(first(query.page));
  const spreadIndex = Number(first(query.spread));
  const initialNavIndex = Math.max(
    0,
    Number.isFinite(spreadIndex)
      ? spreadIndex
      : Number.isFinite(pageIndex)
        ? spreadIndexFromPageIndex(pageIndex)
        : 0,
  );

  return (
    <TalisBooksViewerShell
      book={book}
      fromBookshelf={fromBookshelf}
      hideClaim={isTebSampleBookSlug(book.slug)}
      initialNavIndex={initialNavIndex}
      platformLinksUnlocked={platformLinksUnlocked}
      ownerActions={
        ownerTebActions && book.fastCode ? (
          <EbookOwnerTebActions
            fastCode={book.fastCode}
            bookId={book.id}
            viewerPath={`${TALISBOOKS_ROUTES.VIEWER}/${book.slug}`}
            showAddNewEbook={!pinHasEbook}
          />
        ) : null
      }
    />
  );
}
