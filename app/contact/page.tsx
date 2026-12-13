import { pageMetadata } from "@/lib/seo/page-metadata";
import ContactColumn from "@/components/talispros/ContactColumn";

export async function generateMetadata() {
  return pageMetadata("/contact");
}

/** Public Contact Us page: in the navbar between Register and Do More. */
export default function ContactPage() {
  return (
    <div className="mx-auto flex w-full max-w-lg flex-1 flex-col px-5 py-10 sm:px-6 sm:py-14">
      <ContactColumn heading="h1" testId="contact-page-form" />
    </div>
  );
}
