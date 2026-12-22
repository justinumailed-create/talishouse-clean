import Image from "next/image";
import type { ReactNode } from "react";

/** Shared metal finish of the structure tabs (same as the home page picker). */
export const ADVISER_METAL_BG = [
  "linear-gradient(155deg, #f4f4f4 0%, #d8d8d8 16%, #a8a8a8 38%, #ececec 52%, #b5b5b5 72%, #cfcfcf 88%, #9e9e9e 100%)",
  "repeating-linear-gradient(95deg, rgba(255,255,255,0.14) 0px, rgba(255,255,255,0.14) 1px, rgba(0,0,0,0.035) 2px, rgba(0,0,0,0.035) 3px)",
].join(", ");

/**
 * Adviser layout for the team-leader pages (Aisha on /talisu/reg, Thorsten P
 * on /talisu/engage): full-height portrait on the left half, kicker +
 * headline + the page's own controls on the right half, beige working-page
 * surface. On phones the portrait becomes a short band above the text.
 *
 * Text uses divs (not p) so the global unlayered `p` colours/margins do not
 * override the utility classes.
 */
export default function AdviserLayout({
  testId,
  imageSrc,
  imageAlt,
  imagePosition = "center 22%",
  imageFit = "cover",
  kicker,
  kickerClassName,
  title,
  titleLink,
  titleClassName,
  media,
  mediaFit = "map",
  split = "half",
  children,
}: {
  testId: string;
  imageSrc: string;
  imageAlt: string;
  /** CSS object-position for the portrait crop. */
  imagePosition?: string;
  /** Cover fills the panel. Contain keeps a wide photo's sides visible. */
  imageFit?: "cover" | "contain";
  kicker: ReactNode;
  /** Replaces the default small-caps kicker so the words keep their written case. */
  kickerClassName?: string;
  title: ReactNode;
  /**
   * Turns one phrase of a plain-text title into a link that opens in a new tab
   * (Register: "promote it globally" opens the Media Directory).
   */
  titleLink?: { text: string; href: string };
  /** Extra classes for the page title. An empty title is not rendered. */
  titleClassName?: string;
  /** Replaces the portrait. Used for the personal-home Mapsite. */
  media?: ReactNode;
  /** Map keeps the tall map box. Cover fills the portrait box without growing it. */
  mediaFit?: "map" | "cover";
  /** Home uses a 40/60 split. Other adviser pages stay half and half. */
  split?: "half" | "home";
  children?: ReactNode;
}) {
  return (
    <div
      className="talis-working-bg talis-adviser flex flex-col text-neutral-950 antialiased"
      data-testid={testId}
    >
      <article
        className={`talis-adviser__grid mx-auto grid w-full max-w-[1400px] flex-1 ${
          split === "home" ? "lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]" : "lg:grid-cols-2"
        }`}
      >
        <div
          className={`talis-adviser__photo relative shrink-0 overflow-hidden bg-[#2a2a2a] ${
            media && mediaFit === "map" ? "talis-adviser__photo--map" : ""
          } ${imageFit === "contain" ? "talis-adviser__photo--wide" : ""}`}
          data-testid={`${testId}-photo`}
        >
          {media ?? (
            <Image
              src={imageSrc}
              alt={imageAlt}
              fill
              priority
              sizes="(min-width: 1024px) 700px, 100vw"
              className={imageFit === "contain" ? "object-contain" : "object-cover"}
              style={{ objectPosition: imagePosition }}
            />
          )}
        </div>
        <div className="flex min-w-0 flex-col justify-start px-5 pb-8 pt-4 sm:px-10 sm:pb-10 sm:pt-6 lg:justify-center lg:py-8">
          <div
            className={
              kickerClassName ??
              "whitespace-pre-line text-[12px] font-semibold uppercase tracking-[0.16em] text-neutral-600 sm:text-[13px]"
            }
            data-testid={`${testId}-kicker`}
          >
            {kicker}
          </div>
          {title ? (
            <h1
              className={
                titleClassName ??
                "mt-2 mb-0! whitespace-pre-line text-[18px] font-semibold leading-[1.3] tracking-[-0.02em] text-neutral-950! sm:mt-3 sm:text-[28px] sm:leading-[1.25]"
              }
              data-testid={`${testId}-title`}
              style={{ textWrap: "pretty" }}
            >
              {typeof title === "string" && titleLink && title.includes(titleLink.text) ? (
                <>
                  {title.slice(0, title.indexOf(titleLink.text))}
                  <a
                    href={titleLink.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid={testId + "-title-link"}
                    className="text-[#046BD9] underline decoration-[#046BD9]/40 underline-offset-4 hover:decoration-[#046BD9]"
                  >
                    {titleLink.text}
                  </a>
                  {title.slice(title.indexOf(titleLink.text) + titleLink.text.length)}
                </>
              ) : (
                title
              )}
            </h1>
          ) : null}
          {children}
        </div>
      </article>
    </div>
  );
}
