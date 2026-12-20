"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { nextPageIndex, previousPageIndex } from "./auto-page-turn";

export interface UseAutoPageTurnOptions {
  pageCount: number;
  initialIndex?: number;
  /** When false, next stops at the last page and invokes onReachEnd. */
  wrap?: boolean;
  onPageChange?: (pageIndex: number) => void;
  onReachEnd?: () => void;
}

export function useAutoPageTurn({
  pageCount,
  initialIndex = 0,
  wrap = true,
  onPageChange,
  onReachEnd,
}: UseAutoPageTurnOptions) {
  const [pageIndex, setPageIndex] = useState(initialIndex);

  const pageIndexRef = useRef(pageIndex);
  pageIndexRef.current = pageIndex;

  const notifyPageChange = useEffectEvent((index: number) => {
    onPageChange?.(index);
  });

  const notifyReachEnd = useEffectEvent(() => {
    onReachEnd?.();
  });

  const skipInitialNotifyRef = useRef(true);

  useEffect(() => {
    if (skipInitialNotifyRef.current) {
      skipInitialNotifyRef.current = false;
      return;
    }
    notifyPageChange(pageIndex);
  }, [pageIndex]);

  const goTo = (index: number) => {
    if (pageCount <= 0) {
      return;
    }
    const next = ((index % pageCount) + pageCount) % pageCount;
    setPageIndex(next);
  };

  const goNext = () => {
    if (pageCount <= 0) {
      return;
    }
    if (!wrap && pageIndexRef.current >= pageCount - 1) {
      notifyReachEnd();
      return;
    }
    setPageIndex((current) => nextPageIndex(current, pageCount));
  };

  const goPrevious = () => {
    if (pageCount <= 0) {
      return;
    }
    if (!wrap && pageIndexRef.current <= 0) {
      return;
    }
    setPageIndex((current) => previousPageIndex(current, pageCount));
  };

  return {
    pageIndex,
    goTo,
    goNext,
    goPrevious,
  };
}
