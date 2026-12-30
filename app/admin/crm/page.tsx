import Link from "next/link";
import { PageHeader, cardClass } from "@/components/admin/ui";
import OutreachCrmImportPanel from "@/components/admin/outreach-crm/OutreachCrmImportPanel";
import { crmFieldClass, crmPrimaryBtn, crmSecondaryBtn } from "@/components/admin/outreach-crm/styles";
import { requireAdminScopePage } from "@/lib/admin-auth";
import { getLocale } from "@/lib/i18n/server";
import { outreachCrmCopy } from "@/lib/outreach-crm/copy";
import {
  DEFAULT_CRM_FILTERS,
  filterCrmContacts,
  parseCrmFilters,
  pickOnePerMarket,
  researchSampleIds,
  uniqueMarkets,
  uniqueProvinces,
} from "@/lib/outreach-crm/filters";
import { marketSendGate } from "@/lib/outreach-crm/market-rules";
import { getNovaScotiaHoldUntil, listOutreachCrmContacts } from "@/lib/outreach-crm/store";
import { saveNovaScotiaHoldAction } from "./actions";

export const dynamic = "force-dynamic";

function qs(current: Record<string, string>, patch: Record<string, string | null>): string {
  const next = new URLSearchParams();
  const merged = { ...current, ...patch };
  for (const [key, value] of Object.entries(merged)) {
    if (value) next.set(key, value);
  }
  const text = next.toString();
  return text ? `/admin/crm?${text}` : "/admin/crm";
}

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
  const filtered = filterCrmContacts(contacts, filters);
  const onePerMarket = pickOnePerMarket(filterCrmContacts(contacts, { ...DEFAULT_CRM_FILTERS, ownersOnly: filters.ownersOnly }));
  const sample = researchSampleIds(onePerMarket);
  const markets = uniqueMarkets(contacts);
  const provinces = uniqueProvinces(contacts);
  const current = {
    owners: filters.ownersOnly ? "" : "0",
    cell: filters.hasCell ? "1" : "",
    market: filters.market,
    province: filters.province,
    status: filters.status,
    view: filters.onePerMarket ? "market" : "",
  };

  return (
    <div className="space-y-6" data-testid="admin-crm-page">
      <PageHeader
        kicker={copy.kicker}
        title={copy.title}
        subtitle={copy.subtitle}
        actions={
          <Link href="/admin/crm/new" className={crmPrimaryBtn}>
            {copy.addContact}
          </Link>
        }
      />

      <form action="/admin/crm" className={`${cardClass} grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3`} data-testid="crm-filters">
        <label className="flex items-center gap-2 text-sm text-neutral-800">
          <input type="hidden" name="owners" value="0" />
          <input type="checkbox" name="owners" value="1" defaultChecked={filters.ownersOnly} />
          {copy.ownersOnly}
        </label>
        <label className="flex items-center gap-2 text-sm text-neutral-800">
          <input type="checkbox" name="cell" value="1" defaultChecked={filters.hasCell} />
          {copy.hasCell}
        </label>
        <label className="block text-sm font-medium text-neutral-800">
          {copy.market}
          <select name="market" defaultValue={filters.market} className={`${crmFieldClass} mt-1`}>
            <option value="">{copy.allMarkets}</option>
            {markets.map((market) => (
              <option key={market} value={market}>
                {market}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium text-neutral-800">
          {copy.province}
          <select name="province" defaultValue={filters.province} className={`${crmFieldClass} mt-1`}>
            <option value="">{copy.allProvinces}</option>
            {provinces.map((province) => (
              <option key={province} value={province}>
                {province}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium text-neutral-800">
          {copy.status}
          <select name="status" defaultValue={filters.status} className={`${crmFieldClass} mt-1`}>
            <option value="">{copy.allStatuses}</option>
            {Object.entries(copy.statusLabel).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <div className="flex flex-wrap items-end gap-2">
          <button type="submit" className={crmPrimaryBtn}>
            {copy.applyFilters}
          </button>
          <Link href={qs(current, { view: filters.onePerMarket ? null : "market" })} className={crmSecondaryBtn} data-testid="crm-one-per-market">
            {filters.onePerMarket ? copy.allContacts : copy.onePerMarket}
          </Link>
        </div>
        {filters.onePerMarket ? <input type="hidden" name="view" value="market" /> : null}
      </form>

      <p className="text-sm text-neutral-600">{copy.targetMarkets}</p>

      {missing ? <p className={`${cardClass} p-4 text-sm text-amber-800`}>{copy.storageMissing}</p> : null}
      {error ? <p className={`${cardClass} p-4 text-sm text-red-700`}>{copy.loadError}</p> : null}

      <div className={`${cardClass} overflow-x-auto`} data-testid="crm-contact-list">
        {filtered.length === 0 ? (
          <p className="p-5 text-sm text-neutral-500">{contacts.length === 0 ? copy.empty : copy.emptyFiltered}</p>
        ) : (
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-neutral-200 text-xs uppercase tracking-wider text-neutral-500">
              <tr>
                <th className="px-4 py-3 font-semibold">{copy.ownerName}</th>
                <th className="px-4 py-3 font-semibold">{copy.brokerage}</th>
                <th className="px-4 py-3 font-semibold">{copy.market}</th>
                <th className="px-4 py-3 font-semibold">{copy.province}</th>
                <th className="px-4 py-3 font-semibold">{copy.cellPhone}</th>
                <th className="px-4 py-3 font-semibold">{copy.status}</th>
                <th className="px-4 py-3 font-semibold">{copy.role}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {filtered.map((contact) => {
                const gate = marketSendGate(contact.province, { novaScotiaHoldUntil: holdUntil });
                return (
                  <tr key={contact.id}>
                    <td className="px-4 py-3">
                      <Link href={`/admin/crm/${contact.id}`} className="font-semibold text-[#046bd9]">
                        {contact.ownerName}
                      </Link>
                      {sample.has(contact.id) || contact.researchSample ? (
                        <span className="ml-2 inline-flex whitespace-nowrap rounded-md bg-[#046bd9]/10 px-2 py-0.5 text-[11px] font-semibold text-[#046bd9]">
                          {copy.researchSample}
                        </span>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 text-neutral-800">{contact.brokerageName}</td>
                    <td className="px-4 py-3">{contact.market || ""}</td>
                    <td className="px-4 py-3">
                      {contact.province || ""}
                      {!gate.allowed ? (
                        <span className="ml-2 text-xs text-amber-800">
                          {gate.reason === "quebec_blocked"
                            ? copy.blockedQuebec
                            : gate.reason === "nova_scotia_held"
                              ? `${copy.heldUntil} ${holdUntil}`
                              : gate.label}
                        </span>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">{contact.cellPhone || ""}</td>
                    <td className="px-4 py-3">{copy.statusLabel[contact.status]}</td>
                    <td className="px-4 py-3">{copy.roleLabel[contact.role]}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <OutreachCrmImportPanel copy={copy} />

      <form
        className={`${cardClass} flex flex-wrap items-end gap-3 p-5`}
        action={async (formData) => {
          "use server";
          await saveNovaScotiaHoldAction(String(formData.get("holdUntil") || ""));
        }}
      >
        <div>
          <h2 className="text-lg font-semibold text-neutral-900">{copy.holdTitle}</h2>
          <p className="mt-1 text-sm text-neutral-600">{copy.holdHelp}</p>
        </div>
        <input type="date" name="holdUntil" defaultValue={holdUntil} className={crmFieldClass} data-testid="crm-ns-hold-date" />
        <button type="submit" className={crmSecondaryBtn}>
          {copy.holdSave}
        </button>
      </form>
    </div>
  );
}
