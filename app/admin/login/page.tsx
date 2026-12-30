import { redirect } from "next/navigation";
import AdminLoginForm from "@/components/admin/AdminLoginForm";
import ContactSplitPhoto from "@/components/talispros/ContactSplitPhoto";
import { getAdminSessionAccount } from "@/lib/admin-auth";
import { adminHomePath } from "@/lib/admin-constants";
import { pageMetadata } from "@/lib/seo/page-metadata";
import { getT } from "@/lib/i18n/server";
import { ADMIN_IDLE_LOGOUT_PARAM } from "@/lib/admin-idle";
import { adminLoginNextFromSearchParams } from "@/lib/talisbooks/teb-admin-gate";

export async function generateMetadata() {
  return pageMetadata("/admin/login");
}

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const nextPath = adminLoginNextFromSearchParams(params);
  const account = await getAdminSessionAccount();
  if (account) {
    redirect(nextPath || adminHomePath(account));
  }

  const t = await getT();
  // Set by the admin idle logout (client timer or middleware idle cap).
  const notice = params[ADMIN_IDLE_LOGOUT_PARAM] === "1" ? t.adminIdle.signedOut : null;
  return (
    <div
      className="talis-discuss-surface text-[#1d1d1f] antialiased"
      style={{ minHeight: "calc(100dvh - 68px)" }}
      data-testid="admin-login-page"
    >
      <article className="grid w-full lg:grid-cols-2">
        <ContactSplitPhoto
          alt={t.home.assistants.webster.panelTitle}
          testId="admin-login-photo"
        />
        <div className="min-w-0 px-6 pb-24 pt-12 sm:px-10 sm:pt-16 lg:px-14 lg:pb-28 lg:pt-20">
          <div
            className="mx-auto w-full max-w-[560px]"
            style={{ maxWidth: 560 }}
            data-testid="admin-login-content"
          >
            <AdminLoginForm notice={notice} nextPath={nextPath} />
          </div>
        </div>
      </article>
    </div>
  );
}
