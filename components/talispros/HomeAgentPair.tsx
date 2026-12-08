"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import RequestContactForm from "@/components/talispros/RequestContactForm";
import { useT } from "@/lib/i18n/client";
import { ASSISTANT_PERSONAS } from "@/lib/talispros/assistant-personas";
import { TALISU_DISCUSS_PATH } from "@/lib/talisu/talisu-links";

/**
 * Aisha and Webster in the homepage left column, under Build Mapsite.
 * Aisha: the photo, the bubble and Start a call all open the guide page with
 * the call already starting, so the bot speaks first with no second click.
 * Webster (Ralf, launch checklist): request a call back only, no live call yet,
 * so there is no point in generating expectation. The photo, the bubble and the
 * callback button all open the call-back request form. A Learn more link goes
 * to Share a Project Vision (/talisu/discuss), the same page as the homepage
 * tiles' Learn more links.
 * Bubbles (Ralf, Dec 8): short summaries, three lines on desktop. From xl the
 * pair widens into the column padding (8px inset) and the bubbles fill their
 * column, so Aisha and Webster fit in three lines at 1366px and wider.
 * Webster's bubble uses its own webster.homeBubble text, so the separate
 * /webster/vision write-up is unchanged.
 */
export default function HomeAgentPair() {
  const t = useT();
  const aisha = t.home.assistants.aisha;
  const webster = t.home.assistants.webster;
  const [callbackOpen, setCallbackOpen] = useState(false);

  return (
    <>
    <div
      className="mx-auto mt-7 grid w-full grid-cols-1 gap-4 lg:mt-4 lg:max-w-[24rem] lg:grid-cols-2 lg:grid-rows-[auto_auto_auto] lg:justify-items-center lg:gap-x-4 lg:gap-y-1.5 xl:-mx-10 xl:w-[calc(100%+5rem)] xl:max-w-none! xl:gap-x-2"
      data-testid="home-agent-pair"
    >
      <AgentCard
        href="/aisha"
        callHref="/aisha?call=1"
        testId="home-aisha-card"
        name={aisha.panelTitle}
        src={ASSISTANT_PERSONAS.aisha.portraitSrc}
        line={aisha.homeBubble}
        call={aisha.startCall}
      />
      <AgentCard
        onRequest={() => setCallbackOpen(true)}
        testId="home-webster-card"
        name={webster.panelTitle}
        src={ASSISTANT_PERSONAS.webster.portraitSrc}
        line={webster.homeBubble}
        call={webster.requestCallback}
        learnMoreHref={TALISU_DISCUSS_PATH}
        learnMoreLabel={t.home.learnMore}
      />
    </div>
    {callbackOpen ? (
      <div
        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4"
        role="dialog"
        aria-modal="true"
        aria-label={webster.requestCallbackTitle}
        data-testid="webster-callback-dialog"
        onClick={(event) => {
          if (event.target === event.currentTarget) setCallbackOpen(false);
        }}
      >
        <div className="w-full max-w-sm rounded-2xl bg-white p-5 text-left shadow-xl">
          <RequestContactForm
            channel="webster-callback"
            title={webster.requestCallbackTitle}
            submitLabel={webster.requestCallback}
            onClose={() => setCallbackOpen(false)}
            testId="webster-callback-form"
          />
          <button
            type="button"
            onClick={() => setCallbackOpen(false)}
            className="mt-3 w-full text-center text-[13px] text-neutral-500 underline"
          >
            {t.requestForm.close}
          </button>
        </div>
      </div>
    ) : null}
    </>
  );
}

function AgentCard({
  href,
  callHref,
  onRequest,
  testId,
  name,
  src,
  line,
  call,
  learnMoreHref,
  learnMoreLabel,
}: {
  href?: string;
  callHref?: string;
  /** When set, the card opens a request form instead of linking to a call. */
  onRequest?: () => void;
  testId: string;
  name: string;
  src: string;
  line: string;
  call: string;
  learnMoreHref?: string;
  learnMoreLabel?: string;
}) {
  return (
    <div
      data-testid={testId}
      className="col-span-1 grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-2 rounded-2xl bg-white p-3 text-left shadow-[0_4px_14px_rgba(0,0,0,0.07)] ring-1 ring-black/5 lg:row-span-3 lg:grid-cols-1 lg:grid-rows-subgrid lg:justify-items-center lg:gap-0 lg:bg-transparent lg:p-0 lg:text-center lg:shadow-none lg:ring-0"
    >
      <Tap
        callHref={callHref}
        onRequest={onRequest}
        className="relative row-span-2 block h-[4.5rem] w-[4.5rem] overflow-hidden rounded-full bg-neutral-200 shadow-[0_6px_14px_rgba(0,0,0,0.14)] ring-1 ring-black/10 lg:row-span-1 lg:h-20 lg:w-20 lg:rounded-2xl"
      >
        <Image
          src={src}
          alt={name}
          fill
          sizes="80px"
          className="object-cover"
          style={{ objectPosition: "center 16%" }}
        />
      </Tap>
      <Tap
        callHref={callHref}
        onRequest={onRequest}
        className="relative flex h-full w-full items-center rounded-2xl bg-[#f4f6f8] px-3 py-2 whitespace-pre-line font-sans text-[13.5px] font-medium leading-[1.35] text-[var(--text-secondary)] no-underline ring-1 ring-black/10 lg:mb-1 lg:mt-1.5 lg:min-h-[4rem] lg:w-[12.75rem] lg:justify-center lg:py-0 lg:text-center lg:text-[12.5px] lg:leading-[1.3] lg:shadow-[0_4px_12px_rgba(0,0,0,0.08)] xl:w-full xl:px-1"
      >
        {line}
        <span
          className="absolute right-full top-1/2 h-0 w-0 -translate-y-1/2 border-y-[7px] border-r-[8px] border-y-transparent border-r-[#f4f6f8] lg:hidden"
          aria-hidden
        />
        <span
          className="absolute left-1/2 top-full hidden h-0 w-0 -translate-x-1/2 border-x-[7px] border-t-[8px] border-x-transparent border-t-[#f4f6f8] lg:block"
          aria-hidden
        />
      </Tap>
      <div className="col-start-2 flex flex-col items-start gap-1.5 lg:col-start-1 lg:mt-1 lg:items-center lg:justify-self-center">
        <Tap
          callHref={callHref}
          onRequest={onRequest}
          data-testid={`${testId}-call`}
          className="inline-flex min-h-9 items-center justify-center rounded-full bg-[#046BD9] px-5 font-sans text-[14px] font-semibold text-white no-underline shadow-[0_4px_10px_rgba(4,107,217,0.25)] lg:min-h-8 lg:px-4 lg:text-[13px]"
        >
          {call}
        </Tap>
        {learnMoreHref && learnMoreLabel ? (
          <Link
            href={learnMoreHref}
            data-testid={`${testId}-learn-more`}
            className="font-sans text-[13px] font-semibold text-[#046BD9] no-underline hover:underline"
          >
            {learnMoreLabel}
          </Link>
        ) : null}
      </div>
    </div>
  );
}

/** A link to the call page, or a button that opens the request form. */
function Tap({
  callHref,
  onRequest,
  className,
  children,
  ...rest
}: {
  callHref?: string;
  onRequest?: () => void;
  className?: string;
  children: React.ReactNode;
  "data-testid"?: string;
}) {
  if (onRequest || !callHref) {
    return (
      <button type="button" onClick={onRequest} className={className} {...rest}>
        {children}
      </button>
    );
  }
  return (
    <Link href={callHref} className={className} {...rest}>
      {children}
    </Link>
  );
}
