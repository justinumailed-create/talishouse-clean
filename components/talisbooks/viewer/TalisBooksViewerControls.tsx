"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

interface TalisBooksViewerControlsProps {
  pageLabel: string;
  onPrevious: () => void;
  onNext: () => void;
}

export default function TalisBooksViewerControls({
  pageLabel,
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

      <div className="talisbooks-viewer-controls__meta">
        <p className="talisbooks-viewer-controls__page">{pageLabel}</p>
      </div>
    </div>
  );
}
