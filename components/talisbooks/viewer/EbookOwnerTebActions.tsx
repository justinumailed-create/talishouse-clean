import Link from "next/link";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getLocale } from "@/lib/i18n/server";
import { ownerEbookUploadPath } from "@/lib/talispros/owner-ebook-routes";

/**
 * Owner-only actions on the eBook viewer (Arun, Dec 17): "Replace this eBook"
 * and, only while the PIN has no TEB yet, "Add a new eBook". Both open the
 * trimmed upload-mode Create eBook page with this eBook as context, so the new
 * PDF goes to the PIN it belongs to.
 */
export default async function EbookOwnerTebActions({
  fastCode,
  bookId,
  viewerPath,
  showAddNewEbook = false,
}: {
  fastCode: string;
  bookId: string;
  viewerPath: string;
  /** Keep Add a new eBook only for PINs that do not yet have an eBook. */
  showAddNewEbook?: boolean;
}) {
  const locale = (await getLocale()) === "de" ? "de" : "en";
  const copy = getDictionary(locale).ebookUpload;
  const href = (intent: "replace" | "add") =>
    `${ownerEbookUploadPath(fastCode, viewerPath)}&intent=${intent}&book=${encodeURIComponent(bookId)}`;
  const cls = "talisbooks-viewer__shiny-btn";
  return (
    <>
      <Link href={href("replace")} className={cls} data-testid="ebook-owner-replace">
        {copy.replaceThisEbook}
      </Link>
      {showAddNewEbook ? (
        <Link href={href("add")} className={cls} data-testid="ebook-owner-add">
          {copy.addNewEbook}
        </Link>
      ) : null}
    </>
  );
}
