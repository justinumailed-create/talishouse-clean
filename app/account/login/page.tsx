import { redirect } from "next/navigation";
import AccountAuthShell from "@/components/account/AccountAuthShell";
import AccountLoginForm from "@/components/account/AccountLoginForm";
import { readFastCodeAccountSession } from "@/lib/fast-code-account-auth/session";
import { getT } from "@/lib/i18n/server";
import { accountMetadata } from "@/lib/seo/page-metadata";
import { personalHomePath } from "@/lib/talispros/personal-home";
import { ACCOUNT_CHANGE_PASSWORD_PATH } from "@/lib/fast-code-account-auth/constants";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return accountMetadata(
    { en: "Account Login", de: "Konto-Anmeldung" },
    "/account/login",
    {
      en: "Sign in to your Tsplits™ FAST Code account dashboard.",
      de: "Melden Sie sich bei Ihrem Tsplits™ FAST Code Kontodashboard an.",
    },
  );
}

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

export default async function AccountLoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const session = await readFastCodeAccountSession();
  if (session?.mustChangePassword) redirect(ACCOUNT_CHANGE_PASSWORD_PATH);
  if (session) redirect(personalHomePath(session.fastCode));
  const t = await getT();
  return (
    <AccountAuthShell photoAlt={t.accountAuth.photoAlt} testId="account-login-page">
      <AccountLoginForm
        nextPath={first(params.next) || null}
        initialFastCode={first(params.code)}
      />
    </AccountAuthShell>
  );
}
