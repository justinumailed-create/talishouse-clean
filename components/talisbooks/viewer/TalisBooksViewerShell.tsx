"use client";

import { useT } from "@/lib/i18n/client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, RotateCw } from "lucide-react";
import {
  orderedViewerImageUrls,
  warmViewerImages,
} from "@/lib/talisbooks/viewer/image-preloader";
import { TalisBooksViewerPlaybackRail } from "@/components/talisbooks/viewer/TalisBooksViewerRails";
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
  convertViewerNavIndex,
  createEmptyNarrationController,
  enrichCoverPagesWithAgentBranding,
  getViewerSpread,
  getViewerSpreadCount,
  notifyNarrationPageEnter,
  notifyNarrationPageLeave,
  useAutoPageTurn,
  type TalisBooksNarrationController,
  type TalisBooksViewerBook,
  type TalisBooksViewerViewMode,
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
  /** Phones (≤ 640 px wide) open in single-page view instead of spreads. */
  singleOnMobile?: boolean;
  /** First paint: spread or one page. Used by preview links. */
  initialViewMode?: TalisBooksViewerViewMode;
  /** First paint index (a spread index, or a page index in single view). */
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
  singleOnMobile = false,
  initialViewMode = "spread",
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

  const [viewMode, setViewMode] = useState<TalisBooksViewerViewMode>(initialViewMode);
  const viewModeRef = useRef(viewMode);
  useEffect(() => {
    viewModeRef.current = viewMode;
  }, [viewMode]);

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
  const navCount = useMemo(
    () =>
      viewMode === "single"
        ? Math.max(book.pages.length, 1)
        : Math.max(spreadCount, 1),
    [viewMode, book.pages.length, spreadCount],
  );

  const isMagazine = true;

  const [binding, setBinding] = useState<TalisBooksViewerBinding>(
    isMagazine ? "open" : "closed-front",
  );
  const [direction, setDirection] = useState<1 | -1>(1);
  const previousNavRef = useRef(0);
  const stageHoverRef = useRef(false);
  const flippingRef = useRef(false);
  const goToRef = useRef<(index: number) => void>(() => {});

  const {
    pageIndex: navIndex,
    autoPlaying,
    intervalMs,
    goNext,
    goPrevious,
    goTo,
    setAutoPlaying,
    setPausedByHover,
    setIntervalMs,
  } = useAutoPageTurn({
    pageCount: navCount,
    initialIndex: initialNavIndex,
    initialAutoPlaying: false,
    wrap: false,
    onReachEnd: () => {
      setDirection(1);
      setAutoPlaying(false);
      if (isMagazine) {
        goToRef.current(0);
        previousNavRef.current = 0;
        return;
      }
      setBinding("closed-back");
    },
    onPageChange: (nextNavIndex) => {
      const mode = viewModeRef.current;
      if (mode === "spread") {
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
      } else {
        const leavePage = book.pages[previousNavRef.current];
        const enterPage = book.pages[nextNavIndex];
        if (leavePage) {
          notifyNarrationPageLeave(narrationController, leavePage.pageNumber);
        }
        if (enterPage) {
          notifyNarrationPageEnter(narrationController, enterPage.pageNumber);
        }
      }
      previousNavRef.current = nextNavIndex;
    },
  });

  useEffect(() => {
    goToRef.current = goTo;
  }, [goTo]);

  // Latest nav handlers for window-level listeners (keyboard, media query).
  const navHandlersRef = useRef<{
    next: () => void;
    previous: () => void;
    setMode: (mode: TalisBooksViewerViewMode) => void;
  }>({ next: () => {}, previous: () => {}, setMode: () => {} });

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

  useEffect(() => {
    if (!singleOnMobile || typeof window.matchMedia !== "function") return;
    const query = window.matchMedia("(max-width: 640px)");
    const apply = () => navHandlersRef.current.setMode(query.matches ? "single" : "spread");
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, [singleOnMobile]);

  const syncStagePause = () => {
    setPausedByHover(stageHoverRef.current || flippingRef.current);
  };

  const effectiveNavIndex = navIndex;
  const lastNavIndex = Math.max(navCount - 1, 0);
  const spread =
    book.pages.length > 0
      ? getViewerSpread(book.pages, effectiveNavIndex, spreadOptions)
      : { index: 0, left: null, right: null };

  // Faces paint from CSS backgrounds, so an unwarmed page turns into a blank
  // leaf mid-flip. Keep downloads running ahead of wherever the reader is.
  const activePageIndex =
    viewMode === "single"
      ? effectiveNavIndex
      : (spread.left ?? spread.right)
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

  const handleViewModeChange = (nextMode: TalisBooksViewerViewMode) => {
    if (nextMode === viewMode) {
      return;
    }
    const target = convertViewerNavIndex(
      viewMode,
      nextMode,
      effectiveNavIndex,
      book.pages.length,
    );
    setViewMode(nextMode);
    goToRef.current(target);
    previousNavRef.current = target;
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
      setAutoPlaying(false);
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
    setAutoPlaying(false);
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
      setAutoPlaying(false);
      if (!isMagazine) {
        setBinding("closed-front");
      }
      return;
    }
    setDirection(-1);
    setAutoPlaying(false);
    goPrevious();
  };

  navHandlersRef.current = {
    next: handleNext,
    previous: handlePrevious,
    setMode: handleViewModeChange,
  };

  const handleToggleAutoplay = () => {
    if (!isMagazine && binding !== "open") {
      openBook(binding === "closed-back" ? lastNavIndex : 0);
      setAutoPlaying(true);
      return;
    }
    setAutoPlaying((current) => !current);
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
          ].join(" ")}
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
              {ownerActions}
              <EbookPlatformLinks unlocked={platformLinksUnlocked} />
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
      </header>
      <div className="talisbooks-viewer__layout">
        {/*
          Stage column = every pixel under the navbar + compact header. It is a
          CSS size container: the open book contain-fits it (see globals.css),
          and the rail / orient FAB overlay its corners instead of eating rows.
        */}
        <div className="talisbooks-viewer__stage-column">
          <TalisBooksViewerPlaybackRail
            viewMode={viewMode}
            autoPlaying={autoPlaying}
            intervalMs={intervalMs}
            stageLandscape={stageLandscape}
            onViewModeChange={handleViewModeChange}
            onToggleAutoplay={handleToggleAutoplay}
            onIntervalChange={setIntervalMs}
            onToggleStageLandscape={() => setStageLandscape((current) => !current)}
          />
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
            viewMode={viewMode}
            navIndex={effectiveNavIndex}
            navCount={navCount}
            direction={direction}
            magazine={isMagazine}
            onHoverChange={(hovered) => {
              stageHoverRef.current = hovered;
              syncStagePause();
            }}
            onFlippingChange={(flipping) => {
              flippingRef.current = flipping;
              syncStagePause();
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
