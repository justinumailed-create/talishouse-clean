"use client";

import { useT } from "@/lib/i18n/client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, RotateCw } from "lucide-react";
import {
  orderedViewerImageUrls,
  warmViewerImages,
} from "@/lib/talisbooks/viewer/image-preloader";
import TalisBooksViewerStage, {
  type TalisBooksViewerBinding,
} from "@/components/talisbooks/viewer/TalisBooksViewerStage";
import { ROUTES } from "@/lib/routes";
import { PINNED_TALISBOOK_SLUG } from "@/lib/talisbooks/library/pinned-catalog";
import { MAPSITE_APP_PATH } from "@/lib/talispros/mapsite-state";
import {
  resolveClaimMapsiteId,
  talisBooksViewerCta,
} from "@/lib/talisbooks/cta-mode";
import {
  createEmptyNarrationController,
  enrichCoverPagesWithAgentBranding,
  getViewerSpread,
  getViewerSpreadCount,
  notifyNarrationPageEnter,
  notifyNarrationPageLeave,
  useAutoPageTurn,
  type TalisBooksNarrationController,
  type TalisBooksViewerBook,
} from "@/lib/talisbooks/viewer";
import DemoClaimMarketButton from "@/components/talispros/mapsite/DemoClaimMarketButton";
import EbookPlatformLinks from "@/components/talisbooks/viewer/EbookPlatformLinks";
import { CATALOGUE_BOOKSHELF_PATH } from "@/lib/talisbooks/viewer/origin";
import { AUTO_TEB_SAMPLE_SLUG } from "@/lib/talisbooks/system-ebook-previews";

function TalisBooksViewerClaimCta({ mapsiteId }: { mapsiteId: string }) {
  return (
    <div className="talisbooks-viewer__claim">
      <DemoClaimMarketButton mapsiteId={mapsiteId} align="end" />
    </div>
  );
}

interface TalisBooksViewerShellProps {
  book: TalisBooksViewerBook;
  /** Reserved for future audio narration — unused in playback today. */
  narration?: TalisBooksNarrationController | null;
  /** Opened from the public catalogue Bookshelf: Back to Bookshelf, no Claim / Assign CTA. */
  fromBookshelf?: boolean;
  /** Embedded reader (e.g. /talisu/tsplits): no Claim / Assign CTA, no Back to Bookshelf. */
  hideClaim?: boolean;
  /** ArrowLeft / ArrowRight turn pages while the reader is on screen. */
  keyboardNav?: boolean;
  /** First paint spread index. */
  initialNavIndex?: number;
  /** Server-checked registered owner. Platform files stay locked until this is true. */
  platformLinksUnlocked?: boolean;
  /** Owner-only Replace this eBook / Add a new eBook (server-rendered). */
  ownerActions?: React.ReactNode;
  /** Custom back link target (e.g. the hidden bookshelf). Shows the back link when set. */
  backHref?: string;
  /** Label for `backHref`. Defaults to "Back to Bookshelf". */
  backLabel?: string;
  /** Hide the PowerPoint / Keynote / Google Slides header controls. */
  hidePlatformLinks?: boolean;
}

function withCoverBranding(book: TalisBooksViewerBook): TalisBooksViewerBook {
  return {
    ...book,
    pages: enrichCoverPagesWithAgentBranding(book.pages),
  };
}

