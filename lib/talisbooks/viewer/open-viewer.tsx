import { getLocale } from "@/lib/i18n/server";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import TalisBooksViewerShell from "@/components/talisbooks/viewer/TalisBooksViewerShell";
import EbookOwnerTebActions from "@/components/talisbooks/viewer/EbookOwnerTebActions";
import TebNdaSigner from "@/components/talisbooks/viewer/TebNdaSigner";
import TebAdminGate from "@/components/talisbooks/viewer/TebAdminGate";
import { getAdminSessionAccount } from "@/lib/admin-auth";
import { canManageMapSiteEbooks } from "@/lib/mapsite-edit-auth";
import { adminLoginPathWithNext } from "@/lib/talisbooks/teb-admin-gate";
import { viewerPinHasTebEbook } from "@/lib/talispros/mapsite-pin-ebooks-service";
import { resolveViewerBookBySlug } from "@/lib/talisbooks/viewer/load-book";
import { PINNED_TALISBOOK_SLUG } from "@/lib/talisbooks/library/pinned-catalog";
import { TALISBOOKS_ROUTES } from "@/lib/talisbooks/routes";
import { talisbooksViewerShareOgPath } from "@/lib/share/og-card";
import {
  mapsiteOgMetadataImage,
  resolveViewerShareCoverUrl,
  viewerRealtimeSeoCopy,
} from "@/lib/talispros/mapsite-og-image";
import { createMetadata } from "@/lib/seo";
import { PAGE_SEO_SITE_URL } from "@/lib/seo/page-seo";
import { isBookshelfViewerOrigin } from "@/lib/talisbooks/viewer/origin";
import { spreadIndexFromPageIndex } from "@/lib/talisbooks/viewer/spreads";
import { canDownloadReplaceImageTemplates } from "@/lib/talispros/replace-image-templates.server";
import { isTebSampleBookSlug } from "@/lib/talispros/marketing-ebooks";
import {
  loadViewerOwnerNames,
  loadViewerPinLabelTitle,
} from "@/lib/talisbooks/viewer/pin-label-title";
import {
  loadBookNdaSettings,
  visitorMayOpenTebPages,
} from "@/lib/talisbooks/teb-nda-server";
import { isFastCodeFallbackPinLabel } from "@/lib/talispros/mapsite-og-image";

export type ViewerSearchParams = {
  from?: string | string[];
  spread?: string | string[];
  page?: string | string[];
};

function viewerOgImageUrl(slug: string): string {
  return `${PAGE_SEO_SITE_URL}${talisbooksViewerShareOgPath(slug)}`;
}

/** Public cover for the NDA gate background. Never uses interior page images. */
function tebNdaGateCoverUrl(slug: string, coverImageUrl?: string | null): string {
  return (
    resolveViewerShareCoverUrl({ frontCoverImageUrl: coverImageUrl }) ||
    viewerOgImageUrl(slug)
  );
}

function tebNdaGate(input: {
  bookSlug: string;
  bookTitle: string;
  returnPath: string;
  coverImageUrl?: string | null;
}) {
  return (
    <TebNdaSigner
      bookSlug={input.bookSlug}
      bookTitle={input.bookTitle}
      returnPath={input.returnPath}
      coverImageUrl={tebNdaGateCoverUrl(input.bookSlug, input.coverImageUrl)}
    />
  );
}

function tebAdminGate(input: {
  bookSlug: string;
  bookTitle: string;
  returnPath: string;
  coverImageUrl?: string | null;
}) {
  return (
    <TebAdminGate
      bookTitle={input.bookTitle}
      coverImageUrl={tebNdaGateCoverUrl(input.bookSlug, input.coverImageUrl)}
      loginHref={adminLoginPathWithNext(input.returnPath)}
    />
  );
}

