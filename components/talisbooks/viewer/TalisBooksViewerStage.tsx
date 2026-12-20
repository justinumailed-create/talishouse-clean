"use client";

import { useT } from "@/lib/i18n/client";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import TalisBooksPageRenderer from "@/components/talisbooks/viewer/TalisBooksPageRenderer";
import { peekWarmedViewerImage } from "@/lib/talisbooks/viewer/image-preloader";
import {
  bookFrameSpreadImageUrl,
  clampSpreadAspectRatio,
  displayBookSpreadAspect,
  isMattedSpreadPage,
  RESERVED_BOOK_SPREAD_ASPECT,
} from "@/lib/talisbooks/viewer/spread-layout";
import {
  TALISBOOKS_VIEWER_DRAG_THRESHOLD_PX,
  TALISBOOKS_VIEWER_FLIP_COMMIT_PROGRESS,
  TALISBOOKS_VIEWER_LONG_PRESS_MS,
  TALISBOOKS_VIEWER_SINGLE_DRAG_THRESHOLD_PX,
  TALISBOOKS_VIEWER_SINGLE_FLIP_COMMIT_PROGRESS,
  TALISBOOKS_VIEWER_SINGLE_FLIP_COMMIT_VELOCITY,
  TALISBOOKS_VIEWER_SINGLE_TURN_DURATION_MS,
  TALISBOOKS_VIEWER_TURN_DURATION_MS,
  TALISBOOKS_VIEWER_WRAP_IN_MS,
  TALISBOOKS_VIEWER_WRAP_OUT_MS,
  TALISBOOKS_VIEWER_WRAP_SWAP_MS,
  adjacentNavIndex,
  describeViewerPage,
  describeViewerSpread,
  getViewerSpread,
  magazineSoloShiftPercent,
  playViewerFlipSound,
  resolveFlippingSpreadFaces,
  singleFlipRotateY,
  spreadFlipRotateY,
  type TalisBooksViewerBook,
  type TalisBooksViewerPage,
  type TalisBooksViewerSpread,
  type TalisBooksViewerViewMode,
} from "@/lib/talisbooks/viewer";

export type TalisBooksViewerBinding = "closed-front" | "open" | "closed-back";

interface TalisBooksViewerStageProps {
  book: TalisBooksViewerBook;
  binding: TalisBooksViewerBinding;
  viewMode: TalisBooksViewerViewMode;
  navIndex: number;
  navCount: number;
  direction: 1 | -1;
  /** Issuu soft-cover magazine: no hardcover spine / closed case. */
  magazine?: boolean;
  onHoverChange?: (hovered: boolean) => void;
  onFlippingChange?: (flipping: boolean) => void;
  onRequestNext: () => void;
  onRequestPrevious: () => void;
  onOpenBook: () => void;
}

const FLIP_EASE: [number, number, number, number] = [0.4, 0.0, 0.2, 1];
const OPEN_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

type WrapPhase = "idle" | "out" | "swap" | "in";

function wrapOpacityDuration(wrapPhase: WrapPhase): number {
  if (wrapPhase === "out") {
    return TALISBOOKS_VIEWER_WRAP_OUT_MS / 1000;
  }
  if (wrapPhase === "swap") {
    return 0;
  }
  if (wrapPhase === "in") {
    return TALISBOOKS_VIEWER_WRAP_IN_MS / 1000;
  }
  return 0.4;
}

type FlipMode = "program" | "gesture" | "local";

type ActiveFlip = {
  from: number;
  to: number;
  direction: 1 | -1;
  mode: FlipMode;
};

function ViewerTurnButtons({
  disablePrev,
  disableNext,
  busy,
  onPrevious,
  onNext,
}: {
  disablePrev: boolean;
  disableNext: boolean;
  busy: boolean;
  onPrevious: () => void;
  onNext: () => void;
}) {
  const tv = useT().viewer;
  const startTurn = (event: ReactPointerEvent<HTMLButtonElement>, turn: () => void) => {
    if (event.button !== 0) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    if (!busy) {
      turn();
    }
  };

  return (
    <div className="talisbooks-viewer-stage__nav">
      <button
        type="button"
        className="talisbooks-viewer-stage__nav-btn talisbooks-viewer-stage__nav-btn--prev"
        aria-label={tv.previousPage}
        disabled={disablePrev || busy}
        onPointerDown={(event) => startTurn(event, onPrevious)}
        onClick={(event) => {
          if (event.detail !== 0) {
            event.preventDefault();
            return;
          }
          if (!disablePrev && !busy) {
            onPrevious();
          }
        }}
      >
        <ChevronLeft className="h-6 w-6" aria-hidden="true" />
      </button>
      <button
        type="button"
        className="talisbooks-viewer-stage__nav-btn talisbooks-viewer-stage__nav-btn--next"
        aria-label={tv.nextPage}
        disabled={disableNext || busy}
        onPointerDown={(event) => startTurn(event, onNext)}
        onClick={(event) => {
          if (event.detail !== 0) {
            event.preventDefault();
            return;
          }
          if (!disableNext && !busy) {
            onNext();
          }
        }}
      >
        <ChevronRight className="h-6 w-6" aria-hidden="true" />
      </button>
    </div>
  );
}

function SoftBlank({ side }: { side: "left" | "right" }) {
  /* Placeholder only for flip geometry; solo cover/back CSS collapses the empty leaf. */
  return (
    <div
      className={[
        "talisbooks-viewer-page",
        "talisbooks-viewer-page--soft-blank",
        side === "left"
          ? "talisbooks-viewer-page--soft-blank-left"
          : "talisbooks-viewer-page--soft-blank-right",
      ].join(" ")}
      aria-hidden="true"
    />
  );
}

function Endpaper({ side }: { side: "left" | "right" }) {
  return (
    <div
      className={[
        "talisbooks-viewer-page",
        "talisbooks-viewer-page--endpaper",
        side === "left"
          ? "talisbooks-viewer-page--endpaper-left"
          : "talisbooks-viewer-page--endpaper-right",
      ].join(" ")}
      aria-hidden="true"
    />
  );
}

function BookPageFace({
  page,
  side,
  magazine = false,
}: {
  page: TalisBooksViewerPage | null;
  side: "left" | "right";
  magazine?: boolean;
}) {
  if (!page) {
    return magazine ? <SoftBlank side={side} /> : <Endpaper side={side} />;
  }

  const darkFolio =
    page.pageRole === "cover" ||
    page.layout === "full_bleed" ||
    page.layout === "global_content" ||
    ((page.layout === "centerfold_left" || page.layout === "centerfold_right") &&
      !isMattedSpreadPage(page)) ||
    page.layout === "parting" ||
    page.layout === "cover" ||
    page.layout === "maps";

  // Listing layouts print their own page number in the page footer, so the
  // stage folio would show the number twice (Arun, Dec 14).
  const printsOwnNumber =
    page.layout === "listing" ||
    page.layout === "photo_gallery" ||
    page.layout === "listing_quarter" ||
    page.layout === "listing_classifieds";

  return (
    <div className={`talisbooks-viewer-book__face talisbooks-viewer-book__face--${side}`}>
      <TalisBooksPageRenderer page={page} />
      {printsOwnNumber ? null : (
      <span
        className={[
          "talisbooks-viewer-stage__folio",
          darkFolio ? "talisbooks-viewer-stage__folio--light" : "",
        ]
          .filter(Boolean)
          .join(" ")}
        aria-hidden="true"
      >
        {page.pageNumber}
      </span>
      )}
    </div>
  );
}

