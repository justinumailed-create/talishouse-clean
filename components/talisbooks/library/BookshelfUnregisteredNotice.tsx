"use client";

import { useT } from "@/lib/i18n/client";
import BookshelfRegisterCta from "@/components/talisbooks/library/BookshelfRegisterCta";

/** Connected bookshelf for an unregistered FAST Code: read-only + Register CTA. */
export default function BookshelfUnregisteredNotice() {
  const lock = useT().bookshelf.lock;
  return (
    <div
      className="flex w-full flex-wrap items-center justify-start gap-3 sm:w-auto sm:justify-end"
      data-testid="bookshelf-unregistered-notice"
    >
      <p className="max-w-[18rem] text-left text-xs text-neutral-500 sm:text-right">{lock.readOnly}</p>
      <BookshelfRegisterCta className="rounded-md px-4 py-2.5" />
    </div>
  );
}
