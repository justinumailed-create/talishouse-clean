"use client";

import { useT } from "@/lib/i18n/client";
import RequestContactForm from "@/components/talispros/RequestContactForm";

/**
 * The Contact Us block: kicker, title, intro and the request form in a card.
 * The form posts to /api/ownership-contact through RequestContactForm. Used on
 * the /contact page; other surfaces (for example a chat bubble) can reuse it.
 */
export default function ContactColumn({
  heading = "h2",
  testId = "contact-column-form",
}: {
  heading?: "h1" | "h2";
  testId?: string;
}) {
  const t = useT().contactPage;
  const Heading = heading;
  return (
    <div className="w-full" data-testid="contact-column">
      <p className="m-0 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#046BD9]">{t.kicker}</p>
      <Heading className="m-0 mt-2 text-[28px] font-semibold text-neutral-950">{t.title}</Heading>
      <p className="mt-3 mb-6 text-[15px] leading-relaxed text-neutral-600">{t.intro}</p>
      <div className="rounded-2xl bg-white p-5 shadow-[0_4px_18px_rgba(0,0,0,0.08)] ring-1 ring-black/5 sm:p-6">
        <RequestContactForm
          channel="contact-us"
          title={t.title}
          submitLabel={t.submit}
          messageRequired
          testId={testId}
        />
      </div>
    </div>
  );
}
