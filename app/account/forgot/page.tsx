import AccountAuthShell from "@/components/account/AccountAuthShell";
import ForgotPasswordForm from "@/components/account/ForgotPasswordForm";
import { getT } from "@/lib/i18n/server";
import { adminMetadata } from "@/lib/seo/page-metadata";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return adminMetadata("Forgot Password");
}

export default async function AccountForgotPage() {
  const t = await getT();
  return (
    <AccountAuthShell photoAlt={t.accountAuth.photoAlt} testId="account-forgot-page">
      <ForgotPasswordForm />
    </AccountAuthShell>
  );
}
