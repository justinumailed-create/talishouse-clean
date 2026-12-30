import Link from "next/link";
import { PageHeader } from "@/components/admin/ui";
import OutreachCrmContactForm from "@/components/admin/outreach-crm/OutreachCrmContactForm";
import { requireAdminScopePage } from "@/lib/admin-auth";
import { getLocale } from "@/lib/i18n/server";
import { outreachCrmCopy } from "@/lib/outreach-crm/copy";

export const dynamic = "force-dynamic";

export default async function AdminCrmNewPage() {
  await requireAdminScopePage("dashboard");
  const locale = (await getLocale()) === "de" ? "de" : "en";
  const copy = outreachCrmCopy(locale);
  return (
    <div className="space-y-6">
      <PageHeader
        kicker={copy.kicker}
        title={copy.addContact}
        actions={
          <Link href="/admin/crm" className="text-sm font-semibold text-[#046bd9]">
            {copy.back}
          </Link>
        }
      />
      <OutreachCrmContactForm copy={copy} />
    </div>
  );
}
