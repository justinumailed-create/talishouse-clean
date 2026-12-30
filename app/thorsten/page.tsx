import GuideConversationPage from "@/components/talispros/GuideConversationPage";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getLocale } from "@/lib/i18n/server";
import { dynamicPageMetadata } from "@/lib/seo/page-metadata";
import { ASSISTANT_PERSONAS } from "@/lib/talispros/assistant-personas";
import { parseGuideCallPreview } from "@/lib/talispros/guide-call-preview";
import { guideDynamicVariables } from "@/lib/talispros/guide-mapsite";

export const dynamic = "force-dynamic";

type GuidePageProps = {
  searchParams?: Promise<{ call?: string; code?: string; preview?: string }>;
};

export async function generateMetadata() {
  return dynamicPageMetadata((locale) => {
    const copy = getDictionary(locale).home.assistants.thorsten;
    return {
      title: copy.title,
      description: copy.greeting,
      path: "/thorsten",
      image: ASSISTANT_PERSONAS.thorsten.portraitSrc,
      alt: copy.title,
      noindex: true,
    };
  });
}

export default async function ThorstenGuidePage({ searchParams }: GuidePageProps) {
  const query = (await searchParams) ?? {};
  const dictionary = getDictionary(await getLocale());
  const copy = dictionary.home.assistants.thorsten;
  const dynamicVariables = await guideDynamicVariables(query.code);

  return (
    <GuideConversationPage
      persona={ASSISTANT_PERSONAS.thorsten}
      title={copy.panelTitle}
      talkLabel={dictionary.home.conversation.talkToThorsten}
      call={query.call === "1"}
      preview={parseGuideCallPreview(query.preview)}
      dynamicVariables={dynamicVariables}
      testId="thorsten-guide"
      imagePosition="center center"
    />
  );
}
