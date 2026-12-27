import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdminSessionAccount, requireAdminPage } from "@/lib/admin-auth";
import { getAdminNavItems } from "@/lib/admin-nav";
import TalisBooksAdminHome from "@/components/admin/TalisBooksAdminHome";
import TalisMapsAdminHome from "@/components/admin/TalisMapsAdminHome";
import { NAV_ICON } from "@/components/admin/admin-nav-groups";
import { PageHeader, cardClass } from "@/components/admin/ui";
import {
  DASHBOARD_SECTION_PARAM,
  hasRetiredDashboardQuery,
  parseDashboardSection,
} from "@/lib/admin-dashboard-sections";
import DashboardHashRedirect from "@/components/admin/DashboardHashRedirect";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

const DESCRIPTIONS: Record<string, string> = {
  "/admin/notifications": "Alerts and recent platform events.",
  "/admin/build-requests": "Incoming Mapsite build requests.",
  "/admin/mapsites": "Edit Mapsites, content and media.",
  "/admin/seo": "Titles, descriptions and share cards.",
  "/admin/talisbooks/bookshelves": "Curate Talisbooks™ bookshelves.",
  "/admin/fast-codes": "Issue and manage FAST Codes.",
  "/admin/contracts": "Signed Service Agreements and associate codes, and which client belongs to which associate.",
  "/admin/pmc": "Regional pins and claimed Mapsites.",
  "/admin/associates": "Associate accounts, activity and notes.",
  "/admin/registrations": "Market registrations.",
  "/admin/marketing": "Marketing requests.",
  "/admin/contact-from-leads": "Leads asking to be contacted.",
};

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminPage();
  const query = await searchParams;
  const account = await getAdminSessionAccount();

  // Retired dashboard sections and their old query bookmarks land on the Overview.
  if (hasRetiredDashboardQuery(query)) {
    redirect("/admin/dashboard");
  }

  const shortcuts = getAdminNavItems(account).filter((i) => i.href !== "/admin/dashboard");
  const section = parseDashboardSection(query[DASHBOARD_SECTION_PARAM]);

  return (
    <div className="space-y-10">
      <DashboardHashRedirect />
      {section === null ? (
        <PageHeader
          kicker="Overview"
          title={account ? `Welcome back, ${account.name.split(" ")[0]}` : "Dashboard"}
          subtitle="Tsplits™ administration: Mapsites, Talisbooks™, Talismaps™ and agents."
        />
      ) : null}

      {section === "shortcuts" ? (
        <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-neutral-500">Shortcuts</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shortcuts.map((item) => (
            <Link key={item.href} href={item.href} className={`${cardClass} group flex items-start gap-3 p-5 transition hover:border-[#1E4ED8]/40`}>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1E4ED8]/10 text-[#1E4ED8]">
                <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                  <path d={NAV_ICON[item.href] ?? "M12 12h.01"} />
                </svg>
              </span>
              <span>
                <span className="block text-[15px] font-semibold text-neutral-900 group-hover:text-[#1E4ED8]">{item.label}</span>
                <span className="mt-0.5 block text-[13px] text-neutral-500">{DESCRIPTIONS[item.href] ?? "Open section."}</span>
              </span>
            </Link>
          ))}
        </div>
        </section>
      ) : null}

      {section === "talisbooks" ? <TalisBooksAdminHome /> : null}
      {section === "talismaps" ? <TalisMapsAdminHome /> : null}
    </div>
  );
}