export async function generateTalisBooksViewerMetadata(input: {
  slug: string;
  path: string;
}): Promise<Metadata> {
  const normalized = input.slug.trim();
  const book = await resolveViewerBookBySlug(normalized, await getLocale());

  if (!book) {
    if (normalized === PINNED_TALISBOOK_SLUG) {
      return createMetadata({
        locale: await getLocale(),
        title: "Explore Talisbooks™",
        description:
          "Explore Talisbooks™. Open the sample lookbook. Mapsite pins your place on the map so buyers and partners can find your story.",
        path: `${TALISBOOKS_ROUTES.VIEWER}/${PINNED_TALISBOOK_SLUG}`,
      });
    }
    return createMetadata({
      locale: await getLocale(),
      title: "Talisbooks™ Viewer",
      description: "Read a Talisbook™ digital lookbook.",
      path: input.path,
      private: true,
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
  const [rawPinLabel, ownerNames] = await Promise.all([
    loadViewerPinLabelTitle({
      bookId: book.id,
      slug: book.slug,
      fastCode: book.fastCode,
      isolatedBookshelf: book.isolatedBookshelf,
    }).catch(() => null),
    loadViewerOwnerNames(book.fastCode).catch(() => [] as string[]),
  ]);
  const pinLabel = isFastCodeFallbackPinLabel(rawPinLabel, book.fastCode)
    ? null
    : rawPinLabel;
  const copy = viewerRealtimeSeoCopy({
    pinLabel,
    ownerNames,
    title: book.title,
    subtitle: book.subtitle,
    description: book.description,
    address,
    fastCode: book.fastCode,
  });
  const shareImage = coverUrl
    ? mapsiteOgMetadataImage(viewerOgImageUrl(book.slug), copy.title)
    : undefined;

  return createMetadata({
    locale: await getLocale(),
    title: copy.title,
    description: copy.description,
    path: input.path,
    private: Boolean(book.requireNda || book.requireAdmin),
    shareImage,
  });
}

/**
 * Shared TEB open path for the long viewer URL and the short /<fastCode>/teb URL.
 * A later access gate belongs here so both URLs stay covered.
 */
export async function openTalisBooksViewer(input: {
  slug: string;
  searchParams?: ViewerSearchParams;
  publicPath: string;
}) {
  const query = input.searchParams ?? {};
  const fromBookshelf = isBookshelfViewerOrigin(query.from);

  // Gate before loading interior pages so unsigned visitors never receive them.
  const ndaBook = await loadBookNdaSettings(input.slug);
  if (ndaBook?.requireAdmin) {
    if (!(await getAdminSessionAccount())) {
      return tebAdminGate({
        bookSlug: ndaBook.slug,
        bookTitle: ndaBook.title,
        returnPath: input.publicPath,
        coverImageUrl: ndaBook.coverImageUrl,
      });
    }
  } else if (ndaBook?.requireNda) {
    const mayOpenGated = await visitorMayOpenTebPages({
      slug: ndaBook.slug,
      fastCode: ndaBook.fastCode,
      requireNda: true,
      requireAdmin: false,
    });
    if (!mayOpenGated) {
      return tebNdaGate({
        bookSlug: ndaBook.slug,
        bookTitle: ndaBook.title,
        returnPath: input.publicPath,
        coverImageUrl: ndaBook.coverImageUrl,
      });
    }
  }

  const book = await resolveViewerBookBySlug(input.slug, await getLocale());
  if (!book) {
    notFound();
  }

  const mayOpen = await visitorMayOpenTebPages({
    slug: book.slug,
    fastCode: book.fastCode,
    requireNda: book.requireNda,
    requireAdmin: book.requireAdmin,
  });
  if (!mayOpen) {
    if (book.requireAdmin) {
      return tebAdminGate({
        bookSlug: book.slug,
        bookTitle: book.title,
        returnPath: input.publicPath,
        coverImageUrl: book.frontCoverImageUrl,
      });
    }
    return tebNdaGate({
      bookSlug: book.slug,
      bookTitle: book.title,
      returnPath: input.publicPath,
      coverImageUrl: book.frontCoverImageUrl,
    });
  }

  const platformLinksUnlocked = await canDownloadReplaceImageTemplates(
    book.fastCode,
  ).catch(() => false);
  const ownerTebActions =
    book.fastCode && book.id && !book.isolatedBookshelf
      ? await canManageMapSiteEbooks(book.fastCode).catch(() => false)
      : false;
  const pinHasEbook =
    ownerTebActions && book.fastCode && book.id
      ? await viewerPinHasTebEbook({
          mapsiteId: book.mapsiteId,
          fastCode: book.fastCode,
          bookId: book.id,
        }).catch(() => true)
      : true;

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
