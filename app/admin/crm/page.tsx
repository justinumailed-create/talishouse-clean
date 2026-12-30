import OutreachCrmListClient from "@/components/admin/outreach-crm/OutreachCrmListClient";
import { crmFieldClass, crmSecondaryBtn } from "@/components/admin/outreach-crm/styles";
import { cardClass } from "@/components/admin/ui";
import { requireAdminScopePage } from "@/lib/admin-auth";
import { getLocale } from "@/lib/i18n/server";
import { outreachCrmCopy } from "@/lib/outreach-crm/copy";
import {
  DEFAULT_CRM_FILTERS,
  filterCrmContacts,
  paginateCrmContacts,
  parseCrmFilters,
  pickOnePerMarket,
  researchSampleIds,
  uniqueMarkets,
  uniqueProvinces,
} from "@/lib/outreach-crm/filters";
import { getNovaScotiaHoldUntil, listOutreachCrmContacts } from "@/lib/outreach-crm/store";
import { saveNovaScotiaHoldAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function AdminCrmPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminScopePage("dashboard");
  const locale = (await getLocale()) === "de" ? "de" : "en";
  const copy = outreachCrmCopy(locale);
  const params = await searchParams;
  const filters = parseCrmFilters(params);
  const [{ contacts, error, missing }, holdUntil] = await Promise.all([
    listOutreachCrmContacts(),
    getNovaScotiaHoldUntil(),
  ]);
  const onePerMarket = pickOnePerMarket(filterCrmContacts(contacts, { ...DEFAULT_CRM_FILTERS, ownersOnly: filters.ownersOnly }));
  const sample = researchSampleIds(onePerMarket);
  const filtered = filterCrmContacts(contacts, filters, sample).map((contact) => ({
    ...contact,
    sample: sample.has(contact.id) || contact.researchSample,
  }));
  const paged = filters.layout === "kanban" ? { page: 1, pageCount: 1, total: filtered.length, rows: filtered } : paginateCrmContacts(filtered, filters.page);
  const markets = uniqueMarkets(contacts);
  const provinces = uniqueProvinces(contacts);

  return (
    <div className="space-y-4" data-testid="admin-crm-page">
      {missing ? <p className={`${cardClass} p-4 text-sm text-amber-800`}>{copy.storageMissing}</p> : null}
      {error ? <p className={`${cardClass} p-4 text-sm text-red-700`}>{copy.loadError}</p> : null}
      {filtered.length === 0 && contacts.length === 0 && !missing && !error ? (
        <p className="text-sm text-neutral-500">{copy.empty}</p>
      ) : null}

      <OutreachCrmListClient
        copy={copy}
        locale={locale}
        contacts={paged.rows}
        filters={filters}
        markets={markets}
        provinces={provinces}
        holdUntil={holdUntil}
        total={filtered.length}
        page={paged.page}
        pageCount={paged.pageCount}
      />

      <form
        className={`${cardClass} flex flex-wrap items-end gap-3 p-4`}
        action={async (formData) => {
          "use server";
          await saveNovaScotiaHoldAction(String(formData.get("holdUntil") || ""));
        }}
      >
        <div>
          <h2 className="text-sm font-semibold text-neutral-900">{copy.holdTitle}</h2>
          <p className="mt-1 text-xs text-neutral-600">{copy.holdHelp}</p>
        </div>
        <input type="date" name="holdUntil" defaultValue={holdUntil} className={crmFieldClass} data-testid="crm-ns-hold-date" />
        <button type="submit" className={crmSecondaryBtn}>
          {copy.holdSave}
        </button>
      </form>
    </div>
  );
}
