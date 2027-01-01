import { sendSiteEmail } from "@/lib/email";
import type { Locale } from "@/lib/i18n/config";
import { ACCOUNT_SET_PASSWORD_PATH } from "./constants";
import { isFastCodeAuthSampleMode } from "./sample-mode";
import { recordSampleEmail } from "./sample-store";

function siteOrigin(): string {
  return (
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "https://www.tsplits.com")
  );
}

export function passwordEmailCopy(locale: Locale, purpose: "set" | "reset") {
  if (locale === "de") {
    return purpose === "reset"
      ? {
          subject: "Tsplits™ Passwort zurücksetzen",
          heading: "Passwort zurücksetzen",
          body: "Öffnen Sie diesen Link, um ein neues Passwort für Ihr FAST Code Konto zu setzen. Der Link gilt 24 Stunden und kann nur einmal verwendet werden.",
          button: "Neues Passwort setzen",
        }
      : {
          subject: "Tsplits™ Passwort festlegen",
          heading: "Passwort festlegen",
          body: "Öffnen Sie diesen Link, um das Passwort für Ihr FAST Code Konto festzulegen. Der Link gilt 24 Stunden und kann nur einmal verwendet werden.",
          button: "Passwort festlegen",
        };
  }
  return purpose === "reset"
    ? {
        subject: "Reset your Tsplits™ password",
        heading: "Reset your password",
        body: "Open this link to set a new password for your FAST Code account. The link expires in 24 hours and can be used once.",
        button: "Set a new password",
      }
    : {
        subject: "Set your Tsplits™ password",
        heading: "Set your password",
        body: "Open this link to set the password for your FAST Code account. The link expires in 24 hours and can be used once.",
        button: "Set your password",
      };
}

export function passwordSetUrl(token: string, locale: Locale): string {
  const lang = locale === "de" ? "?lang=de&" : "?";
  return `${siteOrigin()}${ACCOUNT_SET_PASSWORD_PATH}${lang}token=${encodeURIComponent(token)}`;
}

export async function sendPasswordLinkEmail(input: {
  to: string;
  token: string;
  purpose: "set" | "reset";
  locale: Locale;
  fastCode: string;
}): Promise<{ sent: boolean; error?: string }> {
  const copy = passwordEmailCopy(input.locale, input.purpose);
  const href = passwordSetUrl(input.token, input.locale);
  const html = `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="font-family:Arial,sans-serif;background:#f5f1ea;padding:24px;color:#1d1d1f;">
  <div style="max-width:560px;margin:0 auto;background:#ffffff;padding:28px;border-radius:8px;">
    <p style="margin:0 0 8px;font-size:12px;letter-spacing:0.14em;color:#046BD9;font-weight:700;">Tsplits™</p>
    <h1 style="margin:0 0 12px;font-size:22px;">${copy.heading}</h1>
    <p style="margin:0 0 16px;line-height:1.5;">${copy.body}</p>
    <p style="margin:0 0 20px;"><a href="${href}" style="display:inline-block;background:#046BD9;color:#ffffff;text-decoration:none;padding:12px 18px;border-radius:6px;font-weight:700;">${copy.button}</a></p>
    <p style="margin:0;font-size:13px;color:#6e6e73;">FAST Code ${input.fastCode.toUpperCase()}</p>
  </div>
</body>
</html>`;
  const text = `${copy.heading}\n\n${copy.body}\n\n${href}\n`;

  if (isFastCodeAuthSampleMode()) {
    recordSampleEmail({ to: input.to, subject: copy.subject, href });
    return { sent: true };
  }

  const result = await sendSiteEmail({
    to: input.to,
    subject: copy.subject,
    html,
    text,
    kind: "transactional",
    rawMetadata: {
      helper: "fast-code-password",
      purpose: input.purpose,
      fastCode: input.fastCode,
    },
  });
  return { sent: result.sent, error: result.error };
}
