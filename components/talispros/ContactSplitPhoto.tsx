import Image from "next/image";
import { ASSISTANT_PERSONAS } from "@/lib/talispros/assistant-personas";

/**
 * Full-height Webster portrait used on the /contact split layout.
 * Same image, fill, sizes and object position as the original Contact page.
 */
export default function ContactSplitPhoto({
  alt,
  testId = "contact-page-photo",
}: {
  alt: string;
  testId?: string;
}) {
  return (
    <div
      className="relative aspect-[4/5] max-h-[60vh] overflow-hidden bg-[#e8e4dc] sm:max-h-[68vh] lg:sticky lg:top-[68px] lg:aspect-auto lg:h-[calc(100dvh-68px)] lg:max-h-none"
      data-testid={testId}
    >
      <Image
        src={ASSISTANT_PERSONAS.webster.portraitSrc}
        alt={alt}
        fill
        priority
        sizes="(min-width: 1024px) 50vw, 100vw"
        className="object-cover object-[center_18%]"
      />
    </div>
  );
}