/**
 * One double-sided leaf rotating 0→±180° around the gutter.
 * Front = outgoing page; back = incoming page. Never unmounts at 90°,
 * so the scene never shows an empty/black panel at the fold.
 */
function FlipLeaf({
  direction,
  front,
  back,
  progress,
  magazine = false,
  hideBackUntilMid = false,
}: {
  direction: 1 | -1;
  front: TalisBooksViewerPage | null;
  back: TalisBooksViewerPage | null;
  progress: MotionValue<number>;
  magazine?: boolean;
  /** Cover open: keep next-spread art off the leaf back until past 90°. */
  hideBackUntilMid?: boolean;
}) {
  const forward = direction > 0;
  const [fromY, toY] = spreadFlipRotateY(direction);
  const rotateY = useTransform(progress, [0, 1], [fromY, toY]);
  const liftX = useTransform(progress, [0, 0.48, 1], [0, 9, 0]);
  const liftZ = useTransform(progress, [0, 0.48, 1], [0, 48, 0]);
  const frontShade = useTransform(progress, [0, 0.42, 0.5, 1], [0.05, 0.52, 0, 0]);
  const backShade = useTransform(progress, [0, 0.5, 0.62, 1], [0, 0, 0.5, 0.06]);
  const curl = useTransform(progress, [0, 0.22, 0.5, 0.78, 1], [0.08, 0.42, 0.62, 0.32, 0.04]);

  return (
    <motion.div
      className={[
        "talisbooks-viewer-book__leaf",
        forward
          ? "talisbooks-viewer-book__leaf--fwd"
          : "talisbooks-viewer-book__leaf--bwd",
      ].join(" ")}
      style={{
        transformStyle: "preserve-3d",
        rotateY,
        rotateX: liftX,
        translateZ: liftZ,
      }}
      data-hide-back={hideBackUntilMid ? "until-mid" : undefined}
    >
      <div className="talisbooks-viewer-book__leaf-face talisbooks-viewer-book__leaf-face--front">
        <BookPageFace page={front} side={forward ? "right" : "left"} magazine={magazine} />
        <motion.span
          className={[
            "talisbooks-viewer-book__leaf-shade",
            forward ? "" : "talisbooks-viewer-book__leaf-shade--rtl",
          ]
            .filter(Boolean)
            .join(" ")}
          style={{ opacity: frontShade }}
          aria-hidden="true"
        />
        <motion.span
          className={[
            "talisbooks-viewer-book__leaf-curl",
            forward ? "" : "talisbooks-viewer-book__leaf-curl--rtl",
          ]
            .filter(Boolean)
            .join(" ")}
          style={{ opacity: curl }}
          aria-hidden="true"
        />
      </div>
      <div className="talisbooks-viewer-book__leaf-face talisbooks-viewer-book__leaf-face--back">
        <BookPageFace page={back} side={forward ? "left" : "right"} magazine={magazine} />
        <motion.span
          className={[
            "talisbooks-viewer-book__leaf-shade",
            forward ? "talisbooks-viewer-book__leaf-shade--rtl" : "",
          ]
            .filter(Boolean)
            .join(" ")}
          style={{ opacity: backShade }}
          aria-hidden="true"
        />
      </div>
      <span className="talisbooks-viewer-book__leaf-edge" aria-hidden="true" />
    </motion.div>
  );
}

/** Single-page peel with a paper back so the 90° edge is never a black plane. */
function SingleFlipLeaf({
  direction,
  page,
  progress,
  magazine = false,
}: {
  direction: 1 | -1;
  page: TalisBooksViewerPage | null;
  progress: MotionValue<number>;
  magazine?: boolean;
}) {
  const forward = direction > 0;
  const [fromY, toY] = singleFlipRotateY(direction);
  const rotateY = useTransform(progress, [0, 1], [fromY, toY]);
  const liftX = useTransform(progress, [0, 0.45, 1], [0, 8, 0]);
  const liftZ = useTransform(progress, [0, 0.45, 1], [0, 36, 0]);
  const shade = useTransform(progress, [0, 0.4, 0.85, 1], [0.06, 0.46, 0.2, 0.04]);
  const opacity = useTransform(progress, [0, 0.86, 1], [1, 1, 0]);

  return (
    <motion.div
      className={[
        "talisbooks-viewer-book__leaf",
        "talisbooks-viewer-book__leaf--single",
        forward
          ? "talisbooks-viewer-book__leaf--single-fwd"
          : "talisbooks-viewer-book__leaf--single-bwd",
      ].join(" ")}
      style={{
        transformStyle: "preserve-3d",
        rotateY,
        rotateX: liftX,
        translateZ: liftZ,
        opacity,
      }}
    >
      <div className="talisbooks-viewer-book__leaf-face talisbooks-viewer-book__leaf-face--front talisbooks-viewer-book__leaf-face--single">
        <BookPageFace page={page} side={forward ? "right" : "left"} magazine={magazine} />
        <motion.span
          className={[
            "talisbooks-viewer-book__leaf-shade",
            forward ? "" : "talisbooks-viewer-book__leaf-shade--rtl",
          ]
            .filter(Boolean)
            .join(" ")}
          style={{ opacity: shade }}
          aria-hidden="true"
        />
      </div>
      <div className="talisbooks-viewer-book__leaf-face talisbooks-viewer-book__leaf-face--back talisbooks-viewer-book__leaf-face--single">
        <SoftBlank side={forward ? "left" : "right"} />
      </div>
      <span className="talisbooks-viewer-book__leaf-edge" aria-hidden="true" />
    </motion.div>
  );
}

function resolveFrontCoverUrl(book: TalisBooksViewerBook): string {
  if (!book) {
    return "";
  }
  if (book.frontCoverImageUrl) {
    return book.frontCoverImageUrl;
  }
  const cover = book.pages?.find((page) => page.pageRole === "cover");
  return cover?.heroImageUrl ?? "";
}

function resolveBackCoverUrl(book: TalisBooksViewerBook): string {
  if (!book?.pages?.length) {
    return resolveFrontCoverUrl(book);
  }
  if (book.backCoverImageUrl) {
    return book.backCoverImageUrl;
  }
  const property = [...book.pages]
    .reverse()
    .find((page) => page.pageRole === "property_content" && page.heroImageUrl);
  return property?.heroImageUrl ?? resolveFrontCoverUrl(book);
}