export default function TalisBooksViewerShell({
  book: initialBook,
  narration = null,
  fromBookshelf = false,
  hideClaim = false,
  keyboardNav = false,
  initialNavIndex = 0,
  platformLinksUnlocked = false,
  ownerActions = null,
  backHref,
  backLabel,
  hidePlatformLinks = false,
}: TalisBooksViewerShellProps) {
  const showClaim = !fromBookshelf && !hideClaim;
  const tv = useT().viewer;
  const narrationController = narration ?? createEmptyNarrationController();

  const [book, setBook] = useState<TalisBooksViewerBook>(() =>
    withCoverBranding(initialBook),
  );

  useEffect(() => {
    setBook(withCoverBranding(initialBook));
  }, [initialBook]);

  /** Mobile portrait: CSS-rotate the flipbook stage to landscape for spreads. */
  const [stageLandscape, setStageLandscape] = useState(false);

  const spreadOptions = useMemo(
    () => ({
      coverSpreadOpening: Boolean(book.coverSpreadOpening),
      backCoverImageUrl: book.backCoverImageUrl,
      backCoverTitle: book.title,
    }),
    [book.coverSpreadOpening, book.backCoverImageUrl, book.title],
  );

  const spreadCount = useMemo(
    () => getViewerSpreadCount(book.pages.length),
    [book.pages.length],
  );
  const navCount = useMemo(() => Math.max(spreadCount, 1), [spreadCount]);

  const isMagazine = true;

  const [binding, setBinding] = useState<TalisBooksViewerBinding>(
    isMagazine ? "open" : "closed-front",
  );
  const [direction, setDirection] = useState<1 | -1>(1);
  const previousNavRef = useRef(0);
  const flippingRef = useRef(false);
  const goToRef = useRef<(index: number) => void>(() => {});

  const {
    pageIndex: navIndex,
    goNext,
    goPrevious,
    goTo,
  } = useAutoPageTurn({
    pageCount: navCount,
    initialIndex: initialNavIndex,
    wrap: false,
    onReachEnd: () => {
      setDirection(1);
      if (isMagazine) {
        goToRef.current(0);
        previousNavRef.current = 0;
        return;
      }
      setBinding("closed-back");
    },
    onPageChange: (nextNavIndex) => {
      const previous = getViewerSpread(
        book.pages,
        previousNavRef.current,
        spreadOptions,
      );
      const next = getViewerSpread(book.pages, nextNavIndex, spreadOptions);
      const leavePage = previous.right ?? previous.left;
      const enterPage = next.left ?? next.right;
      if (leavePage) {
        notifyNarrationPageLeave(narrationController, leavePage.pageNumber);
      }
      if (enterPage) {
        notifyNarrationPageEnter(narrationController, enterPage.pageNumber);
      }
      previousNavRef.current = nextNavIndex;
    },
  });

  useEffect(() => {
    goToRef.current = goTo;
  }, [goTo]);

  // Latest nav handlers for window-level keyboard listeners.
  const navHandlersRef = useRef<{
    next: () => void;
    previous: () => void;
  }>({ next: () => {}, previous: () => {} });

  useEffect(() => {
    if (!keyboardNav) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))
      ) {
        return;
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        navHandlersRef.current.next();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        navHandlersRef.current.previous();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [keyboardNav]);

  const effectiveNavIndex = navIndex;
  const lastNavIndex = Math.max(navCount - 1, 0);
  const spread =
    book.pages.length > 0
      ? getViewerSpread(book.pages, effectiveNavIndex, spreadOptions)
      : { index: 0, left: null, right: null };

  // Faces paint from CSS backgrounds, so an unwarmed page turns into a blank
  // leaf mid-flip. Keep downloads running ahead of wherever the reader is.
  const activePageIndex = (spread.left ?? spread.right)
    ? book.pages.indexOf((spread.left ?? spread.right)!)
    : 0;

  useEffect(() => {
    warmViewerImages(orderedViewerImageUrls(book, Math.max(activePageIndex, 0)));
  }, [book, activePageIndex]);

  if (book.pages.length === 0 || spreadCount === 0) {
    return (
      <div className="talisbooks-viewer">
        <p className="talisbooks-viewer__empty">This book has no pages yet.</p>
        {/* No stray SamCart Register on the ebook page — Register lives in the blue navbar. */}
        {showClaim && talisBooksViewerCta(book) === "claim" ? (
          <TalisBooksViewerClaimCta
            mapsiteId={resolveClaimMapsiteId(book.mapsiteId)}
          />
        ) : null}
      </div>
    );
  }

  const openBook = (toNav = 0) => {
    setBinding("open");
    setDirection(1);
    goTo(toNav);
    previousNavRef.current = toNav;
  };

  const handleNext = () => {
    if (flippingRef.current) {
      return;
    }
    if (!isMagazine && binding === "closed-front") {
      openBook(0);
      return;
    }
    if (!isMagazine && binding === "closed-back") {
      openBook(lastNavIndex);
      return;
    }
    if (effectiveNavIndex >= lastNavIndex) {
      setDirection(1);
      if (isMagazine) {
        // Last spread → restart at the front cover.
        goTo(0);
        previousNavRef.current = 0;
        return;
      }
      setBinding("closed-back");
      return;
    }
    setDirection(1);
    goNext();
  };

  const handlePrevious = () => {
    if (flippingRef.current) {
      return;
    }
    if (!isMagazine && binding === "closed-back") {
      openBook(lastNavIndex);
      return;
    }
    if (!isMagazine && binding === "closed-front") {
      return;
    }
    if (effectiveNavIndex <= 0) {
      setDirection(-1);
      if (!isMagazine) {
        setBinding("closed-front");
      }
      return;
    }
    setDirection(-1);
    goPrevious();
  };

  navHandlersRef.current = {
    next: handleNext,
    previous: handlePrevious,
  };

  const handleOpenBook = () => {
    openBook(binding === "closed-back" ? lastNavIndex : 0);
  };

  const isPinnedShowcase = book.slug === PINNED_TALISBOOK_SLUG;
  const surfaceCta = talisBooksViewerCta(book);
  const claimMapsiteId = resolveClaimMapsiteId(book.mapsiteId);

  return (
    <div
      className={[
        "talisbooks-viewer",
        isMagazine ? "talisbooks-viewer--magazine" : "talisbooks-viewer--hardcover",
        book.slug === AUTO_TEB_SAMPLE_SLUG ? "talisbooks-viewer--auto-teb" : "",
        stageLandscape ? "talisbooks-viewer--stage-landscape" : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <header
        className={[
          "talisbooks-viewer__header",
          fromBookshelf || backHref ? "talisbooks-viewer__header--with-back" : "",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        {fromBookshelf ? (
          <Link
            href={CATALOGUE_BOOKSHELF_PATH}
            className="talisbooks-viewer__back talisbooks-viewer__back--bookshelf"
            data-testid="viewer-back-to-bookshelf"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{tv.backToBookshelf}</span>
          </Link>
        ) : backHref ? (
          <Link
            href={backHref}
            className="talisbooks-viewer__back talisbooks-viewer__back--bookshelf"
            data-testid="viewer-back-link"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{backLabel ?? tv.backToBookshelf}</span>
          </Link>
        ) : null}
        <div
          className="talisbooks-viewer__headline-row"
          data-testid="ebook-viewer-headline-row"
        >
          <div className="talisbooks-viewer__heading">
            <p className="talisbooks-viewer__eyebrow">
              {isMagazine
                ? book.listingProfile === "fsbo"
                  ? tv.eyebrowFsbo
                  : tv.eyebrowMagazine
                : tv.eyebrowViewer}
            </p>
            <h1 className="talisbooks-viewer__title">{book.title}</h1>
            {book.subtitle ? (
              <p className="talisbooks-viewer__subtitle">{book.subtitle}</p>
            ) : null}
          </div>
          <div
            className={[
              "talisbooks-viewer__header-actions",
              isPinnedShowcase ? "talisbooks-viewer__header-actions--matched" : "",
              isPinnedShowcase || hidePlatformLinks
                ? ""
                : "talisbooks-viewer__header-actions--ebook",
            ]
              .filter(Boolean)
              .join(" ")}
            data-testid="ebook-viewer-header-actions"
          >
            {isPinnedShowcase ? (
              <Link href={ROUTES.HOME} className="talisbooks-viewer__back">
                {tv.home}
              </Link>
            ) : null}
            {/* No Back to Mapsite on the ebook viewer — the blue navbar handles navigation. */}
            {isPinnedShowcase ? (
              <Link href={ROUTES.CATALOG} className="talisbooks-viewer__back">
                {tv.product}
              </Link>
            ) : null}
            {isPinnedShowcase && book.pdfDownloadUrl ? (
              <a
                href={book.pdfDownloadUrl}
                download={book.pdfDownloadFileName || true}
                className="talisbooks-viewer__back"
              >
                {tv.downloadPdf}
              </a>
            ) : null}
            {isPinnedShowcase || hidePlatformLinks ? null : (
              <>
                <div className="talisbooks-viewer__ebook-btn-row">
                  {ownerActions}
                  {platformLinksUnlocked ? (
                    <EbookPlatformLinks
                      unlocked={platformLinksUnlocked}
                      variant="viewer"
                      buttonsOnly
                    />
                  ) : null}
                </div>
                {platformLinksUnlocked ? (
                  <EbookPlatformLinks
                    unlocked={platformLinksUnlocked}
                    variant="viewer"
                  />
                ) : null}
              </>
            )}
            {isPinnedShowcase ? (
              <Link href={MAPSITE_APP_PATH} className="talisbooks-viewer__back">
                {tv.markets}
              </Link>
            ) : null}
            {isPinnedShowcase ? (
              <Link href={ROUTES.ADMIN_DASHBOARD} className="talisbooks-viewer__back">
                {tv.globalAdmin}
              </Link>
            ) : null}
          </div>
        </div>
      </header>
      <div className="talisbooks-viewer__layout">
        {/*
          Stage column = every pixel under the navbar + compact header. It is a
          CSS size container: the open book contain-fits it (see globals.css),
          and the orient FAB overlays a corner instead of eating rows.
        */}
        <div className="talisbooks-viewer__stage-column">
          <button
            type="button"
            className={[
              "talisbooks-viewer__orient-fab",
              stageLandscape ? "talisbooks-viewer__orient-fab--active" : "",
            ]
              .filter(Boolean)
              .join(" ")}
            aria-pressed={stageLandscape}
            onClick={() => setStageLandscape((current) => !current)}
            title={stageLandscape ? tv.portraitStage : tv.landscapeStage}
            aria-label={
              stageLandscape
                ? tv.toPortraitAria
                : tv.toLandscapeAria
            }
          >
            <RotateCw className="h-4 w-4" aria-hidden="true" />
            <span>{stageLandscape ? tv.portrait : tv.landscape}</span>
          </button>
          <TalisBooksViewerStage
            book={book}
            binding={isMagazine ? "open" : binding}
            navIndex={effectiveNavIndex}
            navCount={navCount}
            direction={direction}
            magazine={isMagazine}
            onFlippingChange={(flipping) => {
              flippingRef.current = flipping;
            }}
            onRequestNext={handleNext}
            onRequestPrevious={handlePrevious}
            onOpenBook={handleOpenBook}
          />
        </div>
      </div>
      {/* Issued-FAST ebooks: no stray SamCart Register (navbar dropdown covers it). */}
      {showClaim && surfaceCta === "claim" ? (
        <TalisBooksViewerClaimCta mapsiteId={claimMapsiteId} />
      ) : null}
    </div>
  );
}
