"use client";

import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  RectangleVertical,
} from "lucide-react";
import { type TalisBooksViewerViewMode } from "@/lib/talisbooks/viewer";

interface TalisBooksViewerControlsProps {
  pageLabel: string;
  viewMode: TalisBooksViewerViewMode;
  onViewModeChange: (mode: TalisBooksViewerViewMode) => void;
  onPrevious: () => void;
  onNext: () => void;
}

export default function TalisBooksViewerControls({
  pageLabel,
  viewMode,
  onViewModeChange,
  onPrevious,
  onNext,
}: TalisBooksViewerControlsProps) {
  return (
    <div className="talisbooks-viewer-controls">
      <div className="talisbooks-viewer-controls__row">
        <button
          type="button"
          className="talisbooks-viewer-controls__icon-btn"
          onPointerDown={(event) => {
            if (event.button !== 0) return;
            event.preventDefault();
            onPrevious();
          }}
          onClick={(event) => {
            // Keyboard / assistive click only. Pointer already handled above.
            if (event.detail !== 0) {
              event.preventDefault();
              return;
            }
            onPrevious();
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              onPrevious();
            }
          }}
          aria-label="Previous page"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button
          type="button"
          className="talisbooks-viewer-controls__icon-btn"
          onPointerDown={(event) => {
            if (event.button !== 0) return;
            event.preventDefault();
            onNext();
          }}
          onClick={(event) => {
            if (event.detail !== 0) {
              event.preventDefault();
              return;
            }
            onNext();
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              onNext();
            }
          }}
          aria-label="Next page"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      <div
        className="talisbooks-viewer-controls__view"
        role="group"
        aria-label="View mode"
      >
        <button
          type="button"
          className={[
            "talisbooks-viewer-controls__view-btn",
            viewMode === "spread"
              ? "talisbooks-viewer-controls__view-btn--active"
              : "",
          ]
            .filter(Boolean)
            .join(" ")}
          aria-pressed={viewMode === "spread"}
          onClick={() => onViewModeChange("spread")}
        >
          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
          Spread
        </button>
        <button
          type="button"
          className={[
            "talisbooks-viewer-controls__view-btn",
            viewMode === "single"
              ? "talisbooks-viewer-controls__view-btn--active"
              : "",
          ]
            .filter(Boolean)
            .join(" ")}
          aria-pressed={viewMode === "single"}
          onClick={() => onViewModeChange("single")}
        >
          <RectangleVertical className="h-3.5 w-3.5" aria-hidden="true" />
          Single
        </button>
      </div>

      <div className="talisbooks-viewer-controls__meta">
        <p className="talisbooks-viewer-controls__page">{pageLabel}</p>
      </div>
    </div>
  );
}
