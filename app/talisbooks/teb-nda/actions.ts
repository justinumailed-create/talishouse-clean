"use server";

import { cookies, headers } from "next/headers";
import { getLocale } from "@/lib/i18n/server";
import { isValidSignatureImage } from "@/lib/talispros/mapsite-contract";
import {
  TEB_NDA_COOKIE,
  TEB_NDA_COOKIE_MAX_AGE,
  isSafeTebReturnPath,
} from "@/lib/talisbooks/teb-nda";
import {
  loadBookNdaSettings,
  recordTebNdaSignature,
  tebNdaCookieValue,
  visitorMaySkipTebNda,
} from "@/lib/talisbooks/teb-nda-server";
import { tebNdaLocationFromHeaders } from "@/lib/talisbooks/teb-nda-location";

export async function signTebNdaAction(input: {
  bookSlug: string;
  returnPath: string;
  signerName: string;
  signerEmail: string;
  signatureType: "typed" | "drawn";
  signatureText?: string | null;
  signatureImage?: string | null;
  consent: boolean;
}): Promise<{ ok: true; href: string } | { ok: false; error: string }> {
  const slug = input.bookSlug.trim();
  const book = await loadBookNdaSettings(slug);
  if (!book) return { ok: false, error: "missingBook" };
  if (book.requireAdmin) {
    return { ok: false, error: "missingBook" };
  }
  if (!book.requireNda && !(await visitorMaySkipTebNda(book.fastCode))) {
    return { ok: false, error: "missingBook" };
  }
  const name = input.signerName.trim();
  if (name.length < 2 || name.length > 120) return { ok: false, error: "needName" };
  const email = input.signerEmail.trim();
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: "needEmail" };
  }
  if (input.signatureType === "typed") {
    if ((input.signatureText?.trim() || "").length < 2) return { ok: false, error: "needSignature" };
  } else if (input.signatureType === "drawn") {
    if (!isValidSignatureImage(input.signatureImage)) return { ok: false, error: "needSignature" };
  } else {
    return { ok: false, error: "needSignature" };
  }
  if (!input.consent) return { ok: false, error: "needConsent" };

  const h = await headers();
  const result = await recordTebNdaSignature({
    bookSlug: book.slug,
    bookTitle: book.title,
    fastCode: book.fastCode,
    mapsiteId: book.mapsiteId,
    signerName: name,
    signerEmail: email,
    signatureType: input.signatureType,
    signatureText: input.signatureType === "typed" ? input.signatureText?.trim() || null : null,
    signatureImage: input.signatureType === "drawn" ? input.signatureImage ?? null : null,
    locale: await getLocale(),
    ip:
      h.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ||
      h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      h.get("x-real-ip")?.trim() ||
      null,
    userAgent: h.get("user-agent"),
    location: tebNdaLocationFromHeaders(h),
  });
  if ("error" in result) return { ok: false, error: "saveFailed" };

  (await cookies()).set(TEB_NDA_COOKIE, tebNdaCookieValue(result.id), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: TEB_NDA_COOKIE_MAX_AGE,
  });

  const href = isSafeTebReturnPath(input.returnPath)
    ? input.returnPath
    : `/talisbooks/viewer/${encodeURIComponent(book.slug)}`;
  return { ok: true, href };
}
