"use client";

import { useState } from "react";
import { useT } from "@/lib/i18n/client";
import {
  EMPTY_PIN_PRESENTATION,
  PIN_PRESENTATION_FEATURE_LIMIT,
  PIN_PRESENTATION_PHOTO_LIMIT,
  parsePinPresentation,
  type PinPresentationFields,
} from "@/lib/talispros/mapsite-pin-presentation";

const FIELD_CLASS =
  "mt-1 block w-full rounded-md border border-neutral-300 px-2.5 py-1.5 text-[14px] text-neutral-950";

export type PinPresentationEditorValue = PinPresentationFields & {
  listingUrl: string;
};

export function emptyPinPresentationEditorValue(
  listingUrl = "",
  presentation?: PinPresentationFields | null,
): PinPresentationEditorValue {
  return {
    listingUrl,
    ...parsePinPresentation(presentation ?? EMPTY_PIN_PRESENTATION),
  };
}

export default function MapSitePinPresentationEditor({
  fastCode,
  value,
  onChange,
  compact = false,
}: {
  fastCode: string;
  value: PinPresentationEditorValue;
  onChange: (next: PinPresentationEditorValue) => void;
  compact?: boolean;
}) {
  const copy = useT().mapsite.presentation;
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  function patch(partial: Partial<PinPresentationEditorValue>) {
    onChange({ ...value, ...partial });
  }

  async function uploadPhoto(file: File) {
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
        setUploadError(copy.photoFailed);
        return;
      }
      if (value.photographs.length >= PIN_PRESENTATION_PHOTO_LIMIT) return;
      patch({ photographs: [...value.photographs, json.url] });
    } catch {
      setUploadError(copy.photoFailed);
    } finally {
      setUploading(false);
    }
  }

  const featureText = value.keyFeatures.join("\n");

  return (
    <div className={compact ? "space-y-2" : "space-y-3"} data-testid="mapsite-pin-presentation-editor">
      <p className="m-0 text-[12px] leading-snug text-neutral-500">{copy.optionalHint}</p>
      <label className="block text-xs font-medium text-neutral-700">
        {copy.externalUrl}
        <input
          type="url"
          value={value.listingUrl}
          onChange={(event) => patch({ listingUrl: event.target.value })}
          placeholder="https://"
          autoComplete="off"
          data-testid="mapsite-presentation-external-url"
          className={FIELD_CLASS}
        />
      </label>
      <label className="block text-xs font-medium text-neutral-700">
        {copy.headline}
        <input
          type="text"
          value={value.headline}
          onChange={(event) => patch({ headline: event.target.value })}
          data-testid="mapsite-presentation-headline"
          className={FIELD_CLASS}
        />
      </label>
      <label className="block text-xs font-medium text-neutral-700">
        {copy.location}
        <input
          type="text"
          value={value.location}
          onChange={(event) => patch({ location: event.target.value })}
          className={FIELD_CLASS}
        />
      </label>
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="block text-xs font-medium text-neutral-700">
          {copy.askingPrice}
          <input
            type="text"
            value={value.askingPrice}
            onChange={(event) => patch({ askingPrice: event.target.value })}
            className={FIELD_CLASS}
          />
        </label>
        <label className="block text-xs font-medium text-neutral-700">
          {copy.availability}
          <input
            type="text"
            value={value.availability}
            onChange={(event) => patch({ availability: event.target.value })}
            className={FIELD_CLASS}
          />
        </label>
        <label className="block text-xs font-medium text-neutral-700">
          {copy.propertyType}
          <input
            type="text"
            value={value.propertyType}
            onChange={(event) => patch({ propertyType: event.target.value })}
            className={FIELD_CLASS}
          />
        </label>
        <label className="block text-xs font-medium text-neutral-700">
          {copy.propertySize}
          <input
            type="text"
            value={value.propertySize}
            onChange={(event) => patch({ propertySize: event.target.value })}
            className={FIELD_CLASS}
          />
        </label>
      </div>
      <label className="block text-xs font-medium text-neutral-700">
        {copy.accommodation}
        <input
          type="text"
          value={value.accommodation}
          onChange={(event) => patch({ accommodation: event.target.value })}
          className={FIELD_CLASS}
        />
      </label>
      <label className="block text-xs font-medium text-neutral-700">
        {copy.keyFeatures}
        <textarea
          value={featureText}
          onChange={(event) =>
            patch({
              keyFeatures: event.target.value
                .split(/\n+/)
                .map((line) => line.trim())
                .filter(Boolean)
                .slice(0, PIN_PRESENTATION_FEATURE_LIMIT),
            })
          }
          rows={compact ? 3 : 4}
          className={FIELD_CLASS}
        />
      </label>
      <label className="block text-xs font-medium text-neutral-700">
        {copy.uniqueSellingPoint}
        <input
          type="text"
          value={value.uniqueSellingPoint}
          onChange={(event) => patch({ uniqueSellingPoint: event.target.value })}
          className={FIELD_CLASS}
        />
      </label>
      <div>
        <p className="m-0 text-xs font-medium text-neutral-700">{copy.photographs}</p>
        <input
          type="file"
          accept="image/*"
          disabled={uploading || value.photographs.length >= PIN_PRESENTATION_PHOTO_LIMIT}
          data-testid="mapsite-presentation-photo"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void uploadPhoto(file);
          }}
          className="mt-1 block w-full text-[13px] text-neutral-800 file:mr-2 file:rounded-md file:border-0 file:bg-neutral-100 file:px-3 file:py-1.5 file:text-[13px] file:font-semibold tsplits-btn tsplits-btn-grey file:bg-[linear-gradient(180deg,#f5f5f5_0%,#e5e5e5_100%)]"
        />
        {value.photographs.length ? (
          <ul className="mt-2 grid grid-cols-3 gap-2">
            {value.photographs.map((url) => (
              <li key={url} className="relative overflow-hidden rounded-lg bg-neutral-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt="" className="h-16 w-full object-cover" />
                <button
                  type="button"
                  onClick={() => patch({ photographs: value.photographs.filter((item) => item !== url) })}
                  className="absolute right-1 top-1 rounded-md bg-white/90 px-1.5 text-[11px] font-semibold text-neutral-700 tsplits-btn tsplits-btn-white"
                >
                  {copy.removePhoto}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        {uploadError ? (
          <p role="alert" className="m-0 mt-1 text-[12px] font-semibold text-red-700">
            {uploadError}
          </p>
        ) : null}
      </div>
    </div>
  );
}
