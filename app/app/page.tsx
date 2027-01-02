import { redirect } from "next/navigation";
import ClientAppEntry from "@/components/talispros/ClientAppEntry";
import { ACCOUNT_CHANGE_PASSWORD_PATH } from "@/lib/fast-code-account-auth/constants";
import { readFastCodeAccountSession } from "@/lib/fast-code-account-auth/session";
import { isFastCodeAuthSampleMode } from "@/lib/fast-code-account-auth/sample-mode";
import { pageMetadata } from "@/lib/seo/page-metadata";

export async function generateMetadata() {
  return pageMetadata("/app");
}

export const dynamic = "force-dynamic";

export default async function ClientAppPage() {
  const session = await readFastCodeAccountSession();
  if (session?.mustChangePassword) redirect(ACCOUNT_CHANGE_PASSWORD_PATH);
  const signedIn = Boolean(session && !session.mustChangePassword);
  return (
    <ClientAppEntry
      signedIn={signedIn}
      fastCode={signedIn ? session!.fastCode : null}
      sampleData={isFastCodeAuthSampleMode()}
    />
  );
}