function ClosedHardCover({
  side,
  title,
  subtitle,
  imageUrl,
  onOpen,
}: {
  side: "front" | "back";
  title: string;
  subtitle?: string;
  imageUrl: string;
  onOpen: () => void;
}) {
  const tv = useT().viewer;
  return (
    <button
      type="button"
      className={[
        "talisbooks-viewer-hardcover",
        side === "front"
          ? "talisbooks-viewer-hardcover--front"
          : "talisbooks-viewer-hardcover--back",
      ].join(" ")}
      onPointerDown={(event) => {
        if (event.button !== 0) {
          return;
        }
        event.preventDefault();
        onOpen();
      }}
      onClick={(event) => {
        event.preventDefault();
        onOpen();
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onOpen();
        }
      }}
      aria-label={(side === "front" ? tv.openTitle : tv.reopenTitle).replace("{title}", title)}
    >
      <span className="talisbooks-viewer-hardcover__cast" aria-hidden="true" />
      <span className="talisbooks-viewer-hardcover__case" aria-hidden="true">
        <span className="talisbooks-viewer-hardcover__board" />
        <span className="talisbooks-viewer-hardcover__rim" />
        <span className="talisbooks-viewer-hardcover__edge talisbooks-viewer-hardcover__edge--top" />
        <span className="talisbooks-viewer-hardcover__edge talisbooks-viewer-hardcover__edge--fore" />
        <span className="talisbooks-viewer-hardcover__edge talisbooks-viewer-hardcover__edge--bottom" />
        <span className="talisbooks-viewer-hardcover__spine">
          <span className="talisbooks-viewer-hardcover__spine-ridge" />
        </span>
        <span className="talisbooks-viewer-hardcover__block">
          <span className="talisbooks-viewer-hardcover__block-sheet talisbooks-viewer-hardcover__block-sheet--a" />
          <span className="talisbooks-viewer-hardcover__block-sheet talisbooks-viewer-hardcover__block-sheet--b" />
          <span className="talisbooks-viewer-hardcover__block-face" />
          <span className="talisbooks-viewer-hardcover__block-top" />
          <span className="talisbooks-viewer-hardcover__block-bottom" />
        </span>
      </span>
      <span className="talisbooks-viewer-hardcover__wrap">
        <span
          className="talisbooks-viewer-hardcover__art"
          style={
            imageUrl
              ? { backgroundImage: `url(${imageUrl})` }
              : {
                  backgroundImage:
                    "linear-gradient(145deg, #1c1917 0%, #44403c 48%, #a8a29e 100%)",
                }
          }
        />
        <span className="talisbooks-viewer-hardcover__grain" aria-hidden="true" />
        <span className="talisbooks-viewer-hardcover__sheen" aria-hidden="true" />
        <span className="talisbooks-viewer-hardcover__copy">
          <span className="talisbooks-viewer-hardcover__title">{title}</span>
          {subtitle ? (
            <span className="talisbooks-viewer-hardcover__subtitle">{subtitle}</span>
          ) : null}
        </span>
      </span>
    </button>
  );
}

type GestureSide = "left" | "right";

function applySpreadNaturalSize(
  width: number,
  height: number,
  setAspect: (ratio: number) => void,
  setMeasured: (ready: boolean) => void,
) {
  if (width > 0 && height > 0) {
    setAspect(clampSpreadAspectRatio(width / height));
    setMeasured(true);
  }
}

/**
 * Measure a landscape spread so the open book can match its aspect.
 * Starts at the reserved 16:9 box so the stage never flashes a taller
 * default and then shrinks when the interior bitmap decodes.
 */
function useContinuousSpreadAspectRatio(imageUrl: string | null): {
  aspect: number;
  measured: boolean;
} {
  const [aspect, setAspect] = useState(RESERVED_BOOK_SPREAD_ASPECT);
  const [measured, setMeasured] = useState(!imageUrl);

  useEffect(() => {
    if (!imageUrl) {
      setAspect(RESERVED_BOOK_SPREAD_ASPECT);
      setMeasured(true);
      return;
    }

    let cancelled = false;
    const finish = (width: number, height: number) => {
      if (cancelled) return;
      applySpreadNaturalSize(width, height, setAspect, setMeasured);
    };
    const markReady = () => {
      if (!cancelled) setMeasured(true);
    };

    const warmed = peekWarmedViewerImage(imageUrl);
    if (warmed && warmed.complete && warmed.naturalWidth > 0) {
      finish(warmed.naturalWidth, warmed.naturalHeight);
      return;
    }

    const image = warmed ?? new window.Image();
    image.decoding = "async";
    const onLoad = () => finish(image.naturalWidth, image.naturalHeight);
    image.addEventListener("load", onLoad);
    image.addEventListener("error", markReady);
    if (!warmed) {
      image.src = imageUrl;
    }
    if (image.complete && image.naturalWidth > 0) {
      finish(image.naturalWidth, image.naturalHeight);
    }

    return () => {
      cancelled = true;
      image.removeEventListener("load", onLoad);
      image.removeEventListener("error", markReady);
    };
  }, [imageUrl]);

  return { aspect, measured };
}

