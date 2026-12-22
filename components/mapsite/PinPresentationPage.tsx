"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import MapSiteContactForm from "@/components/mapsite/MapSiteContactForm";
import { useT } from "@/lib/i18n/client";
import {
  mapsitePublicPath,
  pinPresentationHasFields,
  type PinPresentationRecord,
} from "@/lib/talispros/mapsite-pin-presentation";

export default function PinPresentationPage({
  fastCode,
  title,
  address,
  caption,
  photoUrl,
  agentName,
  agentEmail,
  presentation,
  mapsiteFastCode,
  inquireOpenInitially = false,
}: {
  fastCode: string;
  title: string;
  address: string;
  caption: string | null;
  photoUrl: string | null;
  agentName: string | null;
  agentEmail: string | null;
  presentation: PinPresentationRecord;
  mapsiteFastCode?: string;
  inquireOpenInitially?: boolean;
}) {
  const copy = useT().mapsite.presentation;
  const [inquireOpen, setInquireOpen] = useState(inquireOpenInitially);
  const photos = presentation.photographs.length
    ? presentation.photographs
    : photoUrl
      ? [photoUrl]
      : [];
  const headline = presentation.headline || title;
  const location = presentation.location || address;
  const summary = [
    location ? { label: copy.location, value: location } : null,
    presentation.propertySize ? { label: copy.propertySize, value: presentation.propertySize } : null,
    presentation.accommodation ? { label: copy.accommodation, value: presentation.accommodation } : null,
  ].filter((item): item is { label: string; value: string } => Boolean(item));
  const hasCopy = pinPresentationHasFields(presentation) || Boolean(presentation.externalUrl);

  return (
    <div className="min-h-dvh bg-[#f6f3ee] text-neutral-950" data-testid="pin-presentation-page">
      <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 sm:py-10">
        <Link
          href={mapsitePublicPath(mapsiteFastCode || fastCode)}
          className="inline-flex text-[14px] font-semibold text-[#046BD9] underline-offset-2 hover:underline"
          data-testid="pin-presentation-back"
        >
          {copy.backToMapsite}
        </Link>

        <article className="mt-4 overflow-hidden rounded-[24px] bg-white shadow-[0_12px_40px_rgba(0,0,0,0.08)] ring-1 ring-black/5">
          {presentation.externalUrl ? (
            <div className="border-b border-neutral-100 px-5 py-4 sm:px-7">
              <a
                href={presentation.externalUrl}
                target="_blank"
                rel="noreferrer"
                data-testid="pin-presentation-external-url"
                className="inline-flex min-h-11 w-full items-center justify-center rounded-full bg-[#046BD9] px-5 text-[15px] font-semibold text-white shadow-[0_6px_14px_rgba(4,107,217,0.3)] hover:bg-[#0558b3] sm:w-auto"
              >
                {copy.openExternal}
              </a>
            </div>
          ) : null}

          {photos.length ? (
            <div className="grid gap-1 bg-neutral-100 sm:grid-cols-2" data-testid="pin-presentation-gallery">
              {photos.map((src, index) => (
                <div
                  key={src}
                  className={`relative bg-neutral-200 ${index === 0 ? "aspect-[16/10] sm:col-span-2" : "aspect-[4/3]"}`}
                >
                  <Image src={src} alt="" fill className="object-cover" sizes="(min-width: 768px) 720px, 100vw" unoptimized />
                </div>
              ))}
            </div>
          ) : null}

          <div className="space-y-4 px-5 py-6 sm:px-7">
            {headline ? (
              <h1 className="m-0 text-[26px] font-semibold leading-tight tracking-tight text-neutral-950 sm:text-[30px]">
                {headline}
              </h1>
            ) : null}
            {caption && !presentation.headline ? (
              <p className="m-0 text-[14px] leading-snug text-neutral-600">{caption}</p>
            ) : null}

            <div className="flex flex-wrap items-center gap-2">
              {presentation.askingPrice ? (
                <p className="m-0 text-[20px] font-semibold text-neutral-950">{presentation.askingPrice}</p>
              ) : null}
              {presentation.availability ? (
                <span className="inline-flex rounded-full bg-[#EAF3FF] px-3 py-1 text-[12px] font-semibold text-[#0358b3]">
                  {presentation.availability}
                </span>
              ) : null}
              {presentation.propertyType ? (
                <span className="inline-flex rounded-full bg-neutral-100 px-3 py-1 text-[12px] font-semibold text-neutral-700">
                  {presentation.propertyType}
                </span>
              ) : null}
            </div>

            {summary.length ? (
              <ul className="m-0 list-disc space-y-1 pl-5 text-[15px] leading-relaxed text-neutral-800">
                {summary.map((item) => (
                  <li key={item.label}>
                    <span className="font-semibold">{item.label}: </span>
                    {item.value}
                  </li>
                ))}
              </ul>
            ) : null}

            {presentation.keyFeatures.length ? (
              <div>
                <h2 className="m-0 text-[15px] font-semibold text-neutral-950">{copy.keyFeatures}</h2>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-[15px] leading-relaxed text-neutral-800">
                  {presentation.keyFeatures.map((feature) => (
                    <li key={feature}>{feature}</li>
                  ))}
                </ul>
              </div>
            ) : null}

            {presentation.uniqueSellingPoint ? (
              <p className="m-0 rounded-2xl bg-[#f6f3ee] px-4 py-3 text-[15px] font-medium leading-relaxed text-neutral-900">
                {presentation.uniqueSellingPoint}
              </p>
            ) : null}

            {!hasCopy && !headline ? (
              <p className="m-0 text-[15px] text-neutral-700">{title}</p>
            ) : null}
          </div>
        </article>

        <section className="mt-6 rounded-[24px] bg-white px-5 py-6 shadow-[0_8px_24px_rgba(0,0,0,0.06)] ring-1 ring-black/5 sm:px-7">
          <p className="m-0 text-[15px] leading-relaxed text-neutral-800">{copy.inquiryInvite}</p>
          <button
            type="button"
            onClick={() => setInquireOpen(true)}
            data-testid="pin-presentation-inquire"
            className="mt-4 inline-flex min-h-11 items-center justify-center rounded-full bg-neutral-950 px-5 text-[15px] font-semibold text-white hover:bg-neutral-800"
          >
            {copy.inquire}
          </button>
          {inquireOpen ? (
            <div className="mt-4" data-testid="pin-presentation-inquiry-form">
              <MapSiteContactForm
                fastCode={fastCode}
                agentName={agentName || "Tsplits™"}
                agentEmail={agentEmail || ""}
                embedded
              />
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}
