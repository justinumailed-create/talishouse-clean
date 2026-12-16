import Link from "next/link";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getLocale } from "@/lib/i18n/server";
import { ownerEbookUploadPath } from "@/lib/talispros/owner-ebook-routes";

/**
 * Owner-only actions on the eBook viewer (Arun, Dec 17): "Replace this eBook"
 * and "Add a new eBook". Both open the trimmed upload-mode Create eBook page
 * with this eBook as context, so the new PDF goes to the PIN it belongs to.
 */
export default async function EbookOwnerTebActions({
  fastCode,
  bookId,
  viewerPath,
}: {
  fastCode: string;
  bookId: string;
  viewerPath: string;
}) {
  const locale = (await getLocale()) === "de" ? "de" : "en";
  const copy = getDictionary(locale).ebookUpload;
  const href = (intent: "replace" | "add") =>
    `${ownerEbookUploadPath(fastCode, viewerPath)}&intent=${intent}&book=${encodeURIComponent(bookId)}`;
  const cls =
    "talisbooks-viewer__back min-h-11 text-[15px] font-semibold";
  return (
    <div className="flex flex-wrap justify-end gap-1.5" data-testid="ebook-owner-teb-actions">
      <Link href={href("replace")} className={cls} data-testid="ebook-owner-replace">
        {copy.replaceThisEbook}
      </Link>
      <Link href={href("add")} className={cls} data-testid="ebook-owner-add">
        {copy.addNewEbook}
      </Link>
    </div>
  );
}
