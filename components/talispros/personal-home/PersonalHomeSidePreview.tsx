"use client";

import { useT } from "@/lib/i18n/client";
import {
  personalHomeEditorSidePreview,
  type PersonalHomeSideMedia,
} from "@/lib/talispros/personal-home";

type PersonalHomeSidePreviewProps = {
  kind: "" | PersonalHomeSideMedia["kind"];
  url: string;
};

/**
 * Edit Home Page preview for left-side media that differs from the top button
 * photo. Still images are shown. MP4, YouTube and Vimeo use a green-screen
 * placeholder instead of a live player.
 */
export default function PersonalHomeSidePreview({
  kind,
  url,
}: PersonalHomeSidePreviewProps) {
  const t = useT().personalHome.edit;
  const preview = personalHomeEditorSidePreview(kind, url);
  if (preview.mode === "hidden") return null;

  return (
    <div className="mt-3" data-testid="personal-home-side-preview">
      <div className="text-[12px] font-semibold text-neutral-600">{t.sidePreview}</div>
      {preview.mode === "image" ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={preview.url}
          alt={t.sidePreviewAlt}
          data-testid="personal-home-side-preview-image"
          className="mt-1.5 h-20 w-20 rounded-xl border border-neutral-200 object-cover object-top"
        />
      ) : (
        <div
          data-testid="personal-home-side-preview-video"
          className="relative mt-1.5 flex h-20 w-20 items-center justify-center overflow-hidden rounded-xl border border-neutral-200 bg-[#00b140]"
          role="img"
          aria-label={t.sideVideoBadge}
        >
          <svg aria-hidden viewBox="0 0 24 24" className="h-8 w-8 text-white" fill="currentColor">
            <path d="M8 5.5v13l11-6.5-11-6.5Z" />
          </svg>
          <span className="absolute inset-x-0 bottom-0 bg-black/55 py-0.5 text-center text-[10px] font-semibold tracking-wide text-white">
            {t.sideVideoBadge}
          </span>
        </div>
      )}
    </div>
  );
}
