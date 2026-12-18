"use client";

import { useId, useRef, useState } from "react";
import { useT } from "@/lib/i18n/client";
import { PIN_CAPTION_MAX_LENGTH } from "@/lib/talispros/mapsite-pin-details";

type MapSitePinMediaFieldsProps = {
  fastCode: string;
  photoUrl: string | null;
  caption: string;
  disabled?: boolean;
  testIdPrefix?: string;
  onPhotoChange: (url: string | null) => void;
  onCaptionChange: (caption: string) => void;
};

/**
 * Standalone PIN photo upload + preview + remove and short caption input.
 * Reuses POST /api/talispros/mapsite/upload-pin-photo (never pulls from eBooks).
 */
export default function MapSitePinMediaFields({
  fastCode,
  photoUrl,
  caption,
  disabled = false,
  testIdPrefix = "pin-media",
  onPhotoChange,
  onCaptionChange,
}: MapSitePinMediaFieldsProps) {
  const t = useT();
  const d = t.mapsite.pinDashboard;
  const fileInputId = useId();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  async function handleFileSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setUploadError(null);
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("fastCode", fastCode);
      formData.append("file", file);
      const res = await fetch("/api/talispros/mapsite/upload-pin-photo", {
        method: "POST",
        body: formData,
      });
      const json = (await res.json().catch(() => null)) as
        | { ok?: boolean; url?: string; error?: string }
        | null;
      if (!res.ok || !json?.ok || !json.url) {
        setUploadError(
          res.status === 413 || json?.error === "too_large"
            ? d.pinPhotoTooLarge
            : d.pinPhotoErr,
        );
        return;
      }
      onPhotoChange(json.url);
    } catch {
      setUploadError(d.pinPhotoErr);
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-2.5" data-testid={`${testIdPrefix}-fields`}>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor={fileInputId} className="block text-xs text-neutral-600">
            {d.pinPhotoLabel}
          </label>
          {photoUrl ? (
            <button
              type="button"
              disabled={disabled || uploading}
              onClick={() => {
                setUploadError(null);
                onPhotoChange(null);
              }}
              data-testid={`${testIdPrefix}-photo-remove`}
              className="text-[11px] font-semibold text-red-700 hover:underline disabled:opacity-50"
            >
              {d.pinPhotoRemove}
            </button>
          ) : null}
        </div>

        <input
          ref={fileInputRef}
          id={fileInputId}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          disabled={disabled || uploading}
          onChange={handleFileSelect}
          data-testid={`${testIdPrefix}-photo-input`}
          className="sr-only"
        />

        {photoUrl ? (
          <div className="flex items-center gap-2.5 rounded-lg border border-neutral-200 bg-neutral-50 p-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photoUrl}
              alt=""
              data-testid={`${testIdPrefix}-photo-preview`}
              className="h-14 w-20 shrink-0 rounded-md object-cover ring-1 ring-black/10"
            />
            <div className="min-w-0 flex-1 space-y-1">
              <button
                type="button"
                disabled={disabled || uploading}
                onClick={() => fileInputRef.current?.click()}
                data-testid={`${testIdPrefix}-photo-replace`}
                className="inline-flex items-center rounded-md border border-neutral-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-neutral-800 hover:bg-neutral-50 disabled:opacity-50"
              >
                {uploading ? d.pinPhotoUploading : d.pinPhotoReplace}
              </button>
              <p className="m-0 text-[10px] leading-snug text-neutral-500">{d.pinPhotoHint}</p>
            </div>
          </div>
        ) : (
          <div className="space-y-1">
            <button
              type="button"
              disabled={disabled || uploading}
              onClick={() => fileInputRef.current?.click()}
              data-testid={`${testIdPrefix}-photo-upload`}
              className="inline-flex min-h-9 w-full items-center justify-center rounded-md border border-dashed border-neutral-300 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-700 transition hover:border-neutral-400 hover:bg-neutral-50 disabled:opacity-50"
            >
              {uploading ? d.pinPhotoUploading : d.pinPhotoUpload}
            </button>
            <p className="m-0 text-[11px] leading-snug text-neutral-500">{d.pinPhotoHint}</p>
          </div>
        )}

        {uploadError ? (
          <p className="m-0 text-[11px] font-medium text-red-700" role="alert">
            {uploadError}
          </p>
        ) : null}
      </div>

      <label className="block text-xs text-neutral-600">
        <span className="flex items-center justify-between gap-2">
          <span>{d.pinCaptionLabel}</span>
          <span className="text-[10px] tabular-nums text-neutral-400">
            {caption.length}/{PIN_CAPTION_MAX_LENGTH}
          </span>
        </span>
        <input
          value={caption}
          onChange={(event) => onCaptionChange(event.target.value)}
          maxLength={PIN_CAPTION_MAX_LENGTH}
          disabled={disabled}
          placeholder={d.pinCaptionPlaceholder}
          data-testid={`${testIdPrefix}-caption-input`}
          className="mt-1 block w-full rounded-md border border-neutral-300 bg-white px-2 py-1.5 text-sm text-neutral-900"
        />
      </label>
    </div>
  );
}
