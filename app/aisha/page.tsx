import GuideConversationPage from "@/components/talispros/GuideConversationPage";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getLocale } from "@/lib/i18n/server";
import { dynamicPageMetadata } from "@/lib/seo/page-metadata";
import { loadAishaCallVariables } from "@/lib/talispros/aisha-owner-session";
import { ASSISTANT_PERSONAS } from "@/lib/talispros/assistant-personas";
import { parseGuideCallPreview } from "@/lib/talispros/guide-call-preview";

export const dynamic = "force-dynamic";

type AishaHomePageProps = {
  searchParams?: Promise<{ call?: string; preview?: string }>;
};

export async function generateMetadata() {
  return dynamicPageMetadata((locale) => {
    const copy = getDictionary(locale).home.assistants.aisha;
    return {
      title: copy.panelTitle,
      description: copy.greeting,
      path: "/aisha",
      image: ASSISTANT_PERSONAS.aisha.portraitSrc,
      alt: copy.panelTitle,
      noindex: true,
    };
  });
}

/** Aisha's page: one tap starts the call with the existing homepage agent. */
export default async function AishaHomePage({ searchParams }: AishaHomePageProps) {
  const query = (await searchParams) ?? {};
  const call = query.call === "1";
  const dictionary = getDictionary(await getLocale());
  const copy = dictionary.home.assistants.aisha;
  const dynamicVariables = await loadAishaCallVariables();

  return (
    <GuideConversationPage
      persona={ASSISTANT_PERSONAS.aisha}
      title={copy.panelTitle}
      talkLabel={dictionary.home.conversation.talkToAisha}
      call={call}
      preview={parseGuideCallPreview(query.preview)}
      recordsPitch
      dynamicVariables={dynamicVariables}
      testId="aisha-home"
    />
  );
}
