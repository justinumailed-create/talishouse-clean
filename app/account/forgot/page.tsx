import AccountAuthShell from "@/components/account/AccountAuthShell";
import ForgotPasswordForm from "@/components/account/ForgotPasswordForm";
import { getT } from "@/lib/i18n/server";
import { accountMetadata } from "@/lib/seo/page-metadata";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return accountMetadata(
    { en: "Forgot Password", de: "Passwort vergessen" },
    "/account/forgot",
    {
      en: "Request a Tsplits™ password reset link for your FAST Code account.",
      de: "Fordern Sie einen Tsplits™ Link zum Zurücksetzen des Passworts für Ihr FAST Code Konto an.",
    },
  );
}

export default async function AccountForgotPage() {
  const t = await getT();
  return (
    <AccountAuthShell photoAlt={t.accountAuth.photoAlt} testId="account-forgot-page">
      <ForgotPasswordForm />
    </AccountAuthShell>
  );
}
