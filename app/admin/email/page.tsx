import { PageHeader } from "@/components/admin/ui";
import AdminEmailInbox from "@/components/admin/AdminEmailInbox";
import { requireAdminScopePage } from "@/lib/admin-auth";
import { listInboundEmails } from "@/lib/inbound-email";
import { INBOUND_EMAIL_COPY } from "@/lib/inbound-email-copy";
import { listSentEmails } from "@/lib/sent-email";
import { getLocale } from "@/lib/i18n/server";
import { outreachTestRecipients } from "@/lib/outreach/test-recipients";

export const dynamic = "force-dynamic";

export default async function AdminEmailPage() {
  await requireAdminScopePage("dashboard");
  const locale = (await getLocale()) === "de" ? "de" : "en";
  const copy = INBOUND_EMAIL_COPY[locale];
  const [{ emails, error }, sent] = await Promise.all([listInboundEmails(), listSentEmails()]);

  return (
    <div className="space-y-6">
      <PageHeader kicker={copy.kicker} title={copy.title} subtitle={copy.subtitle} />
      <AdminEmailInbox
        initialEmails={emails}
        initialSent={sent.emails}
        loadError={error}
        sentLoadError={sent.error}
        copy={copy}
        locale={locale}
        testRecipients={outreachTestRecipients()}
      />
    </div>
  );
}
