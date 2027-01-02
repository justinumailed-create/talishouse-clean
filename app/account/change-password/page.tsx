import { redirect } from "next/navigation";
import AccountAuthShell from "@/components/account/AccountAuthShell";
import ChangePasswordForm from "@/components/account/ChangePasswordForm";
import { ACCOUNT_LOGIN_PATH } from "@/lib/fast-code-account-auth/constants";
import { readFastCodeAccountSession } from "@/lib/fast-code-account-auth/session";
import { getT } from "@/lib/i18n/server";
import { accountMetadata } from "@/lib/seo/page-metadata";
import { personalHomePath } from "@/lib/talispros/personal-home";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return accountMetadata(
    { en: "Set Your New Password", de: "Neues Passwort festlegen" },
    "/account/change-password",
    {
      en: "Choose a new password for your Tsplits™ FAST Code account.",
      de: "Wählen Sie ein neues Passwort für Ihr Tsplits™ FAST Code Konto.",
    },
  );
}

export default async function AccountChangePasswordPage() {
  const session = await readFastCodeAccountSession();
  if (!session) redirect(ACCOUNT_LOGIN_PATH);
  if (!session.mustChangePassword) redirect(personalHomePath(session.fastCode));
  const t = await getT();
  return (
    <AccountAuthShell photoAlt={t.accountAuth.photoAlt} testId="account-change-password-page">
      <ChangePasswordForm />
    </AccountAuthShell>
  );
}
