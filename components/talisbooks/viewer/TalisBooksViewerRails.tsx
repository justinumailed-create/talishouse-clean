"use client";

import { useT } from "@/lib/i18n/client";
import { BookOpen, RectangleVertical, RotateCw } from "lucide-react";
import { type TalisBooksViewerViewMode } from "@/lib/talisbooks/viewer";

export function TalisBooksViewerPlaybackRail({
  viewMode,
  stageLandscape = false,
  onViewModeChange,
  onToggleStageLandscape,
}: {
  viewMode: TalisBooksViewerViewMode;
  /** Mobile: CSS-rotate the stage to landscape without turning the phone. */
  stageLandscape?: boolean;
  onViewModeChange: (mode: TalisBooksViewerViewMode) => void;
  onToggleStageLandscape?: () => void;
}) {
  const tv = useT().viewer;

  return (
    <aside
      className="talisbooks-viewer__rail talisbooks-viewer__rail--right"
      aria-label={tv.viewMode}
    >
      <div className="talisbooks-viewer__view-icons" role="group" aria-label={tv.viewMode}>
        <button
          type="button"
          className={[
            "talisbooks-viewer__rail-btn",
            viewMode === "spread" ? "talisbooks-viewer__rail-btn--active" : "",
          ]
            .filter(Boolean)
            .join(" ")}
          aria-pressed={viewMode === "spread"}
          onClick={() => onViewModeChange("spread")}
          title={tv.spread}
          aria-label={tv.spreadView}
        >
          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          className={[
            "talisbooks-viewer__rail-btn",
            viewMode === "single" ? "talisbooks-viewer__rail-btn--active" : "",
          ]
            .filter(Boolean)
            .join(" ")}
          aria-pressed={viewMode === "single"}
          onClick={() => onViewModeChange("single")}
          title={tv.single}
          aria-label={tv.singlePage}
        >
          <RectangleVertical className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {onToggleStageLandscape ? (
        <button
          type="button"
          className={[
            "talisbooks-viewer__rail-btn",
            "talisbooks-viewer__rail-btn--orient",
            stageLandscape ? "talisbooks-viewer__rail-btn--active" : "",
          ]
            .filter(Boolean)
            .join(" ")}
          aria-pressed={stageLandscape}
          onClick={onToggleStageLandscape}
          title={stageLandscape ? tv.portraitStage : tv.landscapeStage}
          aria-label={
            stageLandscape
              ? tv.toPortraitAria
              : tv.toLandscapeAria
          }
        >
          <RotateCw
            className={[
              "h-3.5 w-3.5",
              stageLandscape ? "talisbooks-viewer__orient-icon--on" : "",
            ]
              .filter(Boolean)
              .join(" ")}
            aria-hidden="true"
          />
        </button>
      ) : null}
    </aside>
  );
}
