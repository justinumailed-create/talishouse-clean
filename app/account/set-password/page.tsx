import AccountAuthShell from "@/components/account/AccountAuthShell";
import SetPasswordForm from "@/components/account/SetPasswordForm";
import { inspectPasswordToken } from "@/lib/fast-code-account-auth/service";
import { getT } from "@/lib/i18n/server";
import { accountMetadata } from "@/lib/seo/page-metadata";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return accountMetadata(
    { en: "Set Password", de: "Passwort festlegen" },
    "/account/set-password",
    {
      en: "Set the password for your Tsplits™ FAST Code account.",
      de: "Legen Sie das Passwort für Ihr Tsplits™ FAST Code Konto fest.",
    },
  );
}

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

export default async function AccountSetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const token = first(params.token);
  const inspected = token ? await inspectPasswordToken(token) : { ok: false };
  const t = await getT();
  return (
    <AccountAuthShell photoAlt={t.accountAuth.photoAlt} testId="account-set-password-page">
      <SetPasswordForm token={token} valid={inspected.ok} />
    </AccountAuthShell>
  );
}
