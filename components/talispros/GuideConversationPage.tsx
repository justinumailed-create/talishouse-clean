import Image from "next/image";
import type { ReactNode } from "react";
import LanguageSwitch from "@/components/i18n/LanguageSwitch";
import GuideConversationPanel from "@/components/talispros/GuideConversationPanel";
import { LocaleProvider } from "@/lib/i18n/client";
import type { AssistantPersona } from "@/lib/talispros/assistant-personas";
import type { GuideCallPreview } from "@/lib/talispros/guide-call-preview";

/**
 * One-tap call landing for Aisha, Webster, and Thorsten.
 * The first action is a single Talk button. The tap asks for the microphone
 * and starts the existing ElevenLabs conversation.
 * These pages are standalone: the blue bar stays, and nothing leads back
 * into the Tsplits™ site.
 */
export default function GuideConversationPage({
  persona,
  title,
  heading,
  talkLabel,
  call,
  preview = null,
  dynamicVariables,
  testId,
  imagePosition = "center 18%",
  imageFit = "cover",
  agentId,
  recordsPitch = false,
  intro,
}: {
  persona: AssistantPersona;
  title: string;
  /** Visible heading. The photo alt stays on `title`. */
  heading?: string;
  talkLabel: string;
  call: boolean;
  preview?: GuideCallPreview | null;
  dynamicVariables?: string;
  testId: string;
  imagePosition?: string;
  /** Cover fills the desktop panel. Contain keeps a wide photo's sides visible. */
  imageFit?: "cover" | "contain";
  /** Webster TWO uses its own agent. Other pages use the persona agent. */
  agentId?: string;
  /** A finished call on this page counts as the homepage pitch. */
  recordsPitch?: boolean;
  /** Written note under the header, before the photo and the call. */
  intro?: ReactNode;
}) {
  return (
    <LocaleProvider locale="en">
      <div
        className="flex min-h-dvh flex-col bg-[#f5f1ea]"
        data-testid={`${testId}-page`}
        data-call={call ? "1" : "0"}
      >
        <header className="flex items-center justify-between bg-[#046bd9] px-4 py-3 text-white">
          <span
            className="rounded-md text-[18px] font-bold tracking-wide text-white"
            data-testid="guide-brand"
          >
            Tsplits™
          </span>
          <LanguageSwitch englishOnly />
        </header>
        {intro}
        <main className="flex flex-1 flex-col items-center justify-center px-4 py-8">
          <div
            className="relative mb-5 h-28 w-28 overflow-hidden rounded-full bg-neutral-200 shadow-[0_6px_14px_rgba(0,0,0,0.14)] ring-1 ring-black/10"
            data-testid={`${testId}-photo`}
          >
            <Image
              src={persona.portraitSrcSmall || persona.portraitSrc}
              alt={title}
              fill
              priority
              sizes="112px"
              className={imageFit === "contain" ? "object-contain" : "object-cover"}
              style={{ objectPosition: imagePosition }}
            />
          </div>
          <div
            className="w-full"
            style={{ maxWidth: 420 }}
            data-testid={`${testId}-conversation`}
          >
            <GuideConversationPanel
              agentId={agentId || persona.agentId}
              title={heading ?? title}
              talkLabel={talkLabel}
              preview={preview}
              dynamicVariables={dynamicVariables}
              recordsPitch={recordsPitch}
              linkSite={false}
            />
          </div>
        </main>
      </div>
    </LocaleProvider>
  );
}
