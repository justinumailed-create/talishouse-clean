import { getDictionary } from "@/lib/i18n/dictionaries";
import { getLocale } from "@/lib/i18n/server";
import { pageMetadata } from "@/lib/seo/page-metadata";
import RequestContactForm from "@/components/talispros/RequestContactForm";

export async function generateMetadata() {
  return pageMetadata("/contact");
}

/** Public Contact Us page. The Home Market left-column button links here. */
export default async function ContactPage() {
  const t = getDictionary(await getLocale()).contactPage;
  return (
    <div className="mx-auto flex w-full max-w-lg flex-1 flex-col px-5 py-10 sm:px-6 sm:py-14">
      <p className="m-0 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#046BD9]">{t.kicker}</p>
      <h1 className="m-0 mt-2 text-[28px] font-semibold text-neutral-950">{t.title}</h1>
      <p className="mt-3 mb-6 text-[15px] leading-relaxed text-neutral-600">{t.intro}</p>
      <div className="rounded-2xl bg-white p-5 shadow-[0_4px_18px_rgba(0,0,0,0.08)] ring-1 ring-black/5 sm:p-6">
        <RequestContactForm
          channel="contact-us"
          title={t.title}
          submitLabel={t.submit}
          messageRequired
          testId="contact-page-form"
        />
      </div>
    </div>
  );
}