function OpenBookSpread({
  book,
  navIndex,
  navCount,
  direction,
  magazine = false,
  onRequestNext,
  onRequestPrevious,
  onFlippingChange,
}: {
  book: TalisBooksViewerBook;
  navIndex: number;
  navCount: number;
  direction: 1 | -1;
  magazine?: boolean;
  onRequestNext: () => void;
  onRequestPrevious: () => void;
  onFlippingChange?: (flipping: boolean) => void;
}) {
  const tv = useT().viewer;
  const [displayedIndex, setDisplayedIndex] = useState(navIndex);
  const [flip, setFlip] = useState<ActiveFlip | null>(null);
  const [grabbing, setGrabbing] = useState(false);
  const [wrapPhase, setWrapPhase] = useState<WrapPhase>("idle");
  const prefersReducedMotion = useReducedMotion();

  const flipProgress = useMotionValue(0);
  const targetNavRef = useRef(navIndex);
  const busyRef = useRef(false);
  const flipRef = useRef<ActiveFlip | null>(flip);
  flipRef.current = flip;
  const directionRef = useRef(direction);
  directionRef.current = direction;
  const onRequestNextRef = useRef(onRequestNext);
  const onRequestPreviousRef = useRef(onRequestPrevious);
  onRequestNextRef.current = onRequestNext;
  onRequestPreviousRef.current = onRequestPrevious;
  const gestureRef = useRef<{
    side: GestureSide;
    direction: 1 | -1;
    startX: number;
    pointerId: number;
    dragging: boolean;
    longPressTimer: number | null;
  } | null>(null);
  const spreadWidthRef = useRef(420);
  const spreadNodeRef = useRef<HTMLDivElement | null>(null);

  targetNavRef.current = navIndex;

  const notifyFlipping = (active: boolean) => {
    busyRef.current = active;
    onFlippingChange?.(active);
  };

  const clearGestureTimers = () => {
    const gesture = gestureRef.current;
    if (gesture?.longPressTimer != null) {
      window.clearTimeout(gesture.longPressTimer);
      gesture.longPressTimer = null;
    }
  };

  const finishActiveFlip = (active: ActiveFlip) => {
    setDisplayedIndex(active.to);
    flipRef.current = null;
    setFlip(null);
    notifyFlipping(false);
    if (active.mode === "local") {
      if (active.direction > 0) {
        onRequestNextRef.current();
      } else {
        onRequestPreviousRef.current();
      }
    }
  };

  const beginAnimatedFlip = (nextFlip: ActiveFlip) => {
    flipRef.current = nextFlip;
    setFlip(nextFlip);
    notifyFlipping(true);
  };

  const turnBy = (flipDirection: 1 | -1) => {
    if (busyRef.current || wrapPhase !== "idle") {
      return;
    }

    const to = adjacentNavIndex(displayedIndex, navCount, flipDirection);
    if (to == null) {
      if (flipDirection > 0) {
        onRequestNextRef.current();
      } else {
        onRequestPreviousRef.current();
      }
      return;
    }

    if (prefersReducedMotion) {
      setDisplayedIndex(to);
      if (flipDirection > 0) {
        onRequestNextRef.current();
      } else {
        onRequestPreviousRef.current();
      }
      return;
    }

    beginAnimatedFlip({
      from: displayedIndex,
      to,
      direction: flipDirection,
      mode: "local",
    });
  };

  useEffect(() => {
    if (navIndex === displayedIndex) {
      return;
    }

    if (gestureRef.current?.dragging) {
      return;
    }

    if (flipRef.current && flipRef.current.to === navIndex) {
      return;
    }

    // Last → first wrap: fade the back cover out in place, hold while x
    // snaps to the front-cover pose, then fade the front in. Never tween x
    // from +25% (back) to -25% (front) — that 50% slide is the sloggy close.
    if (magazine && displayedIndex === navCount - 1 && navIndex === 0) {
      if (prefersReducedMotion) {
        setDisplayedIndex(0);
        setWrapPhase("idle");
        notifyFlipping(false);
        return;
      }
      setWrapPhase("out");
      notifyFlipping(true);
      playViewerFlipSound();
      const showFront = window.setTimeout(() => {
        setDisplayedIndex(0);
        setWrapPhase("swap");
      }, TALISBOOKS_VIEWER_WRAP_OUT_MS);
      const fadeIn = window.setTimeout(() => {
        setWrapPhase("in");
      }, TALISBOOKS_VIEWER_WRAP_OUT_MS + TALISBOOKS_VIEWER_WRAP_SWAP_MS);
      const settle = window.setTimeout(() => {
        setWrapPhase("idle");
        notifyFlipping(false);
      }, TALISBOOKS_VIEWER_WRAP_OUT_MS + TALISBOOKS_VIEWER_WRAP_SWAP_MS + TALISBOOKS_VIEWER_WRAP_IN_MS);
      return () => {
        window.clearTimeout(showFront);
        window.clearTimeout(fadeIn);
        window.clearTimeout(settle);
      };
    }

    if (prefersReducedMotion) {
      setDisplayedIndex(navIndex);
      flipRef.current = null;
      setFlip(null);
      notifyFlipping(false);
      return;
    }

    beginAnimatedFlip({
      from: displayedIndex,
      to: navIndex,
      direction: directionRef.current,
      mode: "program",
    });
    // Parent/autoplay turns only. Button/click use turnBy so direction-only
    // updates cannot cancel an in-flight curl.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navIndex]);

  // Start the curl after FlipLeaf has committed so the 180° leaf is on screen.
  useEffect(() => {
    if (!flip || flip.mode === "gesture") {
      return;
    }

    flipProgress.set(0);
    playViewerFlipSound();
    const controls = animate(flipProgress, 1, {
      duration: TALISBOOKS_VIEWER_TURN_DURATION_MS / 1000,
      ease: FLIP_EASE,
    });
    const timer = window.setTimeout(() => {
      finishActiveFlip(flip);
    }, TALISBOOKS_VIEWER_TURN_DURATION_MS);

    return () => {
      controls.stop();
      window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flip]);

  const beginGestureFlip = (side: GestureSide, flipDirection: 1 | -1) => {
    if (busyRef.current) {
      return;
    }

    const to =
      flipDirection > 0
        ? Math.min(displayedIndex + 1, navCount - 1)
        : Math.max(displayedIndex - 1, 0);

    const nextFlip: ActiveFlip = {
      from: displayedIndex,
      to,
      direction: flipDirection,
      mode: "gesture",
    };
    flipRef.current = nextFlip;
    setFlip(nextFlip);

    flipProgress.set(0);
    notifyFlipping(true);
    setGrabbing(true);
  };

  const cancelGestureFlip = () => {
    clearGestureTimers();
    gestureRef.current = null;
    setGrabbing(false);

    if (!flip || flip.mode !== "gesture") {
      return;
    }

    const controls = animate(flipProgress, 0, {
      duration: 0.28,
      ease: FLIP_EASE,
    });
    window.setTimeout(() => {
      controls.stop();
      setFlip(null);
      notifyFlipping(false);
    }, 300);
  };

  const commitGestureFlip = () => {
    clearGestureTimers();
    const activeFlip = flip;
    gestureRef.current = null;
    setGrabbing(false);

    if (!activeFlip || activeFlip.mode !== "gesture") {
      return;
    }

    if (activeFlip.to === activeFlip.from) {
      // Already at first/last spread — close the hard cover.
      setFlip(null);
      flipProgress.set(0);
      notifyFlipping(false);
      if (activeFlip.direction > 0) {
        onRequestNext();
      } else {
        onRequestPrevious();
      }
      return;
    }

    playViewerFlipSound();
    const remaining = Math.max(0.18, 1 - flipProgress.get());
    animate(flipProgress, 1, {
      duration: remaining * (TALISBOOKS_VIEWER_TURN_DURATION_MS / 1000),
      ease: FLIP_EASE,
    });

    window.setTimeout(() => {
      // Sync local index first so the parent update does not re-trigger a program flip.
      setDisplayedIndex(activeFlip.to);
      setFlip(null);
      notifyFlipping(false);
      if (activeFlip.direction > 0) {
        onRequestNext();
      } else {
        onRequestPrevious();
      }
    }, remaining * TALISBOOKS_VIEWER_TURN_DURATION_MS + 20);
  };

  const updateGestureProgress = (clientX: number) => {
    const gesture = gestureRef.current;
    if (!gesture?.dragging || !flip) {
      return;
    }

    const width = Math.max(spreadWidthRef.current * 0.45, 160);
    const delta = clientX - gesture.startX;
    // Forward (right page): drag left → positive progress.
    // Backward (left page): drag right → positive progress.
    const raw =
      gesture.direction > 0 ? Math.max(0, -delta) / width : Math.max(0, delta) / width;
    flipProgress.set(Math.min(1, raw));
  };

  const onHitPointerDown = (side: GestureSide) => (event: ReactPointerEvent) => {
    if (event.button !== 0 || busyRef.current) {
      return;
    }

    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);

    const bounds = spreadNodeRef.current?.getBoundingClientRect();
    if (bounds) {
      spreadWidthRef.current = bounds.width;
    }

    const flipDirection: 1 | -1 = side === "right" ? 1 : -1;
    gestureRef.current = {
      side,
      direction: flipDirection,
      startX: event.clientX,
      pointerId: event.pointerId,
      dragging: false,
      longPressTimer: window.setTimeout(() => {
        const current = gestureRef.current;
        if (!current || current.pointerId !== event.pointerId) {
          return;
        }
        current.dragging = true;
        beginGestureFlip(side, flipDirection);
      }, TALISBOOKS_VIEWER_LONG_PRESS_MS),
    };
  };

  const onHitPointerMove = (event: ReactPointerEvent) => {
    const gesture = gestureRef.current;
    if (!gesture || gesture.pointerId !== event.pointerId) {
      return;
    }

    const distance = Math.abs(event.clientX - gesture.startX);
    if (!gesture.dragging && distance >= TALISBOOKS_VIEWER_DRAG_THRESHOLD_PX) {
      clearGestureTimers();
      gesture.dragging = true;
      beginGestureFlip(gesture.side, gesture.direction);
    }

    if (gesture.dragging) {
      updateGestureProgress(event.clientX);
    }
  };

  const onHitPointerUp = (event: ReactPointerEvent) => {
    const gesture = gestureRef.current;
    if (!gesture || gesture.pointerId !== event.pointerId) {
      return;
    }

    if (!gesture.dragging) {
      // Short click / tap: same animated curl path as the nav buttons.
      const clickedSide = gesture.side;
      clearGestureTimers();
      gestureRef.current = null;
      turnBy(clickedSide === "right" ? 1 : -1);
      return;
    }

    const progress = flipProgress.get();
    if (progress >= TALISBOOKS_VIEWER_FLIP_COMMIT_PROGRESS) {
      commitGestureFlip();
    } else {
      cancelGestureFlip();
    }
  };

  const onHitPointerCancel = () => {
    if (gestureRef.current?.dragging) {
      cancelGestureFlip();
    } else {
      clearGestureTimers();
      gestureRef.current = null;
    }
  };

  const current = getViewerSpread(book.pages, displayedIndex, {
    coverSpreadOpening: Boolean(book.coverSpreadOpening),
    backCoverImageUrl: book.backCoverImageUrl,
    backCoverTitle: book.title,
  });
  const incoming = flip
    ? getViewerSpread(book.pages, flip.to, {
        coverSpreadOpening: Boolean(book.coverSpreadOpening),
        backCoverImageUrl: book.backCoverImageUrl,
        backCoverTitle: book.title,
      })
    : null;
  const flipping = Boolean(flip && incoming);
  const forward = (flip?.direction ?? direction) > 0;
  const faces = resolveFlippingSpreadFaces({
    current,
    incoming,
    flipping,
    forward,
  });
  const leftPage = faces.leftPage;
  const rightPage = faces.rightPage;
  const flipFront = faces.flipFront;
  const flipBack = faces.flipBack;
  const labelSpread: TalisBooksViewerSpread =
    flipping && incoming && flip && flip.to !== flip.from ? incoming : current;

  // Keep cover/back layout classes on the current spread until the flip
  // finishes so the open-book box does not resize mid-turn.
  const soloRight = !current.left && Boolean(current.right);
  const soloLeft = Boolean(current.left) && !current.right;
  const incomingSoloRight = Boolean(incoming && !incoming.left && incoming.right);
  const incomingSoloLeft = Boolean(incoming && incoming.left && !incoming.right);
  const closingToFront = Boolean(magazine && flipping && !forward && incomingSoloRight);
  const closingToBack = Boolean(magazine && flipping && forward && incomingSoloLeft);
  const openingFromFront = Boolean(magazine && faces.openPose === "front");
  const openingFromBack = Boolean(magazine && faces.openPose === "back");
  const wrappingToCover = wrapPhase !== "idle";
  const soloShift = magazineSoloShiftPercent({
    soloRight: Boolean(magazine && soloRight),
    soloLeft: Boolean(magazine && soloLeft),
    flipping,
    incomingSoloRight: Boolean(magazine && incomingSoloRight),
    incomingSoloLeft: Boolean(magazine && incomingSoloLeft),
    direction: flip?.direction ?? direction,
    wrappingToCover,
  });
  const expandFromFrontX = useTransform(
    flipProgress,
    [0, 0.52, 1],
    ["-25%", "-25%", "0%"],
  );
  const expandFromBackX = useTransform(
    flipProgress,
    [0, 0.52, 1],
    ["25%", "25%", "0%"],
  );
  const [coverOpenFirstHalf, setCoverOpenFirstHalf] = useState(false);
  useEffect(() => {
    if (!openingFromFront) {
      setCoverOpenFirstHalf(false);
      return;
    }
    setCoverOpenFirstHalf(flipProgress.get() < 0.52);
    const unsubscribe = flipProgress.on("change", (value) => {
      setCoverOpenFirstHalf(value < 0.52);
    });
    return unsubscribe;
  }, [openingFromFront, flipProgress]);
  const hideCoverLeafBack = Boolean(
    openingFromFront && (coverOpenFirstHalf || flipProgress.get() < 0.52),
  );
  const bookSpreadUrl = useMemo(
    () => bookFrameSpreadImageUrl(book.pages, book.fixedPageFrame),
    [book.fixedPageFrame, book.pages],
  );
  const { aspect: spreadAspect, measured: geometryReady } =
    useContinuousSpreadAspectRatio(bookSpreadUrl);

  return (
    <>
      <div className="talisbooks-viewer-stage__open-book">
      <motion.div
        className={[
          "talisbooks-viewer-book",
          magazine ? "talisbooks-viewer-book--magazine" : "",
          magazine && soloRight ? "talisbooks-viewer-book--solo-right" : "",
          magazine && soloLeft ? "talisbooks-viewer-book--solo-left" : "",
          flipping ? "talisbooks-viewer-book--flipping" : "",
          grabbing ? "talisbooks-viewer-book--grabbing" : "",
        ]
          .filter(Boolean)
          .join(" ")}
        data-spread-fit="image"
        data-geometry={geometryReady ? "ready" : "pending"}
        data-close-pose={
          closingToFront ? "front" : closingToBack ? "back" : undefined
        }
        data-open-pose={magazine ? faces.openPose ?? undefined : undefined}
        data-wrap-phase={wrapPhase === "idle" ? undefined : wrapPhase}
        style={
          {
            ["--book-spread-aspect"]: String(displayBookSpreadAspect(spreadAspect)),
            ...(openingFromFront
              ? { x: expandFromFrontX }
              : openingFromBack
                ? { x: expandFromBackX }
                : {}),
          } as CSSProperties
        }
        aria-label={magazine ? tv.openMagazine : tv.openBook}
        initial={
          magazine
            ? { opacity: 0, rotateY: 0, scale: 1, x: `${soloShift}%` }
            : { opacity: 0.7, rotateY: -8, scale: 0.96, x: 0 }
        }
        animate={{
          opacity:
            !geometryReady || wrapPhase === "out" || wrapPhase === "swap" ? 0 : 1,
          rotateY: 0,
          scale: 1,
          ...(openingFromFront || openingFromBack ? {} : { x: `${soloShift}%` }),
        }}
        transition={{
          x: {
            duration:
              wrappingToCover || openingFromFront || openingFromBack
                ? 0
                : flipping
                  ? TALISBOOKS_VIEWER_TURN_DURATION_MS / 1000
                  : 0,
            ease: FLIP_EASE,
          },
          opacity: {
            duration: wrapOpacityDuration(wrapPhase),
            ease: FLIP_EASE,
          },
          scale: {
            duration: wrapOpacityDuration(wrapPhase),
            ease: FLIP_EASE,
          },
          rotateY: { duration: 0.55, ease: OPEN_EASE },
        }}
      >
        <div className="talisbooks-viewer-book__shadow" aria-hidden="true" />

        <div className="talisbooks-viewer-book__volume">
          {magazine ? null : (
            <>
              <div className="talisbooks-viewer-book__edge talisbooks-viewer-book__edge--left" />
              <div className="talisbooks-viewer-book__edge talisbooks-viewer-book__edge--right" />
            </>
          )}
          <div className="talisbooks-viewer-book__spread" ref={spreadNodeRef}>
            <div
              role="presentation"
              className="talisbooks-viewer-book__hit talisbooks-viewer-book__hit--left"
              aria-hidden="true"
              onPointerDown={onHitPointerDown("left")}
              onPointerMove={onHitPointerMove}
              onPointerUp={onHitPointerUp}
              onPointerCancel={onHitPointerCancel}
            />
            <div
              role="presentation"
              className="talisbooks-viewer-book__hit talisbooks-viewer-book__hit--right"
              aria-hidden="true"
              onPointerDown={onHitPointerDown("right")}
              onPointerMove={onHitPointerMove}
              onPointerUp={onHitPointerUp}
              onPointerCancel={onHitPointerCancel}
            />

            <div className="talisbooks-viewer-book__page talisbooks-viewer-book__page--left">
              <BookPageFace page={leftPage} side="left" magazine={magazine} />
            </div>

            <div className="talisbooks-viewer-book__gutter" aria-hidden="true" />

            <div className="talisbooks-viewer-book__page talisbooks-viewer-book__page--right">
              <BookPageFace
                // Cover open: keep the cover as the stationary right face until
                // past 90°. The incoming interior is a 200% fold-continuous
                // bleed; sitting it under the cover lets the left half of that
                // landscape paint beside the still-face-on cover.
                page={
                  hideCoverLeafBack && current.right ? current.right : rightPage
                }
                side="right"
                magazine={magazine}
              />
            </div>

            {flipping ? (
              <FlipLeaf
                key={`${flip!.from}-${flip!.to}-${flip!.direction}-${flip!.mode}`}
                direction={flip!.direction}
                front={flipFront}
                back={flipBack}
                progress={flipProgress}
                magazine={magazine}
                hideBackUntilMid={hideCoverLeafBack}
              />
            ) : null}
            {hideCoverLeafBack ? (
              <span className="talisbooks-viewer-book__open-occluder" aria-hidden="true" />
            ) : null}
          </div>
        </div>
      </motion.div>
      <ViewerTurnButtons
        disablePrev={magazine && displayedIndex <= 0}
        disableNext={false}
        busy={Boolean(flip) || wrapPhase !== "idle"}
        onPrevious={() => turnBy(-1)}
        onNext={() => turnBy(1)}
      />
      </div>

      <p className="talisbooks-viewer-stage__hint" aria-live="polite">
        {tv.hintSpread} · {describeViewerSpread(labelSpread, tv.describe)} ·{" "}
        {tv.spreadOf
          .replace("{n}", String(Math.min(displayedIndex, navCount - 1) + 1))
          .replace("{total}", String(navCount))}
      </p>
    </>
  );
}

function OpenBookSingle({
  book,
  navIndex,
  navCount,
  direction,
  magazine = false,
  onRequestNext,
  onRequestPrevious,
  onFlippingChange,
}: {
  book: TalisBooksViewerBook;
  navIndex: number;
  navCount: number;
  direction: 1 | -1;
  magazine?: boolean;
  onRequestNext: () => void;
  onRequestPrevious: () => void;
  onFlippingChange?: (flipping: boolean) => void;
}) {
  const tv = useT().viewer;
  const [displayedIndex, setDisplayedIndex] = useState(navIndex);
  const [flip, setFlip] = useState<ActiveFlip | null>(null);
  const [grabbing, setGrabbing] = useState(false);
  const [wrapPhase, setWrapPhase] = useState<WrapPhase>("idle");
  const prefersReducedMotion = useReducedMotion();

  const flipProgress = useMotionValue(0);
  const targetNavRef = useRef(navIndex);
  const busyRef = useRef(false);
  const flipRef = useRef<ActiveFlip | null>(flip);
  flipRef.current = flip;
  const directionRef = useRef(direction);
  directionRef.current = direction;
  const onRequestNextRef = useRef(onRequestNext);
  const onRequestPreviousRef = useRef(onRequestPrevious);
  onRequestNextRef.current = onRequestNext;
  onRequestPreviousRef.current = onRequestPrevious;
  const pageWidthRef = useRef(320);
  const pageNodeRef = useRef<HTMLDivElement | null>(null);
  const gestureRef = useRef<{
    startX: number;
    startY: number;
    pointerId: number;
    dragging: boolean;
    direction: 1 | -1 | null;
    lastX: number;
    lastT: number;
    velocityX: number;
  } | null>(null);

  targetNavRef.current = navIndex;

  const notifyFlipping = (active: boolean) => {
    busyRef.current = active;
    onFlippingChange?.(active);
  };

  const finishActiveFlip = (active: ActiveFlip) => {
    setDisplayedIndex(active.to);
    flipRef.current = null;
    setFlip(null);
    notifyFlipping(false);
    if (active.mode === "local") {
      if (active.direction > 0) {
        onRequestNextRef.current();
      } else {
        onRequestPreviousRef.current();
      }
    }
  };

  const beginAnimatedFlip = (nextFlip: ActiveFlip) => {
    flipRef.current = nextFlip;
    setFlip(nextFlip);
    notifyFlipping(true);
  };

  const turnBy = (flipDirection: 1 | -1) => {
    if (busyRef.current || wrapPhase !== "idle") {
      return;
    }

    const to = adjacentNavIndex(displayedIndex, navCount, flipDirection);
    if (to == null) {
      if (flipDirection > 0) {
        onRequestNextRef.current();
      } else {
        onRequestPreviousRef.current();
      }
      return;
    }

    if (prefersReducedMotion) {
      setDisplayedIndex(to);
      if (flipDirection > 0) {
        onRequestNextRef.current();
      } else {
        onRequestPreviousRef.current();
      }
      return;
    }

    beginAnimatedFlip({
      from: displayedIndex,
      to,
      direction: flipDirection,
      mode: "local",
    });
  };

  useEffect(() => {
    if (navIndex === displayedIndex) {
      return;
    }
    if (gestureRef.current?.dragging) {
      return;
    }
    if (flipRef.current && flipRef.current.to === navIndex) {
      return;
    }

    // Last → first wrap: fade out in place, hold, then fade the front cover in.
    if (magazine && displayedIndex === navCount - 1 && navIndex === 0) {
      if (prefersReducedMotion) {
        setDisplayedIndex(0);
        flipRef.current = null;
        setFlip(null);
        setWrapPhase("idle");
        notifyFlipping(false);
        return;
      }
      setWrapPhase("out");
      notifyFlipping(true);
      playViewerFlipSound();
      const showFront = window.setTimeout(() => {
        setDisplayedIndex(0);
        setWrapPhase("swap");
      }, TALISBOOKS_VIEWER_WRAP_OUT_MS);
      const fadeIn = window.setTimeout(() => {
        setWrapPhase("in");
      }, TALISBOOKS_VIEWER_WRAP_OUT_MS + TALISBOOKS_VIEWER_WRAP_SWAP_MS);
      const settle = window.setTimeout(() => {
        setWrapPhase("idle");
        notifyFlipping(false);
      }, TALISBOOKS_VIEWER_WRAP_OUT_MS + TALISBOOKS_VIEWER_WRAP_SWAP_MS + TALISBOOKS_VIEWER_WRAP_IN_MS);
      return () => {
        window.clearTimeout(showFront);
        window.clearTimeout(fadeIn);
        window.clearTimeout(settle);
      };
    }

    if (prefersReducedMotion) {
      setDisplayedIndex(navIndex);
      flipRef.current = null;
      setFlip(null);
      notifyFlipping(false);
      return;
    }

    beginAnimatedFlip({
      from: displayedIndex,
      to: navIndex,
      direction: directionRef.current,
      mode: "program",
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navIndex]);

  useEffect(() => {
    if (!flip || flip.mode === "gesture") {
      return;
    }

    flipProgress.set(0);
    playViewerFlipSound();
    const controls = animate(flipProgress, 1, {
      duration: TALISBOOKS_VIEWER_SINGLE_TURN_DURATION_MS / 1000,
      ease: FLIP_EASE,
    });

    const timer = window.setTimeout(() => {
      finishActiveFlip(flip);
    }, TALISBOOKS_VIEWER_SINGLE_TURN_DURATION_MS);

    return () => {
      controls.stop();
      window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flip]);

  const beginGestureFlip = (flipDirection: 1 | -1) => {
    if (busyRef.current) {
      return;
    }

    const to =
      flipDirection > 0
        ? Math.min(displayedIndex + 1, navCount - 1)
        : Math.max(displayedIndex - 1, 0);

    const nextFlip = {
      from: displayedIndex,
      to,
      direction: flipDirection,
      mode: "gesture" as const,
    };
    flipRef.current = nextFlip;
    setFlip(nextFlip);
    flipProgress.set(0);
    notifyFlipping(true);
    setGrabbing(true);
  };

  const cancelGestureFlip = () => {
    gestureRef.current = null;
    setGrabbing(false);

    if (!flipRef.current || flipRef.current.mode !== "gesture") {
      return;
    }

    const controls = animate(flipProgress, 0, {
      duration: 0.22,
      ease: FLIP_EASE,
    });
    window.setTimeout(() => {
      controls.stop();
      flipRef.current = null;
      setFlip(null);
      notifyFlipping(false);
    }, 240);
  };

  const commitGestureFlip = () => {
    const activeFlip = flipRef.current;
    gestureRef.current = null;
    setGrabbing(false);

    if (!activeFlip || activeFlip.mode !== "gesture") {
      return;
    }

    if (activeFlip.to === activeFlip.from) {
      // Already at first/last page — close the hard cover.
      flipRef.current = null;
      setFlip(null);
      flipProgress.set(0);
      notifyFlipping(false);
      if (activeFlip.direction > 0) {
        onRequestNext();
      } else {
        onRequestPrevious();
      }
      return;
    }

    playViewerFlipSound();
    const remaining = Math.max(0.12, 1 - flipProgress.get());
    animate(flipProgress, 1, {
      duration: remaining * (TALISBOOKS_VIEWER_SINGLE_TURN_DURATION_MS / 1000),
      ease: FLIP_EASE,
    });

    window.setTimeout(() => {
      setDisplayedIndex(activeFlip.to);
      flipRef.current = null;
      setFlip(null);
      notifyFlipping(false);
      if (activeFlip.direction > 0) {
        onRequestNext();
      } else {
        onRequestPrevious();
      }
    }, remaining * TALISBOOKS_VIEWER_SINGLE_TURN_DURATION_MS + 16);
  };

  const updateGestureProgress = (clientX: number) => {
    const gesture = gestureRef.current;
    if (!gesture?.dragging || gesture.direction == null) {
      return;
    }

    const width = Math.max(pageWidthRef.current * 0.92, 180);
    const delta = clientX - gesture.startX;
    const raw =
      gesture.direction > 0 ? Math.max(0, -delta) / width : Math.max(0, delta) / width;
    // Soft rubber-band past full swipe.
    const eased = raw <= 1 ? raw : 1 + (raw - 1) * 0.12;
    flipProgress.set(Math.min(1.08, eased));
  };

  const onHitPointerDown = (event: ReactPointerEvent) => {
    if (event.button !== 0 || busyRef.current) {
      return;
    }

    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);

    const bounds = pageNodeRef.current?.getBoundingClientRect();
    if (bounds) {
      pageWidthRef.current = bounds.width;
    }

    const now = performance.now();
    gestureRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      pointerId: event.pointerId,
      dragging: false,
      direction: null,
      lastX: event.clientX,
      lastT: now,
      velocityX: 0,
    };
  };

  const onHitPointerMove = (event: ReactPointerEvent) => {
    const gesture = gestureRef.current;
    if (!gesture || gesture.pointerId !== event.pointerId) {
      return;
    }

    const now = performance.now();
    const dt = Math.max(1, now - gesture.lastT);
    gesture.velocityX = (event.clientX - gesture.lastX) / dt;
    gesture.lastX = event.clientX;
    gesture.lastT = now;

    const dx = event.clientX - gesture.startX;
    const dy = event.clientY - gesture.startY;
    const distance = Math.hypot(dx, dy);

    if (!gesture.dragging && distance >= TALISBOOKS_VIEWER_SINGLE_DRAG_THRESHOLD_PX) {
      // Prefer horizontal intent; ignore mostly-vertical scrapes.
      if (Math.abs(dx) < Math.abs(dy) * 0.65) {
        return;
      }
      const flipDirection: 1 | -1 = dx < 0 ? 1 : -1;
      gesture.dragging = true;
      gesture.direction = flipDirection;
      beginGestureFlip(flipDirection);
    }

    if (gesture.dragging) {
      updateGestureProgress(event.clientX);
    }
  };

  const onHitPointerUp = (event: ReactPointerEvent) => {
    const gesture = gestureRef.current;
    if (!gesture || gesture.pointerId !== event.pointerId) {
      return;
    }

    if (!gesture.dragging) {
      gestureRef.current = null;
      return;
    }

    const progress = Math.min(1, flipProgress.get());
    const velocity = gesture.velocityX;
    const towardCommit =
      gesture.direction != null &&
      ((gesture.direction > 0 && velocity < 0) ||
        (gesture.direction < 0 && velocity > 0));
    const flickCommit =
      towardCommit &&
      Math.abs(velocity) >= TALISBOOKS_VIEWER_SINGLE_FLIP_COMMIT_VELOCITY &&
      progress >= 0.08;

    if (progress >= TALISBOOKS_VIEWER_SINGLE_FLIP_COMMIT_PROGRESS || flickCommit) {
      commitGestureFlip();
    } else {
      cancelGestureFlip();
    }
  };

  const onHitPointerCancel = () => {
    if (gestureRef.current?.dragging) {
      cancelGestureFlip();
    } else {
      gestureRef.current = null;
    }
  };

  const currentPage = book.pages[displayedIndex] ?? null;
  const incomingPage = flip ? (book.pages[flip.to] ?? null) : null;
  const flipping = Boolean(flip);
  const forward = (flip?.direction ?? direction) > 0;
  const basePage = flipping ? incomingPage : currentPage;
  const leafPage = flipping ? currentPage : null;
  const labelPage =
    flipping && incomingPage && flip && flip.to !== flip.from
      ? incomingPage
      : currentPage;

  const bookSpreadUrl = useMemo(
    () => bookFrameSpreadImageUrl(book.pages, book.fixedPageFrame),
    [book.fixedPageFrame, book.pages],
  );
  const { aspect: spreadAspect, measured: geometryReady } =
    useContinuousSpreadAspectRatio(bookSpreadUrl);

  return (
    <>
      <div className="talisbooks-viewer-stage__open-book">
      <motion.div
        className={[
          "talisbooks-viewer-book",
          "talisbooks-viewer-book--single",
          magazine ? "talisbooks-viewer-book--magazine" : "",
          flipping ? "talisbooks-viewer-book--flipping" : "",
          grabbing ? "talisbooks-viewer-book--grabbing" : "",
        ]
          .filter(Boolean)
          .join(" ")}
        data-spread-fit="image"
        data-geometry={geometryReady ? "ready" : "pending"}
        data-wrap-phase={wrapPhase === "idle" ? undefined : wrapPhase}
        style={
          {
            ["--book-spread-aspect"]: String(displayBookSpreadAspect(spreadAspect)),
          } as CSSProperties
        }
        aria-label={magazine ? tv.openMagazineSingle : tv.openBookSingle}
        initial={magazine ? { opacity: 0, rotateY: 0, scale: 1 } : { opacity: 0.7, rotateY: -6, scale: 0.96 }}
        animate={{
          opacity:
            !geometryReady || wrapPhase === "out" || wrapPhase === "swap" ? 0 : 1,
          rotateY: 0,
          scale: 1,
        }}
        transition={{
          opacity: {
            duration: wrapOpacityDuration(wrapPhase),
            ease: FLIP_EASE,
          },
          scale: {
            duration: wrapOpacityDuration(wrapPhase),
            ease: FLIP_EASE,
          },
          rotateY: { duration: 0.5, ease: OPEN_EASE },
        }}
      >
        <div className="talisbooks-viewer-book__shadow" aria-hidden="true" />

        <div className="talisbooks-viewer-book__volume">
          {magazine ? null : (
            <>
              <div className="talisbooks-viewer-book__edge talisbooks-viewer-book__edge--left" />
              <div className="talisbooks-viewer-book__edge talisbooks-viewer-book__edge--right" />
            </>
          )}
          <div className="talisbooks-viewer-book__single" ref={pageNodeRef}>
            <div
              role="presentation"
              className="talisbooks-viewer-book__hit talisbooks-viewer-book__hit--single"
              aria-hidden="true"
              onPointerDown={onHitPointerDown}
              onPointerMove={onHitPointerMove}
              onPointerUp={onHitPointerUp}
              onPointerCancel={onHitPointerCancel}
            />

            <div className="talisbooks-viewer-book__page talisbooks-viewer-book__page--single">
              <BookPageFace
                page={basePage}
                side={forward ? "left" : "right"}
                magazine={magazine}
              />
            </div>

            {flipping ? (
              <SingleFlipLeaf
                key={`${flip!.from}-${flip!.to}-${flip!.direction}-${flip!.mode}`}
                direction={flip!.direction}
                page={leafPage}
                progress={flipProgress}
                magazine={magazine}
              />
            ) : null}
          </div>
        </div>
      </motion.div>
      <ViewerTurnButtons
        disablePrev={magazine && displayedIndex <= 0}
        disableNext={false}
        busy={Boolean(flip) || wrapPhase !== "idle"}
        onPrevious={() => turnBy(-1)}
        onNext={() => turnBy(1)}
      />
      </div>

      <p className="talisbooks-viewer-stage__hint" aria-live="polite">
        {tv.hintSingle} · {describeViewerPage(labelPage, tv.describe)} ·{" "}
        {tv.pageOf
          .replace("{n}", String(Math.min(displayedIndex, navCount - 1) + 1))
          .replace("{total}", String(navCount))}
      </p>
    </>
  );
}

export default function TalisBooksViewerStage({
  book,
  binding,
  viewMode,
  navIndex,
  navCount,
  direction,
  magazine = false,
  onHoverChange,
  onFlippingChange,
  onRequestNext,
  onRequestPrevious,
  onOpenBook,
}: TalisBooksViewerStageProps) {
  const tv = useT().viewer;
  const frontUrl = resolveFrontCoverUrl(book);
  const backUrl = resolveBackCoverUrl(book);

  return (
    <div
      className={[
        "talisbooks-viewer-stage",
        binding === "open"
          ? "talisbooks-viewer-stage--open"
          : "talisbooks-viewer-stage--closed",
        viewMode === "single" ? "talisbooks-viewer-stage--single" : "",
        magazine ? "talisbooks-viewer-stage--magazine" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      onPointerEnter={() => onHoverChange?.(true)}
      onPointerLeave={() => onHoverChange?.(false)}
      onFocusCapture={() => onHoverChange?.(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          onHoverChange?.(false);
        }
      }}
    >
      <div className="talisbooks-viewer-stage__desk">
        <div className="talisbooks-viewer-stage__perspective">
          <AnimatePresence mode="wait">
            {!magazine && binding === "closed-front" ? (
              <motion.div
                key="closed-front"
                className="talisbooks-viewer-stage__closed"
                initial={{ opacity: 0, rotateY: 12, scale: 0.94 }}
                animate={{ opacity: 1, rotateY: 0, scale: 1 }}
                exit={{ opacity: 0, rotateY: -28, scale: 0.92 }}
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              >
                <ClosedHardCover
                  side="front"
                  title={book.title}
                  subtitle={book.subtitle}
                  imageUrl={frontUrl}
                  onOpen={onOpenBook}
                />
                <p className="talisbooks-viewer-stage__hint">
                  {tv.closedOpen}
                </p>
              </motion.div>
            ) : null}

            {!magazine && binding === "closed-back" ? (
              <motion.div
                key="closed-back"
                className="talisbooks-viewer-stage__closed"
                initial={{ opacity: 0, rotateY: -12, scale: 0.94 }}
                animate={{ opacity: 1, rotateY: 0, scale: 1 }}
                exit={{ opacity: 0, rotateY: 28, scale: 0.92 }}
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              >
                <ClosedHardCover
                  side="back"
                  title={book.title}
                  subtitle={book.subtitle}
                  imageUrl={backUrl}
                  onOpen={onOpenBook}
                />
                <p className="talisbooks-viewer-stage__hint">
                  {tv.closedReopen}
                </p>
              </motion.div>
            ) : null}

            {binding === "open" || magazine ? (
              <motion.div
                key={`open-book-${viewMode}`}
                className="talisbooks-viewer-stage__open"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: magazine ? 0.2 : 0.5, ease: OPEN_EASE }}
              >
                {viewMode === "single" ? (
                  <OpenBookSingle
                    book={book}
                    navIndex={navIndex}
                    navCount={navCount}
                    direction={direction}
                    magazine={magazine}
                    onRequestNext={onRequestNext}
                    onRequestPrevious={onRequestPrevious}
                    onFlippingChange={onFlippingChange}
                  />
                ) : (
                  <OpenBookSpread
                    book={book}
                    navIndex={navIndex}
                    navCount={navCount}
                    direction={direction}
                    magazine={magazine}
                    onRequestNext={onRequestNext}
                    onRequestPrevious={onRequestPrevious}
                    onFlippingChange={onFlippingChange}
                  />
                )}
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
