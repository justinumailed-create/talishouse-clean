import Image from "next/image";
import { pageMetadata } from "@/lib/seo/page-metadata";
import ContactColumn from "@/components/talispros/ContactColumn";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getLocale } from "@/lib/i18n/server";
import { ASSISTANT_PERSONAS } from "@/lib/talispros/assistant-personas";

export async function generateMetadata() {
  return pageMetadata("/contact");
}

/**
 * Public Contact Us page: in the navbar between Register and Do More.
 * Arun, Dec 14: same split layout as the Project Vision page (/vision,
 * DiscussProjectClient): Webster's portrait on the left half, the existing
 * contact form on the right half on the warm ivory surface; on phones the
 * portrait sits above the form.
 */
export default async function ContactPage() {
  const dict = getDictionary(await getLocale());
  return (
    <div
      className="talis-discuss-surface text-[#1d1d1f] antialiased"
      style={{ minHeight: "calc(100dvh - 68px)" }}
      data-testid="contact-page"
    >
      <article className="grid w-full lg:grid-cols-2">
        <div
          className="relative aspect-[4/5] max-h-[60vh] overflow-hidden bg-[#e8e4dc] sm:max-h-[68vh] lg:sticky lg:top-[68px] lg:aspect-auto lg:h-[calc(100dvh-68px)] lg:max-h-none"
          data-testid="contact-page-photo"
        >
          <Image
            src={ASSISTANT_PERSONAS.webster.portraitSrc}
            alt={dict.home.assistants.webster.panelTitle}
            fill
            priority
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-cover object-[center_18%]"
          />
        </div>
        <div className="min-w-0 px-6 pb-24 pt-12 sm:px-10 sm:pt-16 lg:px-14 lg:pb-28 lg:pt-20">
          <div className="mx-auto w-full max-w-[560px]" style={{ maxWidth: 560 }} data-testid="contact-page-content">
            <ContactColumn heading="h1" testId="contact-page-form" />
          </div>
        </div>
      </article>
    </div>
  );
}
